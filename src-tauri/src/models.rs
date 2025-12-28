use serde::{Deserialize, Serialize};
use chrono::Utc;
use uuid::Uuid;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ClipboardItem {
    pub id: String,
    pub kind: String, // "text" for MVP
    pub text: String,
    #[serde(rename = "createdAt")]
    pub created_at: i64,
    pub pinned: bool,
    #[serde(rename = "sourceApp")]
    pub source_app: Option<String>,
    pub tags: Option<Vec<String>>,
}

impl ClipboardItem {
    pub fn new_text(text: String) -> Self {
        Self {
            id: Uuid::new_v4().to_string(),
            kind: "text".to_string(),
            text,
            created_at: Utc::now().timestamp_millis(),
            pinned: false,
            source_app: None,
            tags: None,
        }
    }
}
