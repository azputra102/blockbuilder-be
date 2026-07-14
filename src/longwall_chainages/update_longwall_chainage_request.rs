use uuid::Uuid;

#[derive(serde::Deserialize, Debug, Clone)]
pub struct UpdateLongwallChainageRequest {
    pub crew_completed: Option<Uuid>,
    pub length_metres: Option<i32>,
    pub starting_position_metres: Option<i32>,
}
