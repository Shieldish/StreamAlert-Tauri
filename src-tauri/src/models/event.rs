use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Event {
    pub id: String,
    pub title: String,
    pub description: String,
    pub category: String,
    pub url: Option<String>,
    /// Stored as UTC RFC3339 string
    pub start_time: String,
    pub timezone: String,
    pub is_active: bool,
    pub is_preloaded: bool,
    pub reminder_offsets: Vec<i64>,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CreateEventInput {
    pub title: String,
    pub description: Option<String>,
    pub category: Option<String>,
    pub url: Option<String>,
    pub start_time: String,
    pub timezone: Option<String>,
    pub is_active: Option<bool>,
    pub reminder_offsets: Option<Vec<i64>>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateEventInput {
    pub id: String,
    pub title: Option<String>,
    pub description: Option<String>,
    pub category: Option<String>,
    pub url: Option<String>,
    pub start_time: Option<String>,
    pub timezone: Option<String>,
    pub is_active: Option<bool>,
    pub reminder_offsets: Option<Vec<i64>>,
}
