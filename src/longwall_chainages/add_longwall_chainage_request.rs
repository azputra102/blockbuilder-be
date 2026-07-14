use uuid::Uuid;

#[derive(serde::Deserialize, Debug, Clone)]
pub struct AddLongwallChainageRequest {
    pub length_metres: i32,
    pub starting_position_metres: i32,
    pub crew_completed: Uuid,
}
