use crate::blocks::block_status::BlockStatus;
use chrono::{DateTime, Utc};
use uuid::Uuid;

#[derive(serde::Deserialize, Debug, Clone)]
pub struct BlockResponse {
    pub id: Uuid,
    pub title: String,
    pub total_length_metres: i32,
    pub status: BlockStatus,
    pub current_chainage_metres: i32,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}
