use chrono::{DateTime, Utc};
use uuid::Uuid;

#[derive(serde::Serialize)]
pub struct TaskTemplate {
    pub id: Uuid,
    pub name: String,
    pub detail: String,
    pub warning_distance_metres: i32,
    pub alarm_distance_metres: i32,
    pub workgroup: String,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}
