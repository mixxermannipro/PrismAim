// SPDX-License-Identifier: MIT
//! Verwaltung des `prismaim-overlay` Sidecars.
//!
//! Der Sidecar ist ein schlanker, kopffreier Qt-Prozess, der das Crosshair als
//! Always-on-Top-Overlay über Spielen zeichnet (unter Wayland via LayerShell).
//! Die Kommunikation läuft zeilenbasiert über JSON auf stdin/stdout.
//!
//! Diese Struktur:
//!  * startet den Sidecar und überwacht ihn,
//!  * leitet seine Events (ready/state/game/overlay/shortcut/error) an das
//!    Frontend als Tauri-Events weiter,
//!  * steuert die Sichtbarkeit des Hauptfensters bei Spiel-Start/Stop und bei
//!    dem globalen F2-Shortcut (der Sidecar registriert F2 systemweit, damit er
//!    auch im versteckten Fenster bzw. im Spiel funktioniert),
//!  * stellt Befehle für das Frontend bereit (Config pushen, Status abfragen,
//!    Fenster zeigen/verstecken).
//!
//! Plattform-Hinweis: Der Sidecar wird aktuell nur unter Linux gebaut und
//! gebündelt (Qt6 + LayerShell + KGlobalAccel). Auf Windows und macOS meldet
//! die App „Overlay nicht verfügbar“, alle anderen Funktionen bleiben nutzbar.

use serde_json::{json, Value};
use std::io::{BufRead, BufReader, Write};
use std::process::{Child, ChildStdin, Command, Stdio};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use std::thread;
use std::time::Duration;

use tauri::{AppHandle, Emitter, Manager};

/// Interne, veränderliche Zustände des Sidecars.
struct OverlayInner {
    child: Option<Child>,
    stdin: Option<ChildStdin>,
    /// Zuletzt vom Sidecar gemeldeter State (für `overlay_status`).
    last_state: Option<Value>,
    /// Zuletzt vom Sidecar gemeldetes `ready`-Payload (Version, Pfade, …).
    ready: Option<Value>,
}

/// Zentraler Verwalter des Sidecars. Wird als Tauri-State registriert.
pub struct OverlayManager {
    inner: Mutex<OverlayInner>,
    /// Ob das Hauptfenster bei Spielstart versteckt werden soll (aus der
    /// Frontend-Config). AtomicBool, damit der Reader-Thread ohne Lock lesen kann.
    hide_on_game_start: Arc<AtomicBool>,
}

impl OverlayManager {
    pub fn new() -> Self {
        Self {
            inner: Mutex::new(OverlayInner {
                child: None,
                stdin: None,
                last_state: None,
                ready: None,
            }),
            hide_on_game_start: Arc::new(AtomicBool::new(true)),
        }
    }

    /// Startet den Sidecar und den stdout-Reader-Thread.
    ///
    /// Auf Plattformen ohne Sidecar-Build (Windows/macOS) wird ein klarer
    /// Fehler zurückgegeben; das Frontend zeigt dann „Overlay nicht verfügbar“.
    pub fn spawn(&self, app: AppHandle) -> Result<(), String> {
        if !cfg!(target_os = "linux") {
            return Err(
                "Overlay-Engine ist nur unter Linux verfügbar (Qt6 + LayerShell)."
                    .to_string(),
            );
        }

        // Vorhandenen Prozess beendet, falls vorhanden.
        self.shutdown();

        let bin = resolve_sidecar_path(&app)
            .ok_or_else(|| "Overlay-Sidecar (prismaim-overlay) wurde nicht gefunden.".to_string())?;

        let mut command = Command::new(&bin);
        command
            .stdin(Stdio::piped())
            .stdout(Stdio::piped())
            .stderr(Stdio::inherit());
        sanitize_sidecar_environment(&mut command);

        let mut child = command
            .spawn()
            .map_err(|e| format!("Sidecar konnte nicht gestartet werden: {e}"))?;

        let stdin = child.stdin.take();
        let stdout = child.stdout.take();

        {
            let mut inner = self.inner.lock().unwrap();
            inner.child = Some(child);
            inner.stdin = stdin;
            inner.last_state = None;
            inner.ready = None;
        }

        if let Some(stdout) = stdout {
            let hide_flag = Arc::clone(&self.hide_on_game_start);
            thread::spawn(move || read_sidecar_output(app, stdout, hide_flag));
        }

        // Sidecar begrüßen, damit er `ready` (inkl. Plattform-Info) sendet.
        self.send(json!({ "cmd": "hello" }));
        Ok(())
    }

