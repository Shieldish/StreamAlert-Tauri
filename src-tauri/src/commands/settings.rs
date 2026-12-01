use tauri::{AppHandle, State};
use tauri_plugin_autostart::ManagerExt;
use tauri_plugin_notification::NotificationExt;

use crate::database::Database;
use crate::models::AppSettings;
use crate::services::timezone::{common_timezones, parse_timezone};

#[tauri::command]
pub fn get_settings(db: State<'_, Database>) -> Result<AppSettings, String> {
    db.get_settings()
}

#[tauri::command]
pub fn save_settings(
    app: AppHandle,
    db: State<'_, Database>,
    settings: AppSettings,
) -> Result<AppSettings, String> {
    parse_timezone(&settings.timezone)?;

    let autostart_manager = app.autolaunch();
    if settings.autostart_enabled {
        let _ = autostart_manager.enable();
    } else {
        let _ = autostart_manager.disable();
    }

    db.save_settings(&settings)?;
    Ok(settings)
}

#[tauri::command]
pub fn list_timezones() -> Vec<&'static str> {
    common_timezones()
}

#[tauri::command]
pub fn test_notification(app: AppHandle, db: State<'_, Database>) -> Result<(), String> {
    let settings = db.get_settings().unwrap_or_default();
    if settings.sound_enabled {
        crate::services::sound::play_notification_chime();
    }

    app.notification()
        .builder()
        .title("StreamAlert v2 - Test de notification")
        .body("Les notifications Windows natives avec sonnerie fonctionnent correctement !")
        .sound("Default")
        .show()
        .map_err(|e| format!("Échec de l'envoi de la notification : {}", e))
}
