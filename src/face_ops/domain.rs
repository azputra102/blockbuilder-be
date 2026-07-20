use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use sqlx::FromRow;
use uuid::Uuid;

/// Creep TARP thresholds (mm absolute offset from design centreline).
#[derive(Debug, Clone, Serialize, Deserialize, FromRow)]
pub struct CreepSettings {
    pub block_id: Uuid,
    pub green_mm: f64,
    pub yellow_mm: f64,
    pub display_half_span_mm: f64,
    pub notes: String,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

impl CreepSettings {
    pub fn tarp_band(offset_mm: f64, green_mm: f64, yellow_mm: f64) -> &'static str {
        let a = offset_mm.abs();
        if a <= green_mm {
            "green"
        } else if a <= yellow_mm {
            "yellow"
        } else {
            "red"
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, FromRow)]
pub struct CreepMeasurement {
    pub id: Uuid,
    pub block_id: Uuid,
    pub face_chainage_m: f64,
    /// − = toward MG, + = toward TG (mm).
    pub offset_mm: f64,
    pub crew_id: Option<Uuid>,
    pub note: String,
    pub created_by: Option<Uuid>,
    pub created_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CreepMeasurementView {
    #[serde(flatten)]
    pub measurement: CreepMeasurement,
    pub tarp_band: String,
    pub toward: String,
}

impl CreepMeasurementView {
    pub fn from_row(m: CreepMeasurement, green_mm: f64, yellow_mm: f64) -> Self {
        let toward = if m.offset_mm > 0.5 {
            "tg".into()
        } else if m.offset_mm < -0.5 {
            "mg".into()
        } else {
            "centre".into()
        };
        let tarp_band =
            CreepSettings::tarp_band(m.offset_mm, green_mm, yellow_mm).to_string();
        Self {
            measurement: m,
            tarp_band,
            toward,
        }
    }
}

#[derive(Debug, Deserialize)]
pub struct UpdateCreepSettingsRequest {
    pub green_mm: Option<f64>,
    pub yellow_mm: Option<f64>,
    pub display_half_span_mm: Option<f64>,
    pub notes: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct CreateCreepMeasurementRequest {
    pub face_chainage_m: f64,
    /// Signed mm: negative → MG, positive → TG.
    pub offset_mm: f64,
    pub crew_id: Option<Uuid>,
    pub note: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, FromRow)]
pub struct GasSettings {
    pub block_id: Uuid,
    pub source: String,
    pub tag_map: serde_json::Value,
    pub mock_seed: i32,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Deserialize)]
pub struct UpdateGasSettingsRequest {
    pub source: Option<String>,
    pub tag_map: Option<serde_json::Value>,
    pub mock_seed: Option<i32>,
}

#[derive(Debug, Clone, Serialize, Deserialize, FromRow)]
pub struct GasReading {
    pub block_id: Uuid,
    pub location: String,
    pub ch4_pct: Option<f64>,
    pub co_ppm: Option<f64>,
    pub o2_pct: Option<f64>,
    pub status: String,
    pub source: String,
    pub quality: String,
    pub observed_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize)]
pub struct GasSnapshot {
    pub block_id: Uuid,
    pub source: String,
    pub mg: GasReading,
    pub tg: GasReading,
    pub provider_note: String,
}
