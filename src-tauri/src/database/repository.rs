use chrono::Utc;
use rusqlite::{params, OptionalExtension, Row};
use uuid::Uuid;

use crate::database::{seed, Database};
use crate::models::{AppSettings, CreateEventInput, Event, ReminderLog, UpdateEventInput};

fn map_event_row(row: &Row<'_>) -> Result<Event, rusqlite::Error> {
    let offsets_json: String = row.get(9)?;
    let reminder_offsets: Vec<i64> =
        serde_json::from_str(&offsets_json).unwrap_or_else(|_| vec![15, 10, 5, 0]);

    Ok(Event {
        id: row.get(0)?,
        title: row.get(1)?,
        description: row.get(2)?,
        category: row.get(3)?,
        url: row.get(4)?,
        start_time: row.get(5)?,
        timezone: row.get(6)?,
        is_active: row.get::<_, i64>(7)? != 0,
        is_preloaded: row.get::<_, i64>(8)? != 0,
        reminder_offsets,
        created_at: row.get(10)?,
        updated_at: row.get(11)?,
    })
}

fn normalize_offsets(offsets: Vec<i64>) -> Vec<i64> {
    let mut clean: Vec<i64> = offsets.into_iter().filter(|&x| x >= 0).collect();
    clean.sort_unstable_by(|a, b| b.cmp(a));
    clean.dedup();
    clean
}

impl Database {
    pub fn list_events(&self) -> Result<Vec<Event>, String> {
        self.with_conn(|conn| {
            let mut stmt = conn
                .prepare(
                    "SELECT id, title, description, category, url, start_time, timezone,
                            is_active, is_preloaded, reminder_offsets, created_at, updated_at
                     FROM events
                     ORDER BY start_time ASC",
                )
                .map_err(|e| e.to_string())?;

            let rows = stmt
                .query_map([], map_event_row)
                .map_err(|e| e.to_string())?;

            let mut events = Vec::new();
            for row in rows {
                events.push(row.map_err(|e| e.to_string())?);
            }
            Ok(events)
        })
    }

    pub fn get_event(&self, id: &str) -> Result<Option<Event>, String> {
        self.with_conn(|conn| {
            conn.query_row(
                "SELECT id, title, description, category, url, start_time, timezone,
                        is_active, is_preloaded, reminder_offsets, created_at, updated_at
                 FROM events WHERE id = ?1",
                params![id],
                map_event_row,
            )
            .optional()
            .map_err(|e| e.to_string())
        })
    }

