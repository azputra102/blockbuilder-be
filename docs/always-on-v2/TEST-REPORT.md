# Always-On v2 — test report

**Generated:** 2026-07-20 (Australia/Mac mini demo machine)  
**Branch:** `release/always-on-v2-handoff`  
**Purpose:** Evidence pack for software-team review before Azure staging launch.

---

## Environment

| Item | Value |
|------|--------|
| Host | Loz’s Mac mini |
| Postgres | Docker `bb-postgres` → `127.0.0.1:5433` user `postgres` / db `blockbuilder` |
| Rust | cargo test / sqlx offline cache refreshed |
| Node | type-check + zero-dep unit script |

Required env for API tests:

```bash
export APP_ENVIRONMENT=local
export APP_DATABASE__HOST=127.0.0.1
export APP_DATABASE__PORT=5433
export APP_DATABASE__USERNAME=postgres
export APP_DATABASE__PASSWORD=password
export APP_DATABASE__DATABASE_NAME=blockbuilder
export APP_DATABASE__REQUIRE_SSL=false
export DATABASE_URL=postgres://postgres:password@127.0.0.1:5433/blockbuilder
```

---

## Backend results

### Unit / domain (`cargo test --lib`)

```
running 13 tests
… wear + task_template_name …
test result: ok. 13 passed; 0 failed
```

| Suite | Passed | Failed |
|-------|--------|--------|
| `cargo test --lib` | **13** | **0** |

### Integration (`cargo test --test api`)

```
running 4 tests
test always_on_smoke::collab_ws_route_is_registered ... ok
test always_on_smoke::health_check_works_for_handoff ... ok
test health_check::health_check_works ... ok
test always_on_smoke::wear_settings_route_requires_auth_or_exists ... ok
test result: ok. 4 passed; 0 failed
```

| Suite | Passed | Failed | Notes |
|-------|--------|--------|--------|
| API integration | **4** | **0** | Includes collab route registration smoke |
| Older blocks/crews/chainage tests | — | — | Still commented out upstream; not re-enabled in this handoff |

### Build / sqlx

- `cargo sqlx prepare -- --tests` run; **`.sqlx/` committed** for offline Docker builds (`SQLX_OFFLINE=true`).
- Migrations applied successfully on local docker Postgres (new v2 files).

---

## Frontend results

### TypeScript

```
npm run type-check   # tsc --noEmit
→ exit 0 (clean after handoff type fixes)
```

| Check | Result |
|-------|--------|
| `tsc --noEmit` | **PASS** |

### Unit (handoff script)

Private GitHub npm package auth blocked installing jest/ts-jest on the demo machine.  
Handoff uses a zero-dependency runner:

```bash
node scripts/handoff-unit-tests.mjs
```

```
Always-on v2 handoff unit tests
  ✓ normalise short hex
  ✓ next available crew colour skips used
  ✓ metres by crew sums lengths
  ✓ standard mode paints orange (crew still attributed in rollup)
  ✓ by-crew paints crew colour; confirmed opacity matches tasks
  ✓ collab ws URL derives wss from Azure API https
  ✓ source files for collab + handoff docs exist
7 passed, 0 failed
```

| Suite | Passed | Failed |
|-------|--------|--------|
| `handoff-unit-tests.mjs` | **7** | **0** |

Also present: `src/lib/wearModel.test.ts`, `src/lib/crewColors.test.ts` (for CI with full npm auth).

---

## Azure probes (read-only, pre-deploy)

| URL | Result |
|-----|--------|
| FE `/dashboard` | HTTP 200 (current production image, Mar 2026) |
| API `/api/health_check` on `blockbuilder-api.…` | HTTP **200** |
| This branch | **Not yet deployed** to Azure |

---

## Gaps / team re-run

1. Re-run the same commands in CI with org npm token.  
2. Staging E2E (2-browser collab) after deploy — manual checklist in [HANDOFF-AZURE-RELAUNCH.md](./HANDOFF-AZURE-RELAUNCH.md) §7.  
3. Optional: re-enable commented historical API tests in a follow-up PR.  
4. Playwright against Azure staging — not in this pack.

---

## Sign-off

| Role | Status |
|------|--------|
| Demo validation (local) | Tests above green on 2026-07-20 |
| Software team merge | Pending review of `release/always-on-v2-handoff` |
| Azure staging smoke | Pending after deploy |
| Customer release | Pending joint sign-off |
