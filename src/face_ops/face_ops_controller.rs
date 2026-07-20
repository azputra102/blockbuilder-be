//! Face operations: creep (centreline offset) + MG/TG gas.
//!
//! **Creep** — lateral walk of the longwall face relative to design centreline.
//! Measured in mm toward maingate (−) or tailgate (+). Recorded on each chainage
//! advance so the board can plot a centreline trace and apply TARP colours.
//!
//! **Gas** — live CH₄ / CO / O₂ at MG and TG ends of the face.
//! Provider abstraction:
//! - `mock`  — demo sine/noise (always on for SME calls)
//! - `pi`    — OSIsoft PI tag paths from `tag_map` (stub until historian client wired)
//! - `citect`— Schneider Citect/Aveva tag paths (stub until OPC/Citect connector wired)

use crate::collab::{self, CollabHubHandle};
use crate::face_ops::domain::{
    CreateCreepMeasurementRequest, CreepMeasurement, CreepMeasurementView, CreepSettings,
    GasReading, GasSettings, GasSnapshot, UpdateCreepSettingsRequest, UpdateGasSettingsRequest,
};
use crate::users::extractor::AuthUser;
use actix_web::web::Json;
use actix_web::{HttpResponse, Responder, delete, get, patch, post, web};
use chrono::Utc;
use serde_json::json;
use sqlx::PgPool;
use std::f64::consts::PI;
use uuid::Uuid;

// ─── Creep settings ──────────────────────────────────────────────────────────

async fn ensure_creep_settings(
    pool: &PgPool,
    block_id: Uuid,
) -> Result<CreepSettings, sqlx::Error> {
    sqlx::query(
        r#"insert into block_creep_settings (block_id)
           values ($1)
           on conflict (block_id) do nothing"#,
    )
    .bind(block_id)
    .execute(pool)
    .await?;
    sqlx::query_as::<_, CreepSettings>(
        r#"select block_id, green_mm, yellow_mm, display_half_span_mm, notes, created_at, updated_at
           from block_creep_settings where block_id = $1"#,
    )
    .bind(block_id)
    .fetch_one(pool)
    .await
}

async fn ensure_gas_settings(pool: &PgPool, block_id: Uuid) -> Result<GasSettings, sqlx::Error> {
    sqlx::query(
        r#"insert into block_gas_settings (block_id)
           values ($1)
           on conflict (block_id) do nothing"#,
    )
    .bind(block_id)
    .execute(pool)
    .await?;
    sqlx::query_as::<_, GasSettings>(
        r#"select block_id, source, tag_map, mock_seed, updated_at
           from block_gas_settings where block_id = $1"#,
    )
    .bind(block_id)
    .fetch_one(pool)
    .await
}

#[get("/blocks/{block_id}/creep-settings")]
pub async fn get_creep_settings(
    block_id: web::Path<Uuid>,
    auth_user: AuthUser,
    db_pool: web::Data<PgPool>,
) -> impl Responder {
    let _ = auth_user;
    match ensure_creep_settings(db_pool.get_ref(), *block_id).await {
        Ok(s) => HttpResponse::Ok().json(s),
        Err(e) => {
            log::error!("creep settings: {e:?}");
            HttpResponse::InternalServerError().finish()
        }
    }
}

