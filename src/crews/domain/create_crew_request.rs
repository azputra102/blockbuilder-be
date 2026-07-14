#[derive(serde::Deserialize)]
pub struct CreateCrewRequest {
    pub name: String,
    pub colour: String,
}
