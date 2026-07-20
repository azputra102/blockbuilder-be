# BlockBuilder — live multi-user board

## Why

The original product was a **kiosk** on a single TV that often powered off.  
That blocks the commercial story: planners, supers, and engineers each need the **same live board** on their desktops.

## Model (Miro-like, not CRDT canvas)

| Layer | Role |
|--------|------|
| **Postgres** | Source of truth (blocks, chainages, tasks, crews, wear…) |
| **REST** | Mutations (create chainage, complete task, …) |
| **WebSocket hub** | Presence + domain change fan-out |
| **React Query** | Peers invalidate/refetch on `domain_event` |

This is **collaborative domain sync**, not freehand whiteboard OT. It matches how BB is used (structured mining objects), and ships without a full CRDT rewrite.

## Protocol

- **WS** `GET /api/collab/ws?token=<jwt>&block_id=<uuid>`
- Client → server: `join`, `leave`, `presence` (cursor + activity), `note`, `ping`
- Server → client: `hello`, `presence_snapshot`, `peer_joined` / `peer_moved` / `peer_left`, `domain_event`, `note`, `pong`

Domain events are emitted after successful REST mutations (chainages, tasks; extend to wear/crews/blocks as needed).

## UI

- **Live** pill + collaborator avatars in the block header (`PresenceBar`)
- **Peer cursors** overlaid on the board (`LiveCursors`)
- Auto **join/leave** when opening a block page

## Local run

1. Backend with collab hub (same `cargo run` / `APP_APPLICATION__PORT=8001`)
2. Two browsers (or normal + private window), same login or two users
3. Open the **same block** in both → both show Live + peer avatars
4. Add chainage / task in one → the other refreshes within ~1s

Register a second user:

```bash
curl -s -X POST http://127.0.0.1:8001/api/auth/register \
  -H 'Content-Type: application/json' \
  -d '{"user":{"username":"lw_super","email":"super@local.test","password":"buildblocks"}}'
```

## Sell the dream

- Always-on server (laptop/desktop/cloud), not “the TV is off”
- Shared live chainage & task board across the crew
- Presence: “who is on the board right now”
- Path to notes / shift comments without leaving the board

## Next upgrades (optional)

- Emit domain events from **all** remaining REST mutators (monorail, wear, pillars)
- Conflict UX (toast “Alice completed TX move”)
- Sticky notes pinned in metre space
- NEXIS crew identity for display names
- Horizontal scale-out: Redis pub/sub between API replicas

## Non-goals (this slice)

- Freehand drawing CRDT
- Offline multi-master merge (kiosk offline remains single-node)
- Video/audio
