#[derive(serde::Deserialize)]
pub struct UpdateTaskTemplateRequest {
    pub name: Option<String>,
    pub detail: Option<String>,
    pub warning_distance_metres: Option<i32>,
    pub alarm_distance_metres: Option<i32>,
    pub workgroup: Option<String>,
}
