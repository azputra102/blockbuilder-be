use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

/// Wire protocol: client → server
#[derive(Debug, Clone, Deserialize)]
#[serde(tag = "type", rename_all = "snake_case")]
pub enum ClientMessage {
    /// Join / focus a block board
    Join {
        block_id: Uuid,
        display_name: String,
        colour: Option<String>,
    },
    /// Leave current board (or all)
    Leave { block_id: Option<Uuid> },
    /// Heartbeat + optional cursor in board pixel/metre space
    Presence {
        block_id: Uuid,
        cursor_x: Option<f64>,
        cursor_y: Option<f64>,
        /// Optional free-form activity label (e.g. "editing task")
        activity: Option<String>,
    },
    /// Client-originated chat / sticky note for demos
    Note {
        block_id: Uuid,
        text: String,
    },
    Ping,
}

/// Wire protocol: server → client
#[derive(Debug, Clone, Serialize)]
#[serde(tag = "type", rename_all = "snake_case")]
pub enum ServerMessage {
    Hello {
        session_id: Uuid,
        server_time: DateTime<Utc>,
    },
    PresenceSnapshot {
        block_id: Uuid,
        peers: Vec<PeerPresence>,
    },
    PeerJoined {
        block_id: Uuid,
        peer: PeerPresence,
    },
    PeerLeft {
        block_id: Uuid,
        user_id: Uuid,
        session_id: Uuid,
    },
    PeerMoved {
        block_id: Uuid,
        peer: PeerPresence,
    },
    /// Domain entity changed — clients should refetch relevant queries
    DomainEvent {
        event: DomainEvent,
    },
    Note {
        block_id: Uuid,
        from_user_id: Uuid,
        from_name: String,
        text: String,
        at: DateTime<Utc>,
    },
    Pong {
        server_time: DateTime<Utc>,
    },
    Error {
        message: String,
    },
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PeerPresence {
    pub session_id: Uuid,
    pub user_id: Uuid,
    pub display_name: String,
    pub colour: String,
    pub block_id: Uuid,
    pub cursor_x: Option<f64>,
    pub cursor_y: Option<f64>,
    pub activity: Option<String>,
    pub last_seen: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DomainEvent {
    pub id: Uuid,
    pub at: DateTime<Utc>,
    pub actor_user_id: Option<Uuid>,
    pub actor_name: Option<String>,
    /// e.g. block, chainage, monorail_chainage, task, crew, pillar, wear_item, wear_measurement
    pub entity: String,
    /// created | updated | deleted | seeded
    pub action: String,
    pub block_id: Option<Uuid>,
    pub entity_id: Option<Uuid>,
    /// Optional JSON payload hint (ids only; full state stays in REST)
    pub summary: Option<String>,
}

impl DomainEvent {
    pub fn new(
        entity: impl Into<String>,
        action: impl Into<String>,
        block_id: Option<Uuid>,
        entity_id: Option<Uuid>,
        actor_user_id: Option<Uuid>,
        actor_name: Option<String>,
        summary: Option<String>,
    ) -> Self {
        Self {
            id: Uuid::new_v4(),
            at: Utc::now(),
            actor_user_id,
            actor_name,
            entity: entity.into(),
            action: action.into(),
            block_id,
            entity_id,
            summary,
        }
    }
}
