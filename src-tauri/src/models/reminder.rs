use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ReminderLog {
    pub id: String,
    pub event_id: String,
    pub event_title: String,
    pub offset_minutes: i64,
    pub scheduled_for: String,
    pub sent_at: String,
    pub status: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ReminderNotificationPayload {
    pub event_id: String,
    pub title: String,
    pub body: String,
    pub offset_minutes: i64,
    pub url: Option<String>,
    pub sent_at: String,
}