    /// Sendet ein JSON-Kommando an den Sidecar (zeilenbasiert).
    fn send(&self, cmd: Value) -> bool {
        let mut inner = self.inner.lock().unwrap();
        match inner.stdin.as_mut() {
            Some(stdin) => {
                let mut line = serde_json::to_vec(&cmd).unwrap_or_default();
                line.push(b'\n');
                match stdin.write_all(&line).and_then(|_| stdin.flush()) {
                    Ok(()) => true,
                    Err(_) => {
                        // Pipe geschlossen: Sidecar ist probably tot.
                        false
                    }
                }
            }
            None => false,
        }
    }

    /// Beendet den Sidecar sauber (quit) und wartet kurz; tötet ihn notfalls.
    pub fn shutdown(&self) {
        let _ = self.send(json!({ "cmd": "quit" }));
        let mut inner = self.inner.lock().unwrap();
        if let Some(mut child) = inner.child.take() {
            // Kurz auf sauberes Beenden warten.
            for _ in 0..20 {
                match child.try_wait() {
                    Ok(Some(_)) => break,
                    Ok(None) => thread::sleep(Duration::from_millis(25)),
                    Err(_) => break,
                }
            }
            // Immer killen, falls noch alive (verhindert verwaiste Overlays).
            let _ = child.kill();
            let _ = child.wait();
        }
        inner.stdin = None;
        inner.last_state = None;
        inner.ready = None;
    }

    /// Ob der Sidecar-Prozess gerade läuft.
    pub fn is_running(&self) -> bool {
        let mut inner = self.inner.lock().unwrap();
        match inner.child.as_mut() {
            Some(child) => match child.try_wait() {
                Ok(Some(_)) => {
                    // Prozess beendet: State aufräumen.
                    inner.child = None;
                    inner.stdin = None;
                    inner.ready = None;
                    false
                }
                Ok(None) => true,
                Err(_) => false,
            },
            None => false,
        }
    }

    fn set_hide_on_game_start(&self, value: bool) {
        self.hide_on_game_start.store(value, Ordering::Relaxed);
    }

    fn remember_state(&self, state: Value) {
        let mut inner = self.inner.lock().unwrap();
        inner.last_state = Some(state);
    }

    fn remember_ready(&self, ready: Value) {
        let mut inner = self.inner.lock().unwrap();
        inner.ready = Some(ready);
    }

    fn last_state(&self) -> Option<Value> {
        let inner = self.inner.lock().unwrap();
        inner.last_state.clone()
    }

    fn ready_payload(&self) -> Option<Value> {
        let inner = self.inner.lock().unwrap();
        inner.ready.clone()
    }
}

// ---------------------------------------------------------------------------
// stdout-Reader-Thread
// ---------------------------------------------------------------------------

