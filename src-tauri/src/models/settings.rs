use serde::{Deserialize, Serialize};

fn default_true() -> bool {
    true
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AppSettings {
    pub timezone: String,
    pub default_reminder_offsets: Vec<i64>,
    pub notifications_enabled: bool,
    pub notifications_paused: bool,
    #[serde(default = "default_true")]
    pub sound_enabled: bool,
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
            sound_enabled: true,
            autostart_enabled: false,
            minimize_to_tray: true,
            theme: "dark".to_string(),
            missed_reminder_window_minutes: 30,
        }
    }
}
