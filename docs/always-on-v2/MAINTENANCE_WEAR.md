# Maintenance / wear — BlockBuilder

**Status:** implemented (local App Demos copy)  
**Date:** 2026-07-17  
**Track:** Panel Planner–style wear, longwall catalogue from OCN sources  

---

## Intent

Add a **Maintenance** surface on the longwall block view that tracks wear consumables by **tonnes** (metres × site t/m), with green / yellow / orange life bands and ok / plan / due / overdue change-out prompts — same product language as Panel Planner’s `MaintenanceWearStrip`, without using Code C/D (FLP electrical).

---

## Source of truth for wear items

Found on **Samsung_T5** (mounted as `/Volumes/Samsung_T5`):

| Path | Role |
|------|------|
| `Work/Manual Library/2022 INFO/Life Cycle Plans/Longwall/MG strategy 21_6_07 final.xls` | MG sprocket, deck plate / sigma, flight bars |
| `…/TG  strategy 20_6_07 final (2).xls` | TG sprocket, deck |
| `…/BSL  strategy 21_6_07 FINAL.xls` | BSL sprocket, chain & flights (100 kt / 500 kt cycles), deck plate |
| `…/Shearer strategy OCN.xls` (also Oaky No1 shearer) | **Trapping shoes** (150,000T), skid shoes, drums/picks |
| `Work/Manual Library/Maintenance Tool/OCN - Maintenance Planning - Data Org - Automation Edits V1 Jan 2022.xlsm` | Site maintenance planning (PM schedule context, not the consumable life table) |
| MOS Business **BlockBuilder Scope Feb25** | Explicit examples: MG/BSL/TG sprockets, shearer drums, trapping shoes |

Default catalogue lives in:

- Backend: `src/wear/domain/wear_calc.rs` → `default_longwall_catalogue()`
- Seeded via `POST /api/blocks/{id}/wear-items/seed-defaults`

Life tonnes are **planning defaults** taken from inspection/change-out bands in those strategies (not a single modern OEM sheet). Sites can edit life t per row or import CSV.

---

## Data model

### `block_wear_settings`

| Column | Meaning |
|--------|---------|
| `block_id` | PK / FK → blocks |
| `tonnes_per_metre` | Site density (default **12** t/m) |

### `wear_items`

| Column | Meaning |
|--------|---------|
| `id` | UUID |
| `block_id` | FK → blocks (cascade) |
| `name` | Unique per block |
| `category` | e.g. Shearer, BSL, MG Drive |
| `tonnes_per_item` | OEM / admin life tonnes |
| `zero_offset_tonnes` | Tonnes at last change-out (zero counter) |
| `oem_ref` | Traceability note |
| `sort_order` | Display order |

**Used tonnes** = `max(0, current_chainage_m × t/m − zero_offset_tonnes)`.

---

## API

| Method | Path | Notes |
|--------|------|--------|
| GET | `/api/blocks/{block_id}/wear-settings` | Creates default row if missing |
| PATCH | `/api/blocks/{block_id}/wear-settings` | Body: `{ tonnes_per_metre }` |
| GET | `/api/blocks/{block_id}/wear-items` | Ordered list |
| POST | `/api/blocks/{block_id}/wear-items` | Create one |
| POST | `/api/blocks/{block_id}/wear-items/seed-defaults` | No-op if items exist; else OCN catalogue |
| GET | `/api/wear-items/{id}` | |
| PATCH | `/api/wear-items/{id}` | Partial update |
| POST | `/api/wear-items/{id}/zero` | Body: `{ total_tonnes }` → sets zero offset |
| DELETE | `/api/wear-items/{id}` | |

All routes require `AuthUser` (Bearer JWT), consistent with crews/tasks.

FE calls use **axios** (`wearService.ts`) so we do not need to regenerate `@functionallogix/blockbuilder-sdk` for local feature work.

---

## UI

- Block header → **Maintenance** button (`Header.detailExtraControls`)
- Bottom panel `MaintenanceWearPanel`: cards, life t edit, zero after change-out, seed, CSV import
- Driven by `block.chainage` (metres) from existing block fetch

---

## Tests (scope)

| Layer | What | Where |
|-------|------|--------|
| BE unit | Band/urgency thresholds, snapshot, default catalogue names | `src/wear/domain/wear_calc.rs` `#[cfg(test)]` |
| FE unit | Same model + CSV parse (trapping/deck/flights) | `src/lib/wearModel.test.ts` |
| BE API | Existing integration suite mostly commented; new routes follow crews pattern — exercise via local run / future uncommented api tests | `wear_controller.rs` |

Run:

```bash
# backend pure calc
cd backend && cargo test wear::domain::wear_calc

# frontend model
cd frontend && npm test -- --testPathPattern=wearModel
```

---

## Chainage → tonnes (critical)

Wear **metres mined** is the **sum of longwall chainage segment `length` values** on the block canvas (not `blocks.current_chainage_metres`, which the UI does not keep in sync).

`total_tonnes = metres_mined × tonnes_per_metre` (default 12 t/m, editable per block).

## OEM measures tab

Per wear item:

| Field | Meaning |
|--------|---------|
| `measure_as_new` | Dimensional start-of-life (e.g. 45 mm) |
| `measure_limit` | Scrap / change-out dimension (e.g. 15 mm) |
| `measure_unit` | mm, % stretch, etc. |

API:

| Method | Path |
|--------|------|
| GET | `/api/wear-items/{id}/measurements` |
| POST | `/api/wear-items/{id}/measurements` body: value, metres_at_measure, tonnes_at_measure, note? |
| DELETE | `/api/wear-measurements/{id}` |

Projection: linear fit of measurement vs tonnes → scrap tonnes; **abrasion index** = measure life% / tonnes life% (>1 = faster than catalogue → more abrasive conditions).

## Out of scope (later)

- Live OEM engineering sheet sync from SAP
- Code C/D electrical compliance tracking
- Multi-user realtime wear collaboration
- Regenerated OpenAPI / published SDK (local axios path only)
- Full calendar change-out date (needs production calendar / shift model)

---

## Follow-ups

1. Bring BB up locally (Postgres + cargo + npm) and smoke seed → zero → advance chainage  
2. Optional: OpenAPI path + SDK regenerate when shipping upstream  
3. Sequence Control / weekly plan tracks (separate from wear)
