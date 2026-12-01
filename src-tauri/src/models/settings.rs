use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AppSettings {
    pub timezone: String,
    pub default_reminder_offsets: Vec<i64>,
    pub notifications_enabled: bool,
    pub notifications_paused: bool,
    pub autostart_enabled: bool,
    pub minimize_to_tray: bool,
    pub theme: String,
    pub missed_reminder_window_minutes: i64,
}

impl Default for AppSettings {
    fn default() -> Self {
        Self {
            timezone: "Africa/Lome".to_string(),
            default_reminder_offsets: vec![15, 10, 5, 0],
            notifications_enabled: true,
            notifications_paused: false,
            autostart_enabled: false,
            minimize_to_tray: true,
            theme: "dark".to_string(),
            missed_reminder_window_minutes: 30,
        }
    }
}
