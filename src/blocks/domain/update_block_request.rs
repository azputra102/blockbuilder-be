use crate::blocks::BlockStatus;

#[derive(Debug, serde::Deserialize)]
pub struct UpdateBlockRequest {
    pub title: Option<String>,
    pub total_length_metres: Option<i32>,
    pub status: Option<BlockStatus>,
    pub current_chainage_metres: Option<i32>,
    pub image_path: Option<String>,
    pub mg_side: Option<String>,
}
