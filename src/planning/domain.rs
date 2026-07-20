use chrono::{DateTime, NaiveDate, Utc};
use serde::{Deserialize, Serialize};
use serde_json::Value as JsonValue;
use uuid::Uuid;

pub const SHIFTS: &[&str] = &["DS", "AS", "NS"];

#[derive(Debug, Clone, Serialize, sqlx::FromRow)]
pub struct PlanWeek {
    pub id: Uuid,
    pub block_id: Uuid,
    pub week_start: NaiveDate,
    pub status: String,
    pub locked_at: Option<DateTime<Utc>>,
    pub locked_by: Option<Uuid>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, sqlx::FromRow)]
pub struct PlanCell {
    pub id: Uuid,
    pub week_id: Uuid,
    pub day_of_week: i32,
    pub shift: String,
    pub target_metres: Option<f64>,
    pub manning_note: String,
    pub equipment_note: String,
    pub high_risk: bool,
}

#[derive(Debug, Clone, Serialize, sqlx::FromRow)]
pub struct PlanTask {
    pub id: Uuid,
    pub cell_id: Uuid,
    pub sort_order: i32,
    pub title: String,
    pub sequence_task_id: Option<Uuid>,
    pub chainage_from: Option<f64>,
    pub chainage_to: Option<f64>,
    pub notes: String,
}

#[derive(Debug, Clone, Serialize, sqlx::FromRow)]
pub struct PlanAuditEntry {
    pub id: Uuid,
    pub block_id: Uuid,
    pub entity_type: String,
    pub entity_id: Option<Uuid>,
    pub action: String,
    pub actor_user_id: Option<Uuid>,
    pub actor_name: String,
    pub before_json: Option<JsonValue>,
    pub after_json: Option<JsonValue>,
    pub note: Option<String>,
    pub created_at: DateTime<Utc>,
}

#[derive(Debug, Serialize)]
pub struct PlanCellView {
    #[serde(flatten)]
    pub cell: PlanCell,
    pub tasks: Vec<PlanTask>,
}

#[derive(Debug, Serialize)]
pub struct PlanWeekView {
    #[serde(flatten)]
    pub week: PlanWeek,
    pub cells: Vec<PlanCellView>,
}

#[derive(Debug, Deserialize)]
pub struct EnsureWeekRequest {
    /// Monday of the week (YYYY-MM-DD). If omitted, current week Monday (UTC).
    pub week_start: Option<NaiveDate>,
}

#[derive(Debug, Deserialize)]
pub struct UpdateCellRequest {
    pub target_metres: Option<f64>,
    pub manning_note: Option<String>,
    pub equipment_note: Option<String>,
    pub high_risk: Option<bool>,
    pub note: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct CreatePlanTaskRequest {
    pub title: String,
    pub sequence_task_id: Option<Uuid>,
    pub chainage_from: Option<f64>,
    pub chainage_to: Option<f64>,
    pub notes: Option<String>,
    pub sort_order: Option<i32>,
    pub audit_note: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct UpdatePlanTaskRequest {
    pub title: Option<String>,
    pub sequence_task_id: Option<Uuid>,
    pub chainage_from: Option<f64>,
    pub chainage_to: Option<f64>,
    pub notes: Option<String>,
    pub sort_order: Option<i32>,
    pub audit_note: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct LockWeekRequest {
    pub note: Option<String>,
}

#[derive(Debug, Serialize)]
pub struct ShiftPackView {
    pub week_id: Uuid,
    pub week_start: NaiveDate,
    pub week_status: String,
    pub day_of_week: i32,
    pub shift: String,
    pub cell: PlanCellView,
    pub geo_notes: Vec<String>,
}

#[derive(Debug, Deserialize)]
pub struct ShiftPackQuery {
    pub day_of_week: i32,
    pub shift: String,
    pub week_start: Option<NaiveDate>,
}

#[derive(Debug, Serialize)]
pub struct Window24hView {
    pub week: PlanWeekView,
    pub slots: Vec<ShiftPackView>,
}