#[patch("/blocks/{block_id}/creep-settings")]
pub async fn update_creep_settings(
    block_id: web::Path<Uuid>,
    Json(body): Json<UpdateCreepSettingsRequest>,
    auth_user: AuthUser,
    db_pool: web::Data<PgPool>,
) -> impl Responder {
    let _ = auth_user;
    let current = match ensure_creep_settings(db_pool.get_ref(), *block_id).await {
        Ok(s) => s,
        Err(e) => {
            log::error!("{e:?}");
            return HttpResponse::InternalServerError().finish();
        }
    };
    let green = body.green_mm.unwrap_or(current.green_mm);
    let yellow = body.yellow_mm.unwrap_or(current.yellow_mm);
    let span = body
        .display_half_span_mm
        .unwrap_or(current.display_half_span_mm);
    let notes = body.notes.unwrap_or(current.notes);
    if green <= 0.0 || yellow <= green || span <= yellow {
        return HttpResponse::BadRequest().json(json!({
            "error": "Require 0 < green_mm < yellow_mm < display_half_span_mm"
        }));
    }
    match sqlx::query_as::<_, CreepSettings>(
        r#"update block_creep_settings set
             green_mm = $1, yellow_mm = $2, display_half_span_mm = $3,
             notes = $4, updated_at = $5
           where block_id = $6
           returning block_id, green_mm, yellow_mm, display_half_span_mm, notes, created_at, updated_at"#,
    )
    .bind(green)
    .bind(yellow)
    .bind(span)
    .bind(&notes)
    .bind(Utc::now())
    .bind(*block_id)
    .fetch_one(db_pool.get_ref())
    .await
    {
        Ok(s) => HttpResponse::Ok().json(s),
        Err(e) => {
            log::error!("update creep settings: {e:?}");
            HttpResponse::InternalServerError().finish()
        }
    }
}

#[get("/blocks/{block_id}/creep-measurements")]
pub async fn list_creep(
    block_id: web::Path<Uuid>,
    auth_user: AuthUser,
    db_pool: web::Data<PgPool>,
) -> impl Responder {
    let _ = auth_user;
    let settings = match ensure_creep_settings(db_pool.get_ref(), *block_id).await {
        Ok(s) => s,
        Err(e) => {
            log::error!("{e:?}");
            return HttpResponse::InternalServerError().finish();
        }
    };
    match sqlx::query_as::<_, CreepMeasurement>(
        r#"select id, block_id, face_chainage_m, offset_mm, crew_id, note, created_by, created_at
           from creep_measurements
           where block_id = $1
           order by face_chainage_m desc, created_at asc"#,
    )
    .bind(*block_id)
    .fetch_all(db_pool.get_ref())
    .await
    {
        Ok(rows) => {
            let views: Vec<_> = rows
                .into_iter()
                .map(|m| {
                    CreepMeasurementView::from_row(m, settings.green_mm, settings.yellow_mm)
                })
                .collect();
            HttpResponse::Ok().json(json!({
                "settings": settings,
                "measurements": views,
            }))
        }
        Err(e) => {
            log::error!("list creep: {e:?}");
            HttpResponse::InternalServerError().finish()
        }
    }
}

#[post("/blocks/{block_id}/creep-measurements")]
pub async fn create_creep(
    block_id: web::Path<Uuid>,
    Json(body): Json<CreateCreepMeasurementRequest>,
    auth_user: AuthUser,
    db_pool: web::Data<PgPool>,
    hub: web::Data<CollabHubHandle>,
) -> impl Responder {
    if !body.face_chainage_m.is_finite() || !body.offset_mm.is_finite() {
        return HttpResponse::BadRequest().json(json!({"error": "invalid numbers"}));
    }
    // Sanity: ±2 m offset is already extreme for a face; allow up to 5 m for data entry
    if body.offset_mm.abs() > 5000.0 {
        return HttpResponse::BadRequest()
            .json(json!({"error": "offset_mm out of range (±5000 mm)"}));
    }
    let settings = match ensure_creep_settings(db_pool.get_ref(), *block_id).await {
        Ok(s) => s,
        Err(e) => {
            log::error!("{e:?}");
            return HttpResponse::InternalServerError().finish();
        }
    };
    let id = Uuid::new_v4();
    let note = body.note.unwrap_or_default();
    match sqlx::query_as::<_, CreepMeasurement>(
        r#"insert into creep_measurements
           (id, block_id, face_chainage_m, offset_mm, crew_id, note, created_by, created_at)
           values ($1,$2,$3,$4,$5,$6,$7,$8)
           returning id, block_id, face_chainage_m, offset_mm, crew_id, note, created_by, created_at"#,
    )
    .bind(id)
    .bind(*block_id)
    .bind(body.face_chainage_m.round())
    .bind(body.offset_mm.round())
    .bind(body.crew_id)
    .bind(&note)
    .bind(auth_user.user_id)
    .bind(Utc::now())
    .fetch_one(db_pool.get_ref())
    .await
    {
        Ok(m) => {
            let view =
                CreepMeasurementView::from_row(m, settings.green_mm, settings.yellow_mm);
            collab::emit(
                &hub,
                "creep",
                "created",
                Some(*block_id),
                Some(id),
                Some(auth_user.user_id),
                Some(format!(
                    "creep {:.0} mm @ ch {:.0} ({})",
                    body.offset_mm, body.face_chainage_m, view.tarp_band
                )),
            );
            HttpResponse::Ok().json(view)
        }
        Err(e) => {
            log::error!("create creep: {e:?}");
            HttpResponse::InternalServerError().finish()
        }
    }
}

