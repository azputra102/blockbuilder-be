use crate::collab::messages::{DomainEvent, PeerPresence, ServerMessage};
use chrono::Utc;
use std::collections::HashMap;
use std::sync::Arc;
use tokio::sync::{RwLock, broadcast};
use uuid::Uuid;

const BROADCAST_CAPACITY: usize = 1024;
/// Drop presence rows that haven't been touched (join/cursor/heartbeat) recently.
/// Live clients refresh last_seen via presence pings ~every 25s.
/// Keep this tight so tunnel flaps don't leave ghost "+N with you" avatars.
const STALE_PRESENCE_SECS: i64 = 45;
const PRESENCE_COLOURS: &[&str] = &[
    "#F59E0B", "#22C55E", "#3B82F6", "#A855F7", "#EF4444", "#14B8A6", "#EAB308", "#EC4899",
];

#[derive(Clone)]
pub struct CollabHubHandle {
    inner: Arc<CollabHubInner>,
}

struct CollabHubInner {
    tx: broadcast::Sender<ServerMessage>,
    /// session_id → presence
    sessions: RwLock<HashMap<Uuid, PeerPresence>>,
}

pub struct CollabHub;

impl CollabHub {
    pub fn new() -> CollabHubHandle {
        let (tx, _) = broadcast::channel(BROADCAST_CAPACITY);
        CollabHubHandle {
            inner: Arc::new(CollabHubInner {
                tx,
                sessions: RwLock::new(HashMap::new()),
            }),
        }
    }
}

impl CollabHubHandle {
    pub fn subscribe(&self) -> broadcast::Receiver<ServerMessage> {
        self.inner.tx.subscribe()
    }

    pub fn publish(&self, msg: ServerMessage) {
        let _ = self.inner.tx.send(msg);
    }

    pub fn publish_domain(&self, event: DomainEvent) {
        self.publish(ServerMessage::DomainEvent { event });
    }

    pub async fn upsert_presence(&self, peer: PeerPresence) {
        let block_id = peer.block_id;
        let (is_new, previous_block) = {
            let mut guard = self.inner.sessions.write().await;
            let previous_block = guard.get(&peer.session_id).map(|p| p.block_id);
            let is_new = previous_block.is_none();
            guard.insert(peer.session_id, peer.clone());
            (is_new, previous_block)
        };

        // Panel switch on the same socket: leave old board roster, join new.
        // Without this, peers (and ghost "extra person") linger across blocks.
        if let Some(old_block) = previous_block {
            if old_block != block_id {
                self.publish(ServerMessage::PeerLeft {
                    block_id: old_block,
                    user_id: peer.user_id,
                    session_id: peer.session_id,
                });
                self.publish_presence_snapshot(old_block).await;
                self.publish(ServerMessage::PeerJoined {
                    block_id,
                    peer: peer.clone(),
                });
                self.publish_presence_snapshot(block_id).await;
                return;
            }
        }

        if is_new {
            self.publish(ServerMessage::PeerJoined {
                block_id,
                peer: peer.clone(),
            });
            // Full roster only on join/leave — not on every cursor tick
            // (cursor flood was a major multi-user jank source).
            self.publish_presence_snapshot(block_id).await;
        } else {
            self.publish(ServerMessage::PeerMoved { block_id, peer });
        }
    }

    pub async fn remove_session(&self, session_id: Uuid) {
        let removed = {
            let mut guard = self.inner.sessions.write().await;
            guard.remove(&session_id)
        };
        if let Some(peer) = removed {
            self.publish(ServerMessage::PeerLeft {
                block_id: peer.block_id,
                user_id: peer.user_id,
                session_id,
            });
            self.publish_presence_snapshot(peer.block_id).await;
        }
    }

    pub async fn presence_for_block(&self, block_id: Uuid) -> Vec<PeerPresence> {
        self.prune_stale().await;
        let guard = self.inner.sessions.read().await;
        guard
            .values()
            .filter(|p| p.block_id == block_id)
            .cloned()
            .collect()
    }

    /// Remove sessions whose last_seen is older than STALE_PRESENCE_SECS
    /// (dead reconnects that never closed cleanly).
    async fn prune_stale(&self) {
        let cutoff = Utc::now() - chrono::Duration::seconds(STALE_PRESENCE_SECS);
        let stale: Vec<(Uuid, PeerPresence)> = {
            let guard = self.inner.sessions.read().await;
            guard
                .iter()
                .filter(|(_, p)| p.last_seen < cutoff)
                .map(|(id, p)| (*id, p.clone()))
                .collect()
        };
        if stale.is_empty() {
            return;
        }
        let mut touched_blocks = std::collections::HashSet::new();
        {
            let mut guard = self.inner.sessions.write().await;
            for (id, peer) in &stale {
                if guard.remove(id).is_some() {
                    touched_blocks.insert(peer.block_id);
                    self.publish(ServerMessage::PeerLeft {
                        block_id: peer.block_id,
                        user_id: peer.user_id,
                        session_id: *id,
                    });
                }
            }
        }
        for block_id in touched_blocks {
            // Re-enter without recursive prune: build snapshot from remaining
            let peers = {
                let guard = self.inner.sessions.read().await;
                guard
                    .values()
                    .filter(|p| p.block_id == block_id)
                    .cloned()
                    .collect::<Vec<_>>()
            };
            self.publish(ServerMessage::PresenceSnapshot { block_id, peers });
        }
    }

    pub async fn publish_presence_snapshot(&self, block_id: Uuid) {
        let peers = self.presence_for_block(block_id).await;
        self.publish(ServerMessage::PresenceSnapshot { block_id, peers });
    }

    pub fn colour_for_user(user_id: Uuid) -> String {
        let bytes = user_id.as_bytes();
        let idx = (bytes[0] as usize).wrapping_add(bytes[15] as usize) % PRESENCE_COLOURS.len();
        PRESENCE_COLOURS[idx].to_string()
    }

    pub fn now_peer(
        session_id: Uuid,
        user_id: Uuid,
        display_name: String,
        colour: Option<String>,
        block_id: Uuid,
        cursor_x: Option<f64>,
        cursor_y: Option<f64>,
        activity: Option<String>,
    ) -> PeerPresence {
        PeerPresence {
            session_id,
            user_id,
            display_name,
            colour: colour.unwrap_or_else(|| Self::colour_for_user(user_id)),
            block_id,
            cursor_x,
            cursor_y,
            activity,
            last_seen: Utc::now(),
        }
    }
}
