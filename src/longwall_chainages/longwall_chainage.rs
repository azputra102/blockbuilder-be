use chrono::{DateTime, Utc};
use uuid::Uuid;

#[derive(serde::Serialize, Debug, Clone)]
pub struct LongwallChainage {
    pub id: Uuid,
    pub block_id: Uuid,
    pub crew_completed: Uuid,
    pub length_metres: i32,
    pub starting_position_metres: i32,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}
