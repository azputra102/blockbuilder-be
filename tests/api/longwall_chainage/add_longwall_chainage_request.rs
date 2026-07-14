#[derive(serde::Serialize)]
pub struct AddLongwallChainageRequest {
    pub length_metres: i32,
    pub starting_position_metres: i32,
    pub crew_completed: uuid::Uuid,
}