#[delete("/creep-measurements/{id}")]
pub async fn delete_creep(
    id: web::Path<Uuid>,
    auth_user: AuthUser,
    db_pool: web::Data<PgPool>,
    hub: web::Data<CollabHubHandle>,
) -> impl Responder {
    let row = sqlx::query_as::<_, (Uuid,)>(
        r#"delete from creep_measurements where id = $1 returning block_id"#,
    )
    .bind(*id)
    .fetch_optional(db_pool.get_ref())
    .await;
    match row {
        Ok(Some((block_id,))) => {
            collab::emit(
                &hub,
                "creep",
                "deleted",
                Some(block_id),
                Some(*id),
                Some(auth_user.user_id),
                None,
            );
            HttpResponse::NoContent().finish()
        }
        Ok(None) => HttpResponse::NotFound().finish(),
        Err(e) => {
            log::error!("{e:?}");
            HttpResponse::InternalServerError().finish()
        }
    }
}

// ─── Gas ─────────────────────────────────────────────────────────────────────

/// Synthesise realistic demo gas at MG/TG. Deterministic from seed + time.
fn mock_gas_pair(block_id: Uuid, seed: i32) -> (GasReading, GasReading) {
    let t = Utc::now().timestamp() as f64;
    let s = seed as f64 + (block_id.as_u128() % 997) as f64;
    // Slow drift + small noise — CH4 typically higher on TG return side in many panels
    let phase = t / 45.0 + s;
    let mg_ch4 = (0.18 + 0.06 * (phase).sin() + 0.02 * (phase * 2.3).cos()).clamp(0.05, 0.6);
    let tg_ch4 = (0.35 + 0.12 * (phase + 0.7).sin() + 0.03 * (phase * 1.7).cos()).clamp(0.1, 1.2);
    let mg_co = (3.0 + 1.5 * (phase * 0.4).sin()).clamp(0.5, 12.0);
    let tg_co = (5.0 + 2.5 * (phase * 0.55 + 1.0).sin()).clamp(1.0, 20.0);
    let mg_o2 = (20.7 - 0.15 * (phase * 0.2).sin()).clamp(20.0, 20.9);
    let tg_o2 = (20.4 - 0.25 * (phase * 0.25).cos()).clamp(19.5, 20.9);
    let now = Utc::now();
    let mg = GasReading {
        block_id,
        location: "mg".into(),
        ch4_pct: Some((mg_ch4 * 100.0).round() / 100.0),
        co_ppm: Some(mg_co.round()),
        o2_pct: Some((mg_o2 * 10.0).round() / 10.0),
        status: "ok".into(),
        source: "mock".into(),
        quality: "good".into(),
        observed_at: now,
    };
    let tg = GasReading {
        block_id,
        location: "tg".into(),
        ch4_pct: Some((tg_ch4 * 100.0).round() / 100.0),
        co_ppm: Some(tg_co.round()),
        o2_pct: Some((tg_o2 * 10.0).round() / 10.0),
        status: "ok".into(),
        source: "mock".into(),
        quality: "good".into(),
        observed_at: now,
    };
    let _ = PI; // keep import useful if we expand
    (mg, tg)
}

