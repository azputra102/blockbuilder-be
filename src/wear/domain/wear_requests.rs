use chrono::{DateTime, Utc};
use serde::Deserialize;

#[derive(Debug, Deserialize)]
pub struct CreateWearItemRequest {
    pub name: String,
    pub category: String,
    pub tonnes_per_item: f64,
    pub zero_offset_tonnes: Option<f64>,
    pub oem_ref: Option<String>,
    pub sort_order: Option<i32>,
    pub measure_as_new: Option<f64>,
    pub measure_limit: Option<f64>,
    pub measure_unit: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct UpdateWearItemRequest {
    pub name: Option<String>,
    pub category: Option<String>,
    pub tonnes_per_item: Option<f64>,
    pub zero_offset_tonnes: Option<f64>,
    pub oem_ref: Option<String>,
    pub sort_order: Option<i32>,
    pub measure_as_new: Option<f64>,
    pub measure_limit: Option<f64>,
    pub measure_unit: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct UpdateWearSettingsRequest {
    pub tonnes_per_metre: f64,
}

/// Zero a component counter after change-out.
#[derive(Debug, Deserialize)]
pub struct ZeroWearItemRequest {
    pub total_tonnes: f64,
}

#[derive(Debug, Deserialize)]
pub struct CreateWearMeasurementRequest {
    pub value: f64,
    pub metres_at_measure: f64,
    pub tonnes_at_measure: f64,
    pub measured_at: Option<DateTime<Utc>>,
    pub note: Option<String>,
}
