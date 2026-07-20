use crate::blocks::domain::block_length::BlockLength;
use crate::blocks::domain::block_title::BlockTitle;

pub struct SetupNewBlockRequest {
    pub title: BlockTitle,
    pub total_length_metres: BlockLength,
    /// "top" | "bottom" — which vertical edge is maingate
    pub mg_side: String,
}
