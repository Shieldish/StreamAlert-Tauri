pub mod commands;
pub mod database;
pub mod models;
pub mod scheduler;
pub mod services;
pub mod tray;

use tauri::{Manager, WindowEvent};
use tracing_subscriber::EnvFilter;

use database::Database;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let _ = tracing_subscriber::fmt()
        .with_env_filter(EnvFilter::from_default_env().add_directive("info".parse().unwrap()))
        .try_init();

    tauri::Builder::default()
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_process::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_autostart::init(
            tauri_plugin_autostart::MacosLauncher::LaunchAgent,
            Some(vec!["--minimized"]),
        ))
        .setup(|app| {
            let app_local_data = app
                .path()
                .app_local_data_dir()
                .unwrap_or_else(|_| std::env::temp_dir().join("StreamAlertTauri"));
            let db_path = app_local_data.join("streamalert.db");

            let db = Database::new(&db_path).expect("Échec initialisation base SQLite");
            app.manage(db.clone());

            tray::setup_tray(app.handle())?;
            scheduler::start_scheduler(app.handle().clone(), db);

            Ok(())
        })
        .on_window_event(|window, event| {
            if let WindowEvent::CloseRequested { api, .. } = event {
                let db = window.app_handle().state::<Database>();
                let minimize = db
                    .get_settings()
                    .map(|s| s.minimize_to_tray)
                    .unwrap_or(true);
                if minimize {
                    api.prevent_close();
                    let _ = window.hide();
                }
            }
        })
        .invoke_handler(tauri::generate_handler![
            commands::events::list_events,
            commands::events::create_event,
            commands::events::update_event,
            commands::events::delete_event,
            commands::events::toggle_event,
            commands::events::preload_wows_events,
            commands::events::list_reminder_logs,
            commands::events::clear_reminder_logs,
            commands::settings::get_settings,
            commands::settings::save_settings,
            commands::settings::list_timezones,
            commands::settings::test_notification,
            commands::settings::open_external_url,
            commands::ics::import_ics_file,
            commands::ics::export_ics_file,
        ])
        .run(tauri::generate_context!())
        .expect("Erreur lors de l'exécution de StreamAlert");
}

#[cfg(test)]
mod tests {
    use super::database::Database;
    use super::models::{AppSettings, CreateEventInput, ReminderLog, UpdateEventInput};
    use super::services::ics::{export_ics, parse_ics};
    use super::services::timezone::normalize_to_utc;

    #[test]
    fn test_sqlite_seed_and_crud() {
        let db = Database::in_memory().expect("in-memory db");
        let events = db.list_events().expect("list events");
        assert!(events.len() >= 4, "Should have preloaded WoWS streams");

        let utc = normalize_to_utc("2026-12-15T18:00", "Africa/Lome").expect("normalize");
        assert_eq!(utc, "2026-12-15T18:00:00+00:00");

        let created = db
            .create_event(
                CreateEventInput {
                    title: "Test Stream".to_string(),
                    description: Some("Desc".to_string()),
                    category: Some("twitch".to_string()),
                    url: Some("https://twitch.tv/test".to_string()),
                    start_time: utc.clone(),
                    timezone: Some("Africa/Lome".to_string()),
                    is_active: Some(true),
                    reminder_offsets: Some(vec![15, 5, 0]),
                },
                utc,
            )
            .expect("create");

        assert_eq!(created.title, "Test Stream");
        assert_eq!(created.reminder_offsets, vec![15, 5, 0]);

        let updated = db
            .update_event(
                UpdateEventInput {
                    id: created.id.clone(),
                    title: Some("Test Stream Updated".to_string()),
                    description: None,
                    category: None,
                    url: None,
                    start_time: None,
                    timezone: None,
                    is_active: Some(false),
                    reminder_offsets: None,
                },
                None,
            )
            .expect("update");
        assert_eq!(updated.title, "Test Stream Updated");
        assert!(!updated.is_active);

        let deleted = db.delete_event(&created.id).expect("delete");
        assert!(deleted);
    }

    #[test]
    fn test_reminder_deduplication_and_settings() {
        let db = Database::in_memory().expect("in-memory db");
        let log = ReminderLog {
            id: "log-1".to_string(),
            event_id: "ev-1".to_string(),
            event_title: "Stream".to_string(),
            offset_minutes: 15,
            scheduled_for: "2026-12-15T17:45:00+00:00".to_string(),
            sent_at: "2026-12-15T17:45:01+00:00".to_string(),
            status: "sent".to_string(),
        };

        assert!(!db
            .has_reminder_been_sent("ev-1", 15, "2026-12-15T17:45:00+00:00")
            .unwrap());
        db.insert_reminder_log(&log).unwrap();
        assert!(db
            .has_reminder_been_sent("ev-1", 15, "2026-12-15T17:45:00+00:00")
            .unwrap());

        let mut settings = AppSettings::default();
        settings.theme = "light".to_string();
        db.save_settings(&settings).unwrap();
        let loaded = db.get_settings().unwrap();
        assert_eq!(loaded.theme, "light");
        assert_eq!(loaded.timezone, "Africa/Lome");
    }

    #[test]
    fn test_ics_roundtrip() {
        let db = Database::in_memory().expect("in-memory db");
        let events = db.list_events().unwrap();
        let ics = export_ics(&events);
        assert!(ics.contains("BEGIN:VCALENDAR"));
        let parsed = parse_ics(&ics, "Africa/Lome", &[15, 10, 5, 0]).unwrap();
        assert_eq!(parsed.len(), events.len());
    }
}
