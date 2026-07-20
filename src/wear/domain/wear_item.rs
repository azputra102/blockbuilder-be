use chrono::{DateTime, Utc};
use uuid::Uuid;

/// A wear consumable tracked against a longwall block (tonnes-based life + OEM measure limits).
#[derive(Debug, Clone, serde::Serialize, sqlx::FromRow)]
pub struct WearItem {
    pub id: Uuid,
    pub block_id: Uuid,
    pub name: String,
    pub category: String,
    pub tonnes_per_item: f64,
    pub zero_offset_tonnes: f64,
    pub oem_ref: Option<String>,
    pub sort_order: i32,
    /// Dimensional "as new" (e.g. mm thickness). None = measure tracking off.
    pub measure_as_new: Option<f64>,
    /// Scrap / change-out limit measurement.
    pub measure_limit: Option<f64>,
    pub measure_unit: Option<String>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

/// One OEM / offline check reading on a wear component.
#[derive(Debug, Clone, serde::Serialize, sqlx::FromRow)]
pub struct WearMeasurement {
    pub id: Uuid,
    pub wear_item_id: Uuid,
    pub measured_at: DateTime<Utc>,
    pub value: f64,
    pub metres_at_measure: f64,
    pub tonnes_at_measure: f64,
    pub note: Option<String>,
    pub created_at: DateTime<Utc>,
}
