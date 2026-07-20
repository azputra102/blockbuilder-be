# Face creep centreline + MG/TG gas

**Status:** Implemented (App Demos) — demo mock gas; PI/Citect tag config ready  
**Date:** 2026-07-20  

## Domain

### Creep
Longwall **creep** is lateral walk of the face relative to the design centreline (string line / survey). Misalignment is usually corrected with straightening or fly cuts at the supervisor’s discretion (see underground coal guidance on face alignment and creep).

**Board convention (BlockBuilder)**  
- Lateral: `lat 0` = **maingate (MG, top)** · `lat 1` = **tailgate (TG, bottom)**  
- Creep **offset_mm**:
  - `0` — on design centre  
  - **negative** — toward **MG** (up the board)  
  - **positive** — toward **TG** (down the board)  

Recorded **after each chainage advance** (crew allocated first, then creep dialog). Skip is allowed for demo; production can require entry.

### TARP (configurable per block)
| Band | Default | Meaning |
|------|---------|---------|
| **Green** | \|offset\| ≤ **100 mm** | Normal — monitor |
| **Yellow** | 100 &lt; \|offset\| ≤ **250 mm** | Manage — plan correction |
| **Red** | \|offset\| &gt; **250 mm** | Intervene — risk of end equipment into rib |

Defaults live in `block_creep_settings` (`green_mm`, `yellow_mm`, `display_half_span_mm`).

### Gas (MG / TG)
Small live boxes at the **face** — MG above the longwall panel, TG below — showing **CH₄ %**, **CO ppm**, **O₂ %**.

**Sources** (`block_gas_settings.source`):

| Source | Behaviour |
|--------|-----------|
| `mock` (default) | Deterministic live-ish stream for demos / SME calls |
| `pi` | Tag paths in `tag_map`; historian client **not** wired yet → fault/stale + note |
| `citect` | Same for Schneider/Aveva Citect / OPC |

Example `tag_map`:

```json
{
  "mg_ch4": "\\\\PI\\LW704.MG.CH4",
  "tg_ch4": "\\\\PI\\LW704.TG.CH4",
  "mg_co": "\\\\PI\\LW704.MG.CO",
  "tg_co": "\\\\PI\\LW704.TG.CO",
  "mg_o2": "\\\\PI\\LW704.MG.O2",
  "tg_o2": "\\\\PI\\LW704.TG.O2"
}
```

## API

| Method | Path | Notes |
|--------|------|-------|
| GET/PATCH | `/api/blocks/{id}/creep-settings` | TARP thresholds |
| GET | `/api/blocks/{id}/creep-measurements` | `{ settings, measurements[] }` |
| POST | `/api/blocks/{id}/creep-measurements` | `{ face_chainage_m, offset_mm, crew_id?, note? }` |
| DELETE | `/api/creep-measurements/{id}` | |
| GET | `/api/blocks/{id}/gas` | Live MG+TG snapshot (refreshes mock) |
| GET/PATCH | `/api/blocks/{id}/gas-settings` | source + tag_map |

Collab domain: `creep` → invalidates `["creep", blockId]`.

## UI
- **Centre dashed line** down the longwall panel  
- **Creep polyline** + points (green/yellow/red)  
- **MG gas / TG gas** boxes track the face chainage mark  
- After **Confirm advance** (crew) → **Face creep this cut** dialog  

## Plant integration next steps
1. PI AF SDK or Web API poller writing `gas_readings_latest`  
2. Or OPC UA / Citect CtAPI poller same table  
3. Keep FE on `GET .../gas` (5 s poll) — no browser-side plant credentials  
