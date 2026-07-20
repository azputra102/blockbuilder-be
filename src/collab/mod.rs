//! Live multi-user collaboration (Miro-style board sync).
//!
//! - WebSocket at `GET /api/collab/ws?token=…&block_id=…`
//! - Presence (who is on which block)
//! - Domain change fan-out so every desktop stays in sync with Postgres
//!
//! Architecture: Postgres remains source of truth. Clients mutate via REST;
//! successful mutations publish lightweight events; peers invalidate/refetch.

mod emit;
mod hub;
mod messages;
mod ws;

pub use emit::emit;
pub use hub::{CollabHub, CollabHubHandle};
pub use messages::*;
pub use ws::collab_ws;
