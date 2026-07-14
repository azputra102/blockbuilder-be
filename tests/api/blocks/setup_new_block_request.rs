#[derive(serde::Serialize)]
pub struct SetupNewBlockRequest {
    pub title: String,
    pub total_length_metres: i32,
}
