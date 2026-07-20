use chrono::{DateTime, Utc};
use uuid::Uuid;

/// Per-block site density used to convert retreat metres → tonnes.
#[derive(Debug, Clone, serde::Serialize, sqlx::FromRow)]
pub struct BlockWearSettings {
    pub block_id: Uuid,
    pub tonnes_per_metre: f64,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}
