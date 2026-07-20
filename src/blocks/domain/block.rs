use crate::blocks::BlockStatus;
use chrono::{DateTime, Utc};
use uuid::Uuid;

#[derive(serde::Serialize)]
pub struct Block {
    pub id: Uuid,
    pub title: String,
    pub total_length_metres: i32,
    pub status: BlockStatus,
    pub current_chainage_metres: i32,
    pub image_path: Option<String>,
    /// Vertical board side for maingate: "top" | "bottom"
    pub mg_side: String,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}