    pub fn create_event(
        &self,
        input: CreateEventInput,
        normalized_start_utc: String,
    ) -> Result<Event, String> {
        let now = Utc::now().to_rfc3339();
        let id = Uuid::new_v4().to_string();
        let title = input.title.trim().to_string();
        if title.is_empty() {
            return Err("Le titre de l'événement ne peut pas être vide.".to_string());
        }

        let timezone = input.timezone.unwrap_or_else(|| "Africa/Lome".to_string());
        let description = input.description.unwrap_or_default().trim().to_string();
        let category = input.category.unwrap_or_else(|| "custom".to_string());
        let url = input.url.and_then(|u| {
            let trimmed = u.trim().to_string();
            if trimmed.is_empty() {
                None
            } else {
                Some(trimmed)
            }
        });
        let is_active = input.is_active.unwrap_or(true);
        let offsets = normalize_offsets(input.reminder_offsets.unwrap_or_else(|| vec![15, 10, 5, 0]));
        let offsets_json = serde_json::to_string(&offsets).map_err(|e| e.to_string())?;

        self.with_conn(|conn| {
            conn.execute(
                "INSERT INTO events (
                    id, title, description, category, url, start_time, timezone,
                    is_active, is_preloaded, reminder_offsets, created_at, updated_at
                ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, 0, ?9, ?10, ?10)",
                params![
                    id,
                    title,
                    description,
                    category,
                    url,
                    normalized_start_utc,
                    timezone,
                    if is_active { 1 } else { 0 },
                    offsets_json,
                    now,
                ],
            )
            .map_err(|e| e.to_string())?;

            Ok(Event {
                id,
                title,
                description,
                category,
                url,
                start_time: normalized_start_utc,
                timezone,
                is_active,
                is_preloaded: false,
                reminder_offsets: offsets,
                created_at: now.clone(),
                updated_at: now,
            })
        })
    }

    pub fn update_event(
        &self,
        input: UpdateEventInput,
        normalized_start_utc: Option<String>,
    ) -> Result<Event, String> {
        let existing = self
            .get_event(&input.id)?
            .ok_or_else(|| format!("Événement introuvable : {}", input.id))?;

        let title = input
            .title
            .map(|t| t.trim().to_string())
            .unwrap_or(existing.title);
        if title.is_empty() {
            return Err("Le titre de l'événement ne peut pas être vide.".to_string());
        }

        let description = input
            .description
            .map(|d| d.trim().to_string())
            .unwrap_or(existing.description);
        let category = input.category.unwrap_or(existing.category);
        let url = match input.url {
            Some(u) => {
                let trimmed = u.trim().to_string();
                if trimmed.is_empty() {
                    None
                } else {
                    Some(trimmed)
                }
            }
            None => existing.url,
        };
        let start_time = normalized_start_utc.unwrap_or(existing.start_time);
        let timezone = input.timezone.unwrap_or(existing.timezone);
        let is_active = input.is_active.unwrap_or(existing.is_active);
        let reminder_offsets = input
            .reminder_offsets
            .map(normalize_offsets)
            .unwrap_or(existing.reminder_offsets);
        let offsets_json = serde_json::to_string(&reminder_offsets).map_err(|e| e.to_string())?;
        let updated_at = Utc::now().to_rfc3339();

        self.with_conn(|conn| {
            conn.execute(
                "UPDATE events SET
                    title = ?1,
                    description = ?2,
                    category = ?3,
                    url = ?4,
                    start_time = ?5,
                    timezone = ?6,
                    is_active = ?7,
                    reminder_offsets = ?8,
                    updated_at = ?9
                 WHERE id = ?10",
                params![
                    title,
                    description,
                    category,
                    url,
                    start_time,
                    timezone,
                    if is_active { 1 } else { 0 },
                    offsets_json,
                    updated_at,
                    input.id,
                ],
            )
            .map_err(|e| e.to_string())?;

            Ok(Event {
                id: input.id,
                title,
                description,
                category,
                url,
                start_time,
                timezone,
                is_active,
                is_preloaded: existing.is_preloaded,
                reminder_offsets,
                created_at: existing.created_at,
                updated_at,
            })
        })
    }

    pub fn delete_event(&self, id: &str) -> Result<bool, String> {
        self.with_conn(|conn| {
            let affected = conn
                .execute("DELETE FROM events WHERE id = ?1", params![id])
                .map_err(|e| e.to_string())?;
            Ok(affected > 0)
        })
    }

    pub fn toggle_event(&self, id: &str, is_active: bool) -> Result<Event, String> {
        let updated_at = Utc::now().to_rfc3339();
        self.with_conn(|conn| {
            let affected = conn
                .execute(
                    "UPDATE events SET is_active = ?1, updated_at = ?2 WHERE id = ?3",
                    params![if is_active { 1 } else { 0 }, updated_at, id],
                )
                .map_err(|e| e.to_string())?;
            if affected == 0 {
                return Err(format!("Événement introuvable : {}", id));
            }
            Ok(())
        })?;

        self.get_event(id)?
            .ok_or_else(|| format!("Événement introuvable : {}", id))
    }

    pub fn preload_wows_events(&self) -> Result<usize, String> {
        self.with_conn(|conn| seed::preload_wows_streams(conn).map_err(|e| e.to_string()))
    }

    pub fn list_reminder_logs(&self, limit: usize) -> Result<Vec<ReminderLog>, String> {
        self.with_conn(|conn| {
            let mut stmt = conn
                .prepare(
                    "SELECT id, event_id, event_title, offset_minutes, scheduled_for, sent_at, status
                     FROM reminder_logs
                     ORDER BY sent_at DESC
                     LIMIT ?1",
                )
                .map_err(|e| e.to_string())?;

            let rows = stmt
                .query_map(params![limit as i64], |row| {
                    Ok(ReminderLog {
                        id: row.get(0)?,
                        event_id: row.get(1)?,
                        event_title: row.get(2)?,
                        offset_minutes: row.get(3)?,
                        scheduled_for: row.get(4)?,
                        sent_at: row.get(5)?,
                        status: row.get(6)?,
                    })
                })
                .map_err(|e| e.to_string())?;

            let mut logs = Vec::new();
            for row in rows {
                logs.push(row.map_err(|e| e.to_string())?);
            }
            Ok(logs)
        })
    }

    pub fn has_reminder_been_sent(
        &self,
        event_id: &str,
        offset_minutes: i64,
        scheduled_for: &str,
    ) -> Result<bool, String> {
        self.with_conn(|conn| {
            let count: i64 = conn
                .query_row(
                    "SELECT COUNT(*) FROM reminder_logs
                     WHERE event_id = ?1 AND offset_minutes = ?2 AND scheduled_for = ?3",
                    params![event_id, offset_minutes, scheduled_for],
                    |row| row.get(0),
                )
                .map_err(|e| e.to_string())?;
            Ok(count > 0)
        })
    }

    pub fn insert_reminder_log(&self, log: &ReminderLog) -> Result<(), String> {
        self.with_conn(|conn| {
            conn.execute(
                "INSERT OR IGNORE INTO reminder_logs (
                    id, event_id, event_title, offset_minutes, scheduled_for, sent_at, status
                ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
                params![
                    log.id,
                    log.event_id,
                    log.event_title,
                    log.offset_minutes,
                    log.scheduled_for,
                    log.sent_at,
                    log.status,
                ],
            )
            .map_err(|e| e.to_string())?;
            Ok(())
        })
    }

    pub fn clear_reminder_logs(&self) -> Result<(), String> {
        self.with_conn(|conn| {
            conn.execute("DELETE FROM reminder_logs", [])
                .map_err(|e| e.to_string())?;
            Ok(())
        })
    }

    pub fn get_settings(&self) -> Result<AppSettings, String> {
        self.with_conn(|conn| {
            let raw: Option<String> = conn
                .query_row(
                    "SELECT value FROM settings WHERE key = 'app_settings'",
                    [],
                    |row| row.get(0),
                )
                .optional()
                .map_err(|e| e.to_string())?;

            match raw {
                Some(json) => {
                    serde_json::from_str(&json).map_err(|e| format!("Paramètres invalides : {}", e))
                }
                None => Ok(AppSettings::default()),
            }
        })
    }

    pub fn save_settings(&self, settings: &AppSettings) -> Result<(), String> {
        let json = serde_json::to_string(settings).map_err(|e| e.to_string())?;
        self.with_conn(|conn| {
            conn.execute(
                "INSERT OR REPLACE INTO settings (key, value) VALUES ('app_settings', ?1)",
                params![json],
            )
            .map_err(|e| e.to_string())?;
            Ok(())
        })
    }
}
