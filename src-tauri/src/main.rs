// No console window next to the app on Windows (release builds).
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use tauri::AppHandle;
use tauri_plugin_dialog::{DialogExt, MessageDialogButtons, MessageDialogKind};
use tauri_plugin_updater::UpdaterExt;

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_http::init())
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .setup(|app| {
            // Only installed release builds look for updates (the signed ones CI publishes).
            if !cfg!(debug_assertions) {
                let app = app.handle().clone();
                tauri::async_runtime::spawn(async move {
                    if let Err(err) = offer_update(app).await {
                        eprintln!("Zesto: update check failed: {err}");
                    }
                });
            }
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running Zesto");
}

/// Checks the release feed (plugins.updater in tauri.conf.json) and, when there's a newer version,
/// asks before installing it: nobody loses a half-placed order to a restart they didn't choose.
async fn offer_update(app: AppHandle) -> tauri_plugin_updater::Result<()> {
    let Some(update) = app.updater()?.check().await? else {
        return Ok(());
    };

    let handle = app.clone();
    app.dialog()
        .message(format!(
            "Zesto {} is available (you have {}).\n\nInstall it now? Zesto will restart.",
            update.version, update.current_version
        ))
        .title("Update available")
        .kind(MessageDialogKind::Info)
        .buttons(MessageDialogButtons::OkCancelCustom(
            "Install and restart".into(),
            "Later".into(),
        ))
        .show(move |install| {
            if !install {
                return; // asked again on the next launch
            }
            tauri::async_runtime::spawn(async move {
                // The download is checked against the updater's public key before it's installed.
                // On Windows the installer takes over and closes the app itself.
                match update.download_and_install(|_, _| {}, || {}).await {
                    Ok(()) => handle.restart(),
                    Err(err) => handle
                        .dialog()
                        .message(format!("The update couldn't be installed: {err}"))
                        .title("Update failed")
                        .kind(MessageDialogKind::Error)
                        .show(|_| {}),
                }
            });
        });
    Ok(())
}