/// Liest zeilenweise vom Sidecar, leitet Events an das Frontend weiter und
/// steuert bei Bedarf die Fenster-Sichtbarkeit.
fn read_sidecar_output(app: AppHandle, stdout: std::process::ChildStdout, hide_flag: Arc<AtomicBool>) {
    let reader = BufReader::new(stdout);
    for line in reader.lines() {
        let line = match line {
            Ok(line) => line,
            Err(_) => break,
        };
        let trimmed = line.trim();
        if trimmed.is_empty() {
            continue;
        }
        let mut value: Value = match serde_json::from_str(trimmed) {
            Ok(value) => value,
            Err(_) => continue,
        };

        let event = value.get("event").and_then(Value::as_str).unwrap_or("").to_string();

        // Interne Zustände aktualisieren und Fenstersteuerung auslösen.
        match event.as_str() {
            "ready" => {
                // Tauri-App-Version ergänzen, damit das Frontend die echte
                // Version anzeigen kann (nicht die des Sidecars).
                if let Some(obj) = value.as_object_mut() {
                    obj.insert(
                        "tauriVersion".to_string(),
                        json!(app.package_info().version.to_string()),
                    );
                }
                if let Some(manager) = app.try_state::<OverlayManager>() {
                    manager.remember_ready(value.clone());
                }
            }
            "state" => {
                if let Some(manager) = app.try_state::<OverlayManager>() {
                    manager.remember_state(value.clone());
                }
            }
            "game" => {
                let running = value.get("running").and_then(Value::as_bool).unwrap_or(false);
                if running {
                    if hide_flag.load(Ordering::Relaxed) {
                        hide_main_window(&app);
                    }
                } else {
                    show_main_window(&app);
                }
            }
            "shortcut" => toggle_main_window(&app),
            _ => {}
        }

        // Event an das Frontend weiterleiten.
        let tauri_event = match event.as_str() {
            "ready" => "overlay-ready",
            "state" => "overlay-state",
            "game" => "overlay-game",
            "overlay" => "overlay-visibility",
            "shortcut" => "overlay-shortcut",
            "error" => "overlay-error",
            _ => "overlay-raw",
        };
        let _ = app.emit(tauri_event, value);
    }

    // EOF: Sidecar beendet.
    let _ = app.emit("overlay-exit", json!({ "reason": "sidecar ended" }));
}

// ---------------------------------------------------------------------------
// Fenster-Helfer
// ---------------------------------------------------------------------------

fn main_window(app: &AppHandle) -> Option<tauri::WebviewWindow> {
    app.get_webview_window("main")
}

fn hide_main_window(app: &AppHandle) {
    if let Some(window) = main_window(app) {
        let _ = window.hide();
    }
}

fn show_main_window(app: &AppHandle) {
    if let Some(window) = main_window(app) {
        let _ = window.show();
        let _ = window.set_focus();
    }
}

fn toggle_main_window(app: &AppHandle) {
    if let Some(window) = main_window(app) {
        let visible = window.is_visible().unwrap_or(false);
        if visible {
            let _ = window.hide();
        } else {
            let _ = window.show();
            let _ = window.set_focus();
        }
    }
}

// ---------------------------------------------------------------------------
// Sidecar-Umgebung
// ---------------------------------------------------------------------------

/// Entfernt Qt-/Bibliotheks-Variablen, die der AppImage-Launcher setzt.
///
/// Der AppImage-Runtime setzt `LD_LIBRARY_PATH` auf die gebündelten
/// Bibliotheken. Dadurch lädt der Sidecar die mitgelieferten Qt6-Bibliotheken,
/// zu denen aber keine Plattform-Plugins (`wayland`, `xcb`) gebündelt sind.
/// Qt findet dann keinen Plugin-Pfad und bricht mit
/// „Could not find the Qt platform plugin“ ab.
///
/// Mit einer sauberen Umgebung nutzt der Sidecar die System-Qt-Installation
/// samt passender Plugins. Die AppImage-Dokumentation verlangt ohnehin
/// Qt 6.5+, LayerShellQt und KF6 GlobalAccel auf dem System.
fn sanitize_sidecar_environment(command: &mut Command) {
    const VARIABLES: [&str; 3] = [
        "LD_LIBRARY_PATH",
        "QT_PLUGIN_PATH",
        "QT_QPA_PLATFORM_PLUGIN_PATH",
    ];

    for variable in VARIABLES {
        if std::env::var_os(variable).is_some() {
            log::info!("Sidecar: entferne geerbte Umgebungsvariable {variable}");
        }
        // Immer entfernen: Auch ein Wert, den nur der AppImage-Launcher setzt,
        // darf nicht an den Sidecar weitergegeben werden.
        command.env_remove(variable);
    }
}

// ---------------------------------------------------------------------------
// Sidecar-Pfad Auflösung
// ---------------------------------------------------------------------------

fn sidecar_binary_name() -> &'static str {
    if cfg!(windows) {
        "prismaim-overlay.exe"
    } else {
        "prismaim-overlay"
    }
}