async fn upsert_reading(pool: &PgPool, r: &GasReading) -> Result<(), sqlx::Error> {
    sqlx::query(
        r#"insert into gas_readings_latest
           (block_id, location, ch4_pct, co_ppm, o2_pct, status, source, quality, observed_at)
           values ($1,$2,$3,$4,$5,$6,$7,$8,$9)
           on conflict (block_id, location) do update set
             ch4_pct = excluded.ch4_pct,
             co_ppm = excluded.co_ppm,
             o2_pct = excluded.o2_pct,
             status = excluded.status,
             source = excluded.source,
             quality = excluded.quality,
             observed_at = excluded.observed_at"#,
    )
    .bind(r.block_id)
    .bind(&r.location)
    .bind(r.ch4_pct)
    .bind(r.co_ppm)
    .bind(r.o2_pct)
    .bind(&r.status)
    .bind(&r.source)
    .bind(&r.quality)
    .bind(r.observed_at)
    .execute(pool)
    .await?;
    Ok(())
}

async fn refresh_gas_snapshot(
    pool: &PgPool,
    block_id: Uuid,
) -> Result<GasSnapshot, sqlx::Error> {
    let settings = ensure_gas_settings(pool, block_id).await?;
    let source = settings.source.to_lowercase();
    let (mg, tg, note) = match source.as_str() {
        "pi" | "osisoft" | "osisoft-pi" => {
            // Tag paths configured but no historian client in this demo build.
            // Fall back to last cache if present, else mock with fault flag.
            let cached = load_cached(pool, block_id).await?;
            if let Some((mut mg, mut tg)) = cached {
                mg.status = "stale".into();
                mg.source = "pi".into();
                tg.status = "stale".into();
                tg.source = "pi".into();
                (
                    mg,
                    tg,
                    "PI tags configured — historian client not connected; showing last cache / configure mock for demo"
                        .into(),
                )
            } else {
                let (mut mg, mut tg) = mock_gas_pair(block_id, settings.mock_seed);
                mg.source = "pi".into();
                mg.status = "fault".into();
                mg.quality = "substituted_mock".into();
                tg.source = "pi".into();
                tg.status = "fault".into();
                tg.quality = "substituted_mock".into();
                let _ = upsert_reading(pool, &mg).await;
                let _ = upsert_reading(pool, &tg).await;
                (
                    mg,
                    tg,
                    "PI source selected but no connection — using substituted mock. Set tag_map and deploy PI AF/SDK connector."
                        .into(),
                )
            }
        }
        "citect" | "aveva" | "scada" => {
            let cached = load_cached(pool, block_id).await?;
            if let Some((mut mg, mut tg)) = cached {
                mg.status = "stale".into();
                mg.source = "citect".into();
                tg.status = "stale".into();
                tg.source = "citect".into();
                (
                    mg,
                    tg,
                    "Citect tags configured — OPC/Citect connector not connected; showing last cache"
                        .into(),
                )
            } else {
                let (mut mg, mut tg) = mock_gas_pair(block_id, settings.mock_seed);
                mg.source = "citect".into();
                mg.status = "fault".into();
                mg.quality = "substituted_mock".into();
                tg.source = "citect".into();
                tg.status = "fault".into();
                tg.quality = "substituted_mock".into();
                let _ = upsert_reading(pool, &mg).await;
                let _ = upsert_reading(pool, &tg).await;
                (
                    mg,
                    tg,
                    "Citect source selected but no connection — using substituted mock. Wire OPC UA / CtAPI and tag_map."
                        .into(),
                )
            }
        }
        _ => {
            // mock (default)
            let (mg, tg) = mock_gas_pair(block_id, settings.mock_seed);
            let _ = upsert_reading(pool, &mg).await;
            let _ = upsert_reading(pool, &tg).await;
            (
                mg,
                tg,
                "Mock gas stream (demo). Switch block_gas_settings.source to pi|citect and set tag_map for plant."
                    .into(),
            )
        }
    };
    Ok(GasSnapshot {
        block_id,
        source: settings.source,
        mg,
        tg,
        provider_note: note,
    })
}

