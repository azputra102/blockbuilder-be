use chrono::{DateTime, Utc};
use uuid::Uuid;

#[allow(dead_code)]
#[derive(serde::Deserialize, Debug, Clone)]
pub struct LongwallChainageResponse {
    pub id: Uuid,
    pub block_id: Uuid,
    pub length_metres: i32,
    pub starting_position_metres: i32,
    pub crew_completed: Uuid,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}
