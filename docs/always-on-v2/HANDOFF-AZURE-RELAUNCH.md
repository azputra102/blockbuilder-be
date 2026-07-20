# BlockBuilder Always-On v2 — Azure relaunch handoff

**Status:** Ready for software-team review (not merged to `main`).  
**Branch:** `release/always-on-v2-handoff`  
**Date:** 2026-07-20  
**Prepared by:** Grok Mini / Loz (demo validation on Mac mini)

> **Do not merge until:** migrations applied on Azure Postgres, FE rebuilt with production `NEXT_PUBLIC_API_URL`, single-replica API confirmed, joint smoke test signed off.

---

## 1. Intent

Ship the **always-on multi-user** BlockBuilder (desktop collab + face ops + wear + planning/geo) into the **existing** Azure Container Apps arena:

| Role | Azure host (example environment) |
|------|----------------------------------|
| Frontend | `https://blockbuilder-frontend.delightfulcoast-ba8edfad.australiaeast.azurecontainerapps.io/dashboard` |
| API | `https://blockbuilder-api.delightfulcoast-ba8edfad.australiaeast.azurecontainerapps.io` (`/api/health_check` → 200) |

No new Azure services required for v1 collab. No Cloudflare tunnels in production.

---

## 2. What is in this branch (summary)

### Backend (`mos-blockbuilder-backend`)

| Area | Detail |
|------|--------|
| **Collab** | In-process WebSocket hub: `GET /api/collab/ws?token=&block_id=` — presence + `domain_event` fan-out |
| **Wear** | Consumables / OEM measurements, settings, readings |
| **Planning** | Weekly / shift plan cells + audit |
| **Geo** | Anomaly polygons + documents |
| **Face ops** | Creep measurements + TARP bands; gas (mock/provider) |
| **Blocks** | `mg_side` (maingate top/bottom) |
| **Chainage** | Crew allocation retained on cuts; collab emit on mutations |
| **Migrations** | See §4 (7 new SQL files) |

### Frontend (`mos-blockbuilder-frontend`)

| Area | Detail |
|------|--------|
| Collab UI | Live pill, presence, peer cursors (`CollabProvider`) |
| Chainage | Crew advance dialog; standard = orange @ 30% opacity (task-style); by-crew = crew colours @ 30% |
| Creep | Post-cut capture dialog (drag advance **and** empty-panel create) |
| Gas / MG-TG | Face ops overlay; create-block MG side |
| Task list | **Metres cut by crew** tracker + task completion by crew |
| Wear / planning / geo | Panels + overlays |
| Monorail | Same standard/by-crew paint rules; monorail labelling |

---

## 3. Minimal team actions to relaunch

1. **Review** this branch (or PR) — do **not** auto-merge to production `main` until smoke pass.  
2. **Apply migrations** to Azure Postgres (in order under `migrations/`, dates `20260716` … `20260722`).  
3. **Build & deploy API** image from this branch (existing Dockerfile / Aspire).  
4. **Build FE** with bake arg:  
   `NEXT_PUBLIC_API_URL=https://blockbuilder-api.<env>.australiaeast.azurecontainerapps.io`  
   (must be the **API** FQDN — collab derives `wss://` from it).  
5. **Deploy FE** container (static export + nginx).  
6. **Scale API to 1 replica** (collab hub is in-memory; multi-replica needs Redis later).  
7. **Joint smoke** (checklist §7) before customer release.

**Not required:** new Container Apps, Redis, SignalR, Entra changes, tunnel infra.

---

## 4. Migrations to apply (order)

```
migrations/20260716211500_relax_crew_colour_unique.sql
migrations/20260717090000_create_wear_items_tables.sql
migrations/20260717093000_wear_oem_measurements.sql
migrations/20260719120000_plan_and_geo.sql
migrations/20260719140000_geo_documents.sql
migrations/20260719210000_creep_and_gas.sql
migrations/20260719220000_block_mg_side.sql
```

Use the project’s normal sqlx / migrate path against Azure Postgres.  
**Rollback:** reverse is manual (no down scripts) — snapshot DB before apply if policy requires.

---

## 5. Collaboration on Azure (production arena)

```
Browser ──REST──► blockbuilder-api ──► Postgres (source of truth)
Browser ──WSS───► /api/collab/ws     ──► in-memory hub (same process)
Peers   ◄─ domain_event ─ invalidate React Query ─► refetch REST
```

| Check | Guidance |
|-------|----------|
| WebSocket | ACA HTTP ingress supports upgrade; keep external ingress on API |
| Replicas | **max 1** until Redis pub/sub between API pods |
| Auth | Same JWT as REST (`token` query on WS) |
| CORS | Production config may use `*`; lock to FE origin later |
| FE | Static export is fine — no Next server needed for collab |

Local tunnel demos proved the product; Azure already has the topology. Deploy this branch into it.

Product detail: [COLLABORATION.md](./COLLABORATION.md)

---

## 6. Environment / build notes

| Var | Where | Notes |
|-----|--------|------|
| `NEXT_PUBLIC_API_URL` | **FE build time** | Public API base URL (https) |
| `APP_DATABASE__*` | API runtime | Existing Postgres wiring |
| `APP_ENVIRONMENT` | API | `Production` |
| `SQLX_OFFLINE` | API Docker build | `true` (as today) |
| `HMAC_KEY` | API | Existing secret — do not change casually |

Do **not** bake Cloudflare trycloudflare URLs into production images.

---

## 7. Smoke checklist (pre-customer)

- [ ] Login on Azure dashboard  
- [ ] Open a block; **Live** appears  
- [ ] Second browser / private window, same block → peer avatar  
- [ ] Advance chainage with crew → peer board updates (~1s)  
- [ ] Creep dialog after cut; save 0 mm centreline  
- [ ] Task list shows **metres cut by crew**  
- [ ] Chainage mode **Standard** → orange washed completion; **By crew** → crew colours  
- [ ] Create block with MG top/bottom  
- [ ] Wear panel loads; planning / geo open without error  
- [ ] Monorail add/save with crew  

---

## 8. Tests & reports

See [TEST-REPORT.md](./TEST-REPORT.md) (generated on handoff machine).

Team should re-run:

```bash
# backend
cargo test --test api   # or project-standard test command

# frontend
npm ci
npm run type-check
npm test
```

---

## 9. Known limits / follow-ups (not blockers)

- Multi-replica collab needs Redis (or similar) — document only  
- OpenAPI / published SDK may lag new routes (FE uses dedicated services for wear/geo/plan/face)  
- Domain events: chainage, tasks, wear, geo, plan, face_ops — monorail/pillars may still be REST-only  
- No navy `#071539` shell branding in this product slice  

---

## 10. Branch protection agreement

| Branch | Purpose |
|--------|---------|
| `main` (existing) | **Untouched** by this handoff — production baseline |
| `release/always-on-v2-handoff` | Review + staging deploy candidate |

Software team owns merge to `main` / release tagging after Azure smoke.

---

## 11. Related docs in this folder

- [COLLABORATION.md](./COLLABORATION.md)  
- [FACE_CREEP_AND_GAS.md](./FACE_CREEP_AND_GAS.md)  
- [MAINTENANCE_WEAR.md](./MAINTENANCE_WEAR.md)  
- [PLANNING_AND_GEO.md](./PLANNING_AND_GEO.md)  
- [TEST-REPORT.md](./TEST-REPORT.md)  
- [FEATURE-INVENTORY.md](./FEATURE-INVENTORY.md)  
