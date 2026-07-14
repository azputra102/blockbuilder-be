use crate::blocks::block_status::BlockStatus;

#[derive(serde::Serialize, Default)]
pub struct UpdateBlockRequest {
    pub title: Option<String>,
    pub total_length_metres: Option<i32>,
    pub status: Option<BlockStatus>,
    pub current_chainage_metres: Option<i32>,
}
