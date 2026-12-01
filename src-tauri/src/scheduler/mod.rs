use chrono::{DateTime, Duration, Utc};
use tauri::{AppHandle, Emitter};
use tauri_plugin_notification::NotificationExt;
use tokio::time::{interval, Duration as TokioDuration};
use tracing::{error, info, warn};
use uuid::Uuid;

use crate::database::Database;
use crate::models::{ReminderLog, ReminderNotificationPayload};

pub fn start_scheduler(app: AppHandle, db: Database) {
    tauri::async_runtime::spawn(async move {
        let mut ticker = interval(TokioDuration::from_secs(15));
        info!("ReminderScheduler démarré (intervalle 15s)");

        loop {
            ticker.tick().await;
            if let Err(err) = check_and_dispatch_reminders(&app, &db) {
                error!("Erreur dans ReminderScheduler : {}", err);
            }
        }
    });
}

pub fn check_and_dispatch_reminders(app: &AppHandle, db: &Database) -> Result<(), String> {
    let settings = db.get_settings()?;
    if !settings.notifications_enabled || settings.notifications_paused {
        return Ok(());
    }

    let events = db.list_events()?;
    let now = Utc::now();
    let missed_window = Duration::minutes(settings.missed_reminder_window_minutes.max(1));

    for event in events {
        if !event.is_active {
            continue;
        }

        let start_dt = match DateTime::parse_from_rfc3339(&event.start_time) {
            Ok(dt) => dt.with_timezone(&Utc),
            Err(e) => {
                warn!("Date invalide pour l'événement {} : {}", event.id, e);
                continue;
            }
        };

        for &offset in &event.reminder_offsets {
            let scheduled_for = start_dt - Duration::minutes(offset);
            if now < scheduled_for {
                continue;
            }

            let scheduled_str = scheduled_for.to_rfc3339();
            if db.has_reminder_been_sent(&event.id, offset, &scheduled_str)? {
                continue;
            }

            let lateness = now.signed_duration_since(scheduled_for);
            let now_str = now.to_rfc3339();

            if lateness <= missed_window {
                let (notif_title, notif_body) = if offset == 0 {
                    (
                        format!("🔴 C'est maintenant : {}", event.title),
                        "L'événement commence à l'instant !".to_string(),
                    )
                } else {
                    (
                        format!("⏰ Rappel (-{} min) : {}", offset, event.title),
                        format!("Démarre dans {} minute(s).", offset),
                    )
                };

                if settings.sound_enabled {
                    crate::services::sound::play_notification_chime();
                }

                if let Err(e) = app
                    .notification()
                    .builder()
                    .title(&notif_title)
                    .body(&notif_body)
                    .sound("Default")
                    .show()
                {
                    warn!("Échec notification Windows : {}", e);
                }

                let payload = ReminderNotificationPayload {
                    event_id: event.id.clone(),
                    title: notif_title,
                    body: notif_body,
                    offset_minutes: offset,
                    url: event.url.clone(),
                    sent_at: now_str.clone(),
                };
                let _ = app.emit("reminder-triggered", &payload);

                let log = ReminderLog {
                    id: Uuid::new_v4().to_string(),
                    event_id: event.id.clone(),
                    event_title: event.title.clone(),
                    offset_minutes: offset,
                    scheduled_for: scheduled_str,
                    sent_at: now_str,
                    status: "sent".to_string(),
                };
                db.insert_reminder_log(&log)?;
            } else {
                let log = ReminderLog {
                    id: Uuid::new_v4().to_string(),
                    event_id: event.id.clone(),
                    event_title: event.title.clone(),
                    offset_minutes: offset,
                    scheduled_for: scheduled_str,
                    sent_at: now_str,
                    status: "missed".to_string(),
                };
                db.insert_reminder_log(&log)?;
            }
        }
    }

    Ok(())
}
