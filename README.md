# PrismAim Studio

Crosshair-Designer und natives Overlay in **einer** App: Die Oberfläche ist
eine React-Web-App im Tauri-Fenster, das Crosshair über dem Spiel zeichnet ein
schlanker C++/Qt-Sidecar (`prismaim-overlay`). Unter Linux läuft das Overlay
echt über LayerShellQt, klickdurchlässig und ohne Tastaturfokus. Unter Windows
und macOS funktioniert die komplette Oberfläche, nur das Overlay fehlt dort
(bewusste Beschränkung, keine Fehlermeldung im Alltag).

Kein Injection, kein Eingriff in den Spielprozess, keine Spielspeicher-Manipulation.

[![Build und Tests](https://github.com/mixxermannipro/PrismAim/actions/workflows/build.yml/badge.svg)](https://github.com/mixxermannipro/PrismAim/actions/workflows/build.yml)
[![Web und Desktop](https://github.com/mixxermannipro/PrismAim/actions/workflows/web.yml/badge.svg)](https://github.com/mixxermannipro/PrismAim/actions/workflows/web.yml)
![Plattform](https://img.shields.io/badge/Plattform-Linux%20%7C%20Windows%20%7C%20macOS-0A84FF)
![Qt](https://img.shields.io/badge/Qt-6.5%2B-41CD52)
![Lizenz](https://img.shields.io/badge/Lizenz-MIT-blue)

![PrismAim Studio – Crosshair-Designer mit Live-Vorschau](assets/screenshot-designer.png)

## Was die App kann

- **Ein Ort für alles**: Crosshairs ansehen, bearbeiten, testen und direkt ins
  Spiel bringen – ohne zweite App.
- **30 Presets**: recherchierte Pro-Settings (TenZ, Demon1, aspas, donk, ZywOo,
  s1mple/m0NESY, NiKo, Peterbot, Bugha, Clix …) plus eigene Spiel-Vorlagen für
  Valorant, CS2, Fortnite, Minecraft, Apex, Overwatch 2 und mehr.
- **Vollständiger Designer**: Farbe, Länge, Stärke, Abstand, Punkt, Ring,
  T-Form, X-Form, Rotation, Kontur, Deckkraft und Fein-Offset. Die Live-Vorschau
  zeigt jede Änderung sofort.
- **Natives Overlay (Linux)**: echte Wayland-Ebene `LayerOverlay`, komplett
  klickdurchlässig, ohne Fokus zu stehlen. Auf X11 und ohne LayerShell gibt es
  einen Topmost-Fallback.
- **Nur das Crosshair**: Das Overlay ist transparent. Es erscheint zentriert auf
  dem Hauptbildschirm oder auf dem Monitor, den du im Designer auswählst.
- **Globale F2-Taste (Linux/KDE)**: blendet die App ein und aus, während das
  Overlay weiterläuft. Im Browser schaltet F2 stattdessen das Overlay.
- **Spielerkennung (Linux)**: Regeln verbinden Prozessmuster mit Profilen.
  Im manuellen Modus bleibt das Overlay dauerhaft sichtbar, im Automatikmodus
  nur bei erkanntem Spiel. „Einstellungen bei Spielstart ausblenden“ gibt dem
  Spiel sofort den Fokus.
- **Sicherung**: Profile, Favoriten und Regeln als JSON exportieren und
  wiederherstellen.
- **Autoupdater (Desktop)**: sucht beim Start und alle 30 Minuten nach einer
  signierten neuen Version.

![PrismAim Studio – Profi-Presets](assets/screenshot-presets.png)

## Installation

Fertige Pakete gibt es auf der
[Release-Seite](https://github.com/mixxermannipro/PrismAim/releases).

| Plattform | Paket | Overlay |
|---|---|---|
| Linux | `.AppImage`, `.deb`, `.rpm` | ja, mit Qt 6.5+, LayerShellQt und KF6 GlobalAccel |
| Windows | `.msi` oder `setup.exe` | nein (Oberfläche und Designer laufen normal) |
| macOS | `.dmg` (Apple Silicon und Intel) | nein (Oberfläche und Designer laufen normal) |

**Linux-Voraussetzungen für das echte Overlay** (Fedora/KDE Plasma 6):

```bash
sudo dnf install qt6-qtbase qt6-qtwayland layer-shell-qt kf6-kglobalaccel
```

Unter Ubuntu/Debian heißen die Pakete ähnlich
(`libqt6core6`, `libqt6gui6`, `libqt6waylandclient6`, `liblayer-shell-qt6`,
`libkf6globalaccel6`). Fehlt etwas, startet die Oberfläche trotzdem; die App
meldet dann „Overlay nicht verfügbar“.

**macOS-Hinweis:** Die App ist nicht mit einem Apple-Developer-Zertifikat
signiert. Beim ersten Start: Rechtsklick auf die App → **Öffnen** → **Öffnen**.
Falls macOS sie als „beschädigt“ markiert:

```bash
xattr -dr com.apple.quarantine "/Pfad/zur/PrismAim Studio.app"
```

## So benutzt du sie

1. App starten und auf **Crosshairs** ein Profil wählen (oder im Designer ein
   eigenes bauen).
2. Auf **Crosshair aktivieren** drücken. Das Crosshair erscheint in der Mitte
   des Hauptbildschirms – nur das Crosshair, kein Hintergrund.
3. Mit dem Button **App verstecken** oder **F2** das Fenster aus dem Weg
   räumen. Das Overlay bleibt sichtbar.
4. Zum Beenden **Crosshair deaktivieren** und die App schließen.

| Aktion | Weg |
|---|---|
| Profil wählen | Startseite „Crosshairs“ |
| Crosshair bearbeiten | „Designer“ – Live-Vorschau und Regler |
| Overlay an/aus | Großer Knopf in der Seitenleiste oder Einstellungen |
| App ein-/ausblenden | **F2** (Linux/KDE) oder „App verstecken“ |
| Monitor wählen | Designer → Erweitert → Monitor |
| Automatikmodus | Einstellungen → „Automatische Spielerkennung“ |
| Spielregeln | „Spiele & Automatik“ |
| Sicherung | Einstellungen → Daten & Presets |

### Wo liegen meine Daten?

Die Web-Oberfläche ist die Quelle der Wahrheit und speichert Profile, Regeln
und Einstellungen im lokalen Speicher der Desktop-App. Der Overlay-Sidecar
bekommt bei jeder Änderung die komplette Konfiguration und spiegelt sie nach
`~/.config/prismaim/config.json` (Linux). Für Sicherung und Umzug nimm den
JSON-Export in den Einstellungen – nicht die Datei von Hand kopieren.

## Selbst bauen

### Linux: Overlay-Sidecar

Voraussetzungen: C++20-Compiler, CMake, Ninja, Qt 6.5+ (Core, Gui, Wayland)
sowie optional LayerShellQt und KF6 GlobalAccel für den Vollausbau.

```bash
sudo dnf install \
  gcc-c++ cmake ninja-build \
  qt6-qtbase-devel qt6-qtdeclarative-devel qt6-qtwayland-devel \
  layer-shell-qt-devel kf6-kglobalaccel-devel

cmake -S . -B build -G Ninja -DCMAKE_BUILD_TYPE=Release
cmake --build build --target prismaim-overlay
ctest --test-dir build --output-on-failure
```

Ohne LayerShellQt baut der Sidecar mit dem Topmost-Fallback; ohne KF6
GlobalAccel gibt es keine systemweite F2-Taste. Beides ist optional.

### Desktop-App (Tauri)

Voraussetzungen: Node.js, Rust/Cargo und die Tauri-Abhängigkeiten
(`webkit2gtk-4.1`, `libappindicator3`, `librsvg2`, `patchelf`).

```bash
cd web
npm ci
npm run lint
npm run build

# Release-Pakete inkl. Sidecar (Linux)
npm run tauri:build
```

Die Pakete landen in `web/src-tauri/target/release/bundle/`. Unter Linux wird
`build/prismaim-overlay` automatisch über
`web/src-tauri/tauri.linux.conf.json` mit eingebunden.

**Signierung für den Autoupdater:** `TAURI_SIGNING_PRIVATE_KEY` (Inhalt des
privaten Schlüssels) und `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` setzen. Ohne
Schlüssel bricht der Release-Build ab; für lokale Tests kann `-- --no-sign`
verwendet werden, der Updater akzeptiert solche Pakete aber nicht.

### Entwickeln ohne Paket

```bash
# Nur Oberfläche im Browser
cd web && npm run dev

# Tauri-App mit lokalem Sidecar
cd web
PRISMAIM_OVERLAY_BIN="$PWD/../build/prismaim-overlay" npm run tauri:dev
```

### Tests

```bash
cmake --build build
ctest --test-dir build --output-on-failure
QT_QPA_PLATFORM=offscreen ./build/prismaim --smoke-test

cd web
npm run lint
npm run build
cd src-tauri && cargo check
```

Die C++-Tests prüfen Profil-Serialisierung, Wertebereiche, Presets,
Standard-Spielregeln, Konfigurations-Roundtrip, Import/Export, Preset-Sync,
Prozessmuster und den Renderer.

## Release veröffentlichen

1. Version in `CMakeLists.txt`, `web/package.json`,
   `web/src-tauri/Cargo.toml` und `web/src-tauri/tauri.conf.json` erhöhen.
2. Alles bauen und testen (siehe oben).
3. Tag `v<Version>` pushen. Der Workflow `.github/workflows/release.yml` baut
   den Linux-Sidecar, paketiert Linux/Windows/macOS und legt `latest.json` an.

## Fehlerbehebung

**Overlay erscheint nicht**

- Läuft eine Wayland-Sitzung? `echo $XDG_SESSION_TYPE` sollte `wayland` zeigen.
- Ist das Overlay in den Einstellungen aktiv und nicht pausiert?
- Im Automatikmodus erscheint es nur bei erkanntem Spiel. Für einen Test
  „Automatische Spielerkennung“ ausschalten.
- Steht im Designer der richtige Monitor? „Primärmonitor (automatisch)“ ist
  der Standard.
- Fehlen Qt 6.5+, LayerShellQt oder KF6 GlobalAccel? Dann meldet die App
  „Overlay nicht verfügbar“.

**F2 reagiert nicht**

- KDE GlobalAccel muss laufen:
  `systemctl --user status plasma-kglobalaccel.service`.
- Unter „Systemeinstellungen → Kurzbefehle“ prüfen, ob F2 anderweitig belegt ist.
- Ohne KF6 GlobalAccel funktioniert F2 nur im App-Fenster; der Button
  „App verstecken“ bleibt.

**Schwarzer Kasten statt nur Crosshair**

- Tritt in Version 1.3.0 nicht mehr auf. Falls doch: App und Sidecar neu
  bauen/installieren, damit beide dieselbe Version haben.

**Spiel wird nicht erkannt**

- Unter „Spiele & Automatik“ eine Regel anlegen; Prozessmuster sind
  case-insensitive, Alternativen mit `|`, reguläre Ausdrücke mit `re:`.
- Bei Proton/Wine erscheint das Spiel oft als Windows-Prozess. Das Muster
  entsprechend anpassen.
- Die Erkennung liest nur `/proc`-Metadaten des eigenen Benutzers.

**Protokoll ansehen**

```bash
# Sidecar direkt starten (Entwicklung)
PRISMAIM_OVERLAY_BIN="$PWD/build/prismaim-overlay" \
  ./web/src-tauri/target/release/prismaim-studio
```

## Sicherheit und Grenzen

- PrismAim liest nur Prozess-Metadaten des eigenen Benutzers.
- Es schreibt nicht in Spielprozesse, injiziert keinen Code und umgeht keine
  Anti-Cheat-Systeme.
- Ein Crosshair-Overlay kann von Spielen oder Turnier-Regeln als unerlaubt
  eingestuft werden. Nutze es nur, wo es erlaubt ist.
- Wayland-Overlays hängen vom Compositor ab. Getestet ist KWin (KDE Plasma 6).
- Windows und macOS haben bewusst kein Overlay.

## Technischer Aufbau

```
src/
  CrosshairProfile.*   Wertetyp + Serialisierung/Normalisierung
  CrosshairPainter.*   pixelgenauer QPainter-Renderer (DPR-korrekt)
  PresetLibrary.*      Presets + Standard-Spielregeln
  ConfigManager.*      Persistenz, Import/Export, externe Web-Config
  GameWatcher.*        /proc-Scanner und Regel-Matching
  OverlaySurface.*     transparentes LayerShell-/Topmost-Overlay
  ShortcutManager.*    KF6 GlobalAccel (F2), optional
  overlay_main.cpp     JSON-IPC-Sidecar (stdin/stdout)
  main.cpp             alte Qt-Referenzoberfläche (nicht Teil des Releases)
web/
  src/                 React-Oberfläche (Single Source of Truth)
  src-tauri/           Tauri-Fenster, Sidecar-Verwaltung, Autoupdater
```

Der Sidecar redet zeilenweise JSON über stdin/stdout mit der Tauri-App:
`hello`, `setConfig`, `setOverlayEnabled`, `setPaused`, `setAutoMode`,
`setActive`, `getState`, `quit`. Ereignisse kommen als `ready`, `state`,
`game`, `overlay`, `shortcut` und `error` zurück. Dadurch bleibt die
Web-Oberfläche die einzige Quelle für Profile und Regeln.

## Lizenz

MIT – siehe [LICENSE](LICENSE).
