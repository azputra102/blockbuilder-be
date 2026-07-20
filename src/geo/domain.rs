use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use serde_json::Value as JsonValue;
use uuid::Uuid;

/// Site-tunable MPa bands. Red = highest MPa.
pub fn severity_band_for_mpa(mpa: f64) -> &'static str {
    if mpa >= 100.0 {
        "high"
    } else if mpa >= 50.0 {
        "mid"
    } else {
        "low"
    }
}

pub fn colour_for_band(band: &str) -> &'static str {
    match band {
        "high" => "#EF4444",
        "mid" => "#F59E0B",
        "low" => "#22C55E",
        _ => "#A1A1AA",
    }
}

/// Roles allowed to create/edit/field-revise geo polygons (option B).
pub fn can_edit_geo(role: &str) -> bool {
    matches!(
        role,
        "geo_editor" | "superintendent" | "deputy" | "super"
    )
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GeoPoint {
    /// Chainage metres along the block (same datum as sequence board).
    pub ch: f64,
    /// Lateral position across face 0.0 = MG … 1.0 = TG.
    pub lat: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GeoGeometry {
    pub points: Vec<GeoPoint>,
}

impl GeoGeometry {
    pub fn chainage_extent(&self) -> Option<(f64, f64)> {
        if self.points.is_empty() {
            return None;
        }
        let mut min = f64::MAX;
        let mut max = f64::MIN;
        for p in &self.points {
            min = min.min(p.ch);
            max = max.max(p.ch);
        }
        if min <= max {
            Some((min, max))
        } else {
            None
        }
    }

    pub fn valid(&self) -> bool {
        self.points.len() >= 3
            && self
                .points
                .iter()
                .all(|p| p.lat >= 0.0 && p.lat <= 1.0 && p.ch.is_finite())
    }
}

#[derive(Debug, Clone, Serialize, sqlx::FromRow)]
pub struct GeoAnomaly {
    pub id: Uuid,
    pub block_id: Uuid,
    pub mpa_value: f64,
    pub severity_band: String,
    pub geometry_json: JsonValue,
    pub chainage_min: f64,
    pub chainage_max: f64,
    pub label: String,
    pub location_hint: String,
    pub source: String,
    pub confidence: String,
    pub created_by: Option<Uuid>,
    pub updated_by: Option<Uuid>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, sqlx::FromRow)]
pub struct GeoAnomalyHistory {
    pub id: Uuid,
    pub anomaly_id: Uuid,
    pub block_id: Uuid,
    pub actor_user_id: Option<Uuid>,
    pub actor_name: String,
    pub action: String,
    pub before_json: Option<JsonValue>,
    pub after_json: Option<JsonValue>,
    pub note: Option<String>,
    pub created_at: DateTime<Utc>,
}

#[derive(Debug, Deserialize)]
pub struct CreateGeoAnomalyRequest {
    pub mpa_value: f64,
    pub geometry: GeoGeometry,
    #[serde(default)]
    pub label: String,
    #[serde(default = "default_location")]
    pub location_hint: String,
    #[serde(default = "default_source")]
    pub source: String,
    #[serde(default = "default_confidence")]
    pub confidence: String,
    pub note: Option<String>,
}

fn default_location() -> String {
    "face".into()
}
fn default_source() -> String {
    "predicted".into()
}
fn default_confidence() -> String {
    "modelled".into()
}

#[derive(Debug, Deserialize)]
pub struct UpdateGeoAnomalyRequest {
    pub mpa_value: Option<f64>,
    pub geometry: Option<GeoGeometry>,
    pub label: Option<String>,
    pub location_hint: Option<String>,
    pub source: Option<String>,
    pub confidence: Option<String>,
    /// When true, marks field revise (observed/revised) for end-of-shift ground truth.
    #[serde(default)]
    pub field_revise: bool,
    pub note: Option<String>,
}

#[derive(Debug, Serialize)]
pub struct GeoAnomalyView {
    #[serde(flatten)]
    pub anomaly: GeoAnomaly,
    pub colour: String,
}

impl From<GeoAnomaly> for GeoAnomalyView {
    fn from(anomaly: GeoAnomaly) -> Self {
        let colour = colour_for_band(&anomaly.severity_band).to_string();
        Self { anomaly, colour }
    }
}

#[derive(Debug, Clone, Serialize, sqlx::FromRow)]
pub struct GeoDocumentMeta {
    pub id: Uuid,
    pub block_id: Uuid,
    pub title: String,
    pub original_name: String,
    pub content_type: String,
    pub byte_size: i32,
    pub uploaded_by: Option<Uuid>,
    pub created_at: DateTime<Utc>,
}

#[derive(Debug, Deserialize)]
pub struct UploadGeoDocumentRequest {
    pub title: Option<String>,
    pub original_name: String,
    /// PDF (or other) as base64 — demo-friendly without multipart.
    pub content_base64: String,
    #[serde(default = "default_pdf_type")]
    pub content_type: String,
}

fn default_pdf_type() -> String {
    "application/pdf".into()
}
