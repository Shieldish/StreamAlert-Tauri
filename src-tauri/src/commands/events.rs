use tauri::State;

use crate::database::Database;
use crate::models::{CreateEventInput, Event, ReminderLog, UpdateEventInput};
use crate::services::timezone::normalize_to_utc;

#[tauri::command]
pub fn list_events(db: State<'_, Database>) -> Result<Vec<Event>, String> {
    db.list_events()
}

#[tauri::command]
pub fn create_event(db: State<'_, Database>, input: CreateEventInput) -> Result<Event, String> {
    let settings = db.get_settings()?;
    let tz = input
        .timezone
        .clone()
        .unwrap_or_else(|| settings.timezone.clone());
    let normalized_utc = normalize_to_utc(&input.start_time, &tz)?;
    db.create_event(input, normalized_utc)
}

#[tauri::command]
pub fn update_event(db: State<'_, Database>, input: UpdateEventInput) -> Result<Event, String> {
    let normalized_utc = match (&input.start_time, &input.timezone) {
        (Some(start), Some(tz)) => Some(normalize_to_utc(start, tz)?),
        (Some(start), None) => {
            let existing = db
                .get_event(&input.id)?
                .ok_or_else(|| format!("Événement introuvable : {}", input.id))?;
            Some(normalize_to_utc(start, &existing.timezone)?)
        }
        _ => None,
    };
    db.update_event(input, normalized_utc)
}

#[tauri::command]
pub fn delete_event(db: State<'_, Database>, id: String) -> Result<bool, String> {
    db.delete_event(&id)
}

#[tauri::command]
pub fn toggle_event(db: State<'_, Database>, id: String, is_active: bool) -> Result<Event, String> {
    db.toggle_event(&id, is_active)
}

#[tauri::command]
pub fn preload_wows_events(db: State<'_, Database>) -> Result<usize, String> {
    db.preload_wows_events()
}

#[tauri::command]
pub fn list_reminder_logs(db: State<'_, Database>, limit: Option<usize>) -> Result<Vec<ReminderLog>, String> {
    db.list_reminder_logs(limit.unwrap_or(50))
}

#[tauri::command]
pub fn clear_reminder_logs(db: State<'_, Database>) -> Result<(), String> {
    db.clear_reminder_logs()
}
