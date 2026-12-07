use tauri::{Emitter, Manager};

mod overlay;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let builder = tauri::Builder::default()
        .plugin(tauri_plugin_process::init())
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            // Ein zweiter Start fokussiert das vorhandene Fenster statt ein
            // weiteres Exemplar zu öffnen.
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.unminimize();
                let _ = window.show();
                let _ = window.set_focus();
            }
        }))
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .manage(overlay::OverlayManager::new())
        .invoke_handler(tauri::generate_handler![
            overlay::overlay_status,
            overlay::overlay_set_config,
            overlay::overlay_set_enabled,
            overlay::overlay_toggle_window,
            overlay::overlay_hide_window,
            overlay::overlay_show_window,
        ])
        .setup(|app| {
            if cfg!(debug_assertions) {
                app.handle().plugin(
                    tauri_plugin_log::Builder::default()
                        .level(log::LevelFilter::Info)
                        .build(),
                )?;
            }

            // Overlay-Sidecar starten. Auf Plattformen ohne Sidecar-Build
            // (Windows/macOS) schlägt das fehl; das Frontend zeigt dann
            // „Overlay nicht verfügbar“, alles andere funktioniert normal.
            if let Some(manager) = app.try_state::<overlay::OverlayManager>() {
                if let Err(err) = manager.spawn(app.handle().clone()) {
                    log::warn!("Overlay-Sidecar nicht gestartet: {err}");
                    let _ = app.emit(
                        "overlay-unavailable",
                        serde_json::json!({ "reason": err }),
                    );
                }
            }
            Ok(())
        });

    let app = builder
        .build(tauri::generate_context!())
        .expect("error while building tauri application");

    app.run(|app_handle, event| {
        // Beim Beenden den Sidecar sauber herunterfahren, damit kein
        // verwaistes Overlay zurückbleibt und die Config gespeichert wird.
        if let tauri::RunEvent::Exit = event {
            if let Some(manager) = app_handle.try_state::<overlay::OverlayManager>() {
                manager.shutdown();
            }
        }
    });
}
