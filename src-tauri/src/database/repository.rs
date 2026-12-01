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
        let timezone = input.timezone.unwrap_or_else(|| "Africa/Lome".to_string());
        let description = input.description.unwrap_or_default();
        let category = input.category.unwrap_or_else(|| "custom".to_string());
        let is_active = input.is_active.unwrap_or(true);
        let mut offsets = input.reminder_offsets.unwrap_or_else(|| vec![15, 10, 5, 0]);
        offsets.sort_unstable_by(|a, b| b.cmp(a));
        offsets.dedup();
        let offsets_json = serde_json::to_string(&offsets).map_err(|e| e.to_string())?;

        self.with_conn(|conn| {
            conn.execute(
                "INSERT INTO events (
                    id, title, description, category, url, start_time, timezone,
                    is_active, is_preloaded, reminder_offsets, created_at, updated_at
                ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, 0, ?9, ?10, ?10)",
                params![
                    id,
                    input.title.trim(),
                    description.trim(),
                    category,
                    input.url.filter(|u| !u.trim().is_empty()),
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
                title: input.title.trim().to_string(),
                description: description.trim().to_string(),
                category,
                url: None, // fetched below if needed, or return directly
                start_time: normalized_start_utc,
                timezone,
                is_active,
                is_preloaded: false,
                reminder_offsets: offsets,
                created_at: now.clone(),
                updated_at: now,
            })
        })?;

        self.get_event(&id_lookup_fix(&self, &input.title)) // wait, we have id!
    }
}