async fn load_cached(
    pool: &PgPool,
    block_id: Uuid,
) -> Result<Option<(GasReading, GasReading)>, sqlx::Error> {
    let rows = sqlx::query_as::<_, GasReading>(
        r#"select block_id, location, ch4_pct, co_ppm, o2_pct, status, source, quality, observed_at
           from gas_readings_latest where block_id = $1"#,
    )
    .bind(block_id)
    .fetch_all(pool)
    .await?;
    let mg = rows.iter().find(|r| r.location == "mg").cloned();
    let tg = rows.iter().find(|r| r.location == "tg").cloned();
    Ok(match (mg, tg) {
        (Some(a), Some(b)) => Some((a, b)),
        _ => None,
    })
}

#[get("/blocks/{block_id}/gas")]
pub async fn get_gas(
    block_id: web::Path<Uuid>,
    auth_user: AuthUser,
    db_pool: web::Data<PgPool>,
) -> impl Responder {
    let _ = auth_user;
    match refresh_gas_snapshot(db_pool.get_ref(), *block_id).await {
        Ok(s) => HttpResponse::Ok().json(s),
        Err(e) => {
            log::error!("gas: {e:?}");
            HttpResponse::InternalServerError().finish()
        }
    }
}

#[get("/blocks/{block_id}/gas-settings")]
pub async fn get_gas_settings(
    block_id: web::Path<Uuid>,
    auth_user: AuthUser,
    db_pool: web::Data<PgPool>,
) -> impl Responder {
    let _ = auth_user;
    match ensure_gas_settings(db_pool.get_ref(), *block_id).await {
        Ok(s) => HttpResponse::Ok().json(s),
        Err(e) => {
            log::error!("{e:?}");
            HttpResponse::InternalServerError().finish()
        }
    }
}

#[patch("/blocks/{block_id}/gas-settings")]
pub async fn update_gas_settings(
    block_id: web::Path<Uuid>,
    Json(body): Json<UpdateGasSettingsRequest>,
    auth_user: AuthUser,
    db_pool: web::Data<PgPool>,
) -> impl Responder {
    let _ = auth_user;
    let current = match ensure_gas_settings(db_pool.get_ref(), *block_id).await {
        Ok(s) => s,
        Err(e) => {
            log::error!("{e:?}");
            return HttpResponse::InternalServerError().finish();
        }
    };
    let source = body
        .source
        .unwrap_or(current.source)
        .to_lowercase();
    if !matches!(
        source.as_str(),
        "mock" | "pi" | "citect" | "osisoft" | "aveva" | "scada"
    ) {
        return HttpResponse::BadRequest()
            .json(json!({"error": "source must be mock|pi|citect"}));
    }
    let tag_map = body.tag_map.unwrap_or(current.tag_map);
    let seed = body.mock_seed.unwrap_or(current.mock_seed);
    match sqlx::query_as::<_, GasSettings>(
        r#"update block_gas_settings set
             source = $1, tag_map = $2, mock_seed = $3, updated_at = $4
           where block_id = $5
           returning block_id, source, tag_map, mock_seed, updated_at"#,
    )
    .bind(&source)
    .bind(tag_map)
    .bind(seed)
    .bind(Utc::now())
    .bind(*block_id)
    .fetch_one(db_pool.get_ref())
    .await
    {
        Ok(s) => HttpResponse::Ok().json(s),
        Err(e) => {
            log::error!("{e:?}");
            HttpResponse::InternalServerError().finish()
        }
    }
}