fn resolve_sidecar_path(app: &AppHandle) -> Option<std::path::PathBuf> {
    // 1. Explizite Überschreibung (Entwicklung/Tests).
    if let Ok(path) = std::env::var("PRISMAIM_OVERLAY_BIN") {
        let candidate = std::path::PathBuf::from(path);
        if candidate.is_file() {
            return Some(candidate);
        }
    }

    let name = sidecar_binary_name();

    // 2. Gebündelte Resource (Produktion).
    if let Ok(dir) = app.path().resource_dir() {
        let candidate = dir.join(name);
        if candidate.is_file() {
            return Some(candidate);
        }
    }

    // 3. Next to the current executable (Entwicklung/Portable).
    if let Ok(exe) = std::env::current_exe() {
        if let Some(dir) = exe.parent() {
            let candidate = dir.join(name);
            if candidate.is_file() {
                return Some(candidate);
            }
        }
    }

    None
}

// ---------------------------------------------------------------------------
// Tauri-Befehle (vom Frontend aufrufbar)
// ---------------------------------------------------------------------------

/// Liefert Status-Info: läuft der Sidecar?, ist die Plattform unterstützt?,
/// plus das gecachte `ready`-Payload (Versionen, Config-Pfad, Monitore).
#[tauri::command]
pub fn overlay_status(manager: tauri::State<OverlayManager>) -> Value {
    let running = manager.is_running();
    let platform_supported = cfg!(target_os = "linux");
    json!({
        "running": running,
        "available": running && platform_supported,
        "platformSupported": platform_supported,
        "ready": manager.ready_payload(),
        "lastState": manager.last_state(),
    })
}

/// Schickt die komplette Frontend-Config an den Sidecar (Single Source of Truth).
/// Der Sidecar wendet sie an, speichert sie und antwortet mit einem `state`-Event.
#[tauri::command]
pub fn overlay_set_config(manager: tauri::State<OverlayManager>, config: Value) -> Value {
    // hideSettingsOnGameStart für die Fenstersteuerung merken.
    if let Some(hide) = config.get("hideSettingsOnGameStart").and_then(Value::as_bool) {
        manager.set_hide_on_game_start(hide);
    }
    let ok = manager.send(json!({ "cmd": "setConfig", "config": config }));
    json!({ "ok": ok })
}

/// Overlay genel/aus. Setzt im Automatik-Modus ohne laufendes Spiel das
/// „erzwungene“ Overlay (Overlay-Test), genau wie der manuelle Schalter.
#[tauri::command]
pub fn overlay_set_enabled(manager: tauri::State<OverlayManager>, enabled: bool) -> Value {
    let ok = manager.send(json!({ "cmd": "setOverlayEnabled", "enabled": enabled }));
    json!({ "ok": ok })
}

/// Hauptfenster ein-/ausblenden (nutzt das Frontend für den „App verstecken“-Button).
#[tauri::command]
pub fn overlay_toggle_window(app: AppHandle) -> Value {
    toggle_main_window(&app);
    json!({ "ok": true })
}

#[tauri::command]
pub fn overlay_hide_window(app: AppHandle) -> Value {
    hide_main_window(&app);
    json!({ "ok": true })
}

#[tauri::command]
pub fn overlay_show_window(app: AppHandle) -> Value {
    show_main_window(&app);
    json!({ "ok": true })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn sidecar_environment_drops_appimage_qt_variables() {
        let mut command = Command::new("true");
        command
            .env("LD_LIBRARY_PATH", "/tmp/appimage/lib")
            .env("QT_PLUGIN_PATH", "/tmp/appimage/qt5/plugins")
            .env("QT_QPA_PLATFORM_PLUGIN_PATH", "/tmp/appimage/plugins");

        sanitize_sidecar_environment(&mut command);

        let envs: std::collections::HashMap<_, _> = command
            .get_envs()
            .map(|(key, value)| (key.to_owned(), value.map(|v| v.to_owned())))
            .collect();

        assert_eq!(envs.get(std::ffi::OsStr::new("LD_LIBRARY_PATH")), Some(&None));
        assert_eq!(envs.get(std::ffi::OsStr::new("QT_PLUGIN_PATH")), Some(&None));
        assert_eq!(
            envs.get(std::ffi::OsStr::new("QT_QPA_PLATFORM_PLUGIN_PATH")),
            Some(&None)
        );
    }
}
