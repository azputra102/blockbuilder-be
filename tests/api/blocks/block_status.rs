use std::fmt::Display;

#[derive(serde::Serialize, serde::Deserialize, Debug, PartialEq, Clone)]
pub enum BlockStatus {
    Draft,
    InProgress,
    Complete,
}

impl Default for BlockStatus {
    fn default() -> Self {
        Self::Draft
    }
}

impl From<&str> for BlockStatus {
    fn from(s: &str) -> Self {
        match s {
            "draft" => Self::Draft,
            "in_progress" => Self::InProgress,
            "complete" => Self::Complete,
            _ => Self::Draft,
        }
    }
}

impl From<String> for BlockStatus {
    fn from(s: String) -> Self {
        Self::from(s.as_str())
    }
}

impl Display for BlockStatus {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            Self::Draft => write!(f, "draft"),
            Self::InProgress => write!(f, "in_progress"),
            Self::Complete => write!(f, "complete"),
        }
    }
}
