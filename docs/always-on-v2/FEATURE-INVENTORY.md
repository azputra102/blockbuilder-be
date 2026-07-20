# Always-On v2 — feature inventory

For software-team review. Maps product capability → code / DB / Azure impact.

| # | Feature | Backend | Frontend | Migration | Azure notes |
|---|---------|---------|----------|-----------|-------------|
| 1 | Live multi-user collab (presence + domain sync) | `src/collab/*`, route `/api/collab/ws` | `CollabProvider`, `PresenceBar`, `LiveCursors` | — | API **1 replica**; WSS to API host |
| 2 | Chainage crew advance (split cut + crew) | longwall chainage create/update + emit | `ChainageCrewConfirmDialog`, drag end | — | Existing chainage tables |
| 3 | Standard vs by-crew display | crew_completed still stored | `ChainageItem`, monorail mode | — | Display only |
| 4 | Task-style completion opacity (30%) | — | chainage + monorail bars | — | Matches task complete look |
| 5 | Creep capture + TARP | `face_ops` | `CreepConfirmDialog`, `FaceOpsOverlay` | `20260719210000_creep_and_gas` | — |
| 6 | Gas MG/TG | `face_ops` gas endpoints | Face ops gas boxes | same | Mock/provider config |
| 7 | MG side top/bottom | blocks `mg_side` | Create block, board order | `20260719220000_block_mg_side` | — |
| 8 | Metres cut by crew (task list) | chainage lengths + crew_completed | `TaskList` | — | Read-only rollup |
| 9 | Wear / maintenance | `src/wear/*` | maintenance panel | wear migrations | — |
| 10 | Planning weeks / shifts | `src/planning/*` | Planning panel | `20260719120000_plan_and_geo` | — |
| 11 | Geo anomalies / documents | `src/geo/*` | Geo overlay | plan_and_geo + geo_documents | — |
| 12 | Crew colour uniqueness relaxed | crews | crew create palette | `20260716211500_…` | — |
| 13 | Monorail monorail labelling + mode paint | existing monorail API | monorail components | — | — |

## Explicit non-goals for this release

- Freehand CRDT whiteboard  
- Multi-replica collab without Redis  
- Customer SSO changes (unless already in env)  
- Replacing kiosk offline single-node mode  
