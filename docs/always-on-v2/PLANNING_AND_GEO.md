# Planning + geological layer (BlockBuilder)

**Status:** P0–P3 implemented (local App Demos)  
**Date:** 2026-07-19  

## Roles (≈5 site logins)

| Username (demo) | Role | Plan edit | Geo edit |
|-----------------|------|-----------|----------|
| `lw_planner` | `planner` | yes (audited) | no |
| `lw_super` | `superintendent` | yes | yes |
| `lw_dev1` | `geo_editor` | yes | yes |
| *(set in DB)* | `deputy` | yes | yes |
| *(set in DB)* | `engineer` | yes | no |

Password for demo users: `buildblocks`.

Column: `user_accounts.role`. Login returns `role` on the user object.

Geo edit (option B): `geo_editor` · `superintendent` · `deputy` only.

## Geological layer

- Freeform polygons in **chainage × lateral** space (`ch` metres, `lat` 0=MG…1=TG).
- **MPa bands:** low &lt;50 (green) · mid 50–100 (amber) · high ≥100 (**red**).
- Approach banner as face chainage nears polygon.
- Field revise: end-of-shift note can include `140-190` to reshape span; marks `observed`/`revised`.
- Seed next block: `POST /api/blocks/{id}/geo-anomalies/seed-from/{source_id}`.
- Full history per polygon.

UI: **Geo** toggle on block header; toolbar **top-right**.  
Select a polygon → drag **white vertex handles** to reshape; **Save field revise** marks observed/revised for oncoming shift.

## Planning

- Weekly grid: **Mon–Sun × D/S · A/S · N/S**, full **task list** per cell.
- Anyone authenticated can edit; every change → `plan_audit_log` (user + time).
- **Lock week / 24h** → status `locked`; later edits → `changed_after_lock`.
- Tabs: Weekly · 24h · Shift pack · Audit.
- No third-party planner product names in UI/code.

UI: **Planning** button on block header.

## Live collab

Domain events: `geo_anomaly`, `plan` → React Query invalidation on peers.
