#[derive(serde::Deserialize, Debug)]
pub struct UpdateCrewRequest {
    pub name: Option<String>,
    pub colour: Option<String>,
}
