use std::fs;
use tauri::State;

use crate::database::Database;
use crate::models::Event;
use crate::services::ics::{export_ics, parse_ics};

#[tauri::command]
pub fn import_ics_file(db: State<'_, Database>, path: String) -> Result<Vec<Event>, String> {
    let content =
        fs::read_to_string(&path).map_err(|e| format!("Impossible de lire '{}' : {}", path, e))?;
    let settings = db.get_settings()?;
    let inputs = parse_ics(&content, &settings.timezone, &settings.default_reminder_offsets)?;

    let mut created = Vec::new();
    for input in inputs {
        let start_utc = input.start_time.clone();
        let ev = db.create_event(input, start_utc)?;
        created.push(ev);
    }

    Ok(created)
}

#[tauri::command]
pub fn export_ics_file(db: State<'_, Database>, path: String) -> Result<usize, String> {
    let events = db.list_events()?;
    let ics_content = export_ics(&events);
    fs::write(&path, ics_content)
        .map_err(|e| format!("Impossible d'écrire '{}' : {}", path, e))?;
    Ok(events.len())
}
