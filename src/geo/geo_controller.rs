use crate::collab::{self, CollabHubHandle};
use crate::geo::domain::{
    CreateGeoAnomalyRequest, GeoAnomaly, GeoAnomalyHistory, GeoAnomalyView, GeoDocumentMeta,
    GeoGeometry, UpdateGeoAnomalyRequest, UploadGeoDocumentRequest, can_edit_geo,
    severity_band_for_mpa,
};
use base64::Engine;
use crate::users::extractor::AuthUser;
use actix_web::web::Json;
use actix_web::{HttpResponse, Responder, delete, get, patch, post, web};
use chrono::Utc;
use serde_json::json;
use sqlx::PgPool;
use uuid::Uuid;

const ANOMALY_COLS: &str = r#"
    id, block_id, mpa_value, severity_band, geometry_json, chainage_min, chainage_max,
    label, location_hint, source, confidence, created_by, updated_by, created_at, updated_at
"#;

async fn actor_meta(pool: &PgPool, user_id: Uuid) -> (String, String) {
    let row = sqlx::query_as::<_, (String, String)>(
        r#"select username, coalesce(role, 'planner') from user_accounts where id = $1"#,
    )
    .bind(user_id)
    .fetch_optional(pool)
    .await
    .ok()
    .flatten();
    match row {
        Some((name, role)) => (name, role),
        None => ("unknown".into(), "planner".into()),
    }
}

fn forbid_geo() -> HttpResponse {
    HttpResponse::Forbidden().json(json!({
        "error": "geo_editor, superintendent, or deputy role required to edit geological layer"
    }))
}

fn geometry_to_json(g: &GeoGeometry) -> Result<serde_json::Value, String> {
    if !g.valid() {
        return Err("geometry needs ≥3 points with lat in 0..1 and finite chainage".into());
    }
    serde_json::to_value(g).map_err(|e| e.to_string())
}

async fn insert_history(
    pool: &PgPool,
    anomaly_id: Uuid,
    block_id: Uuid,
    actor_user_id: Option<Uuid>,
    actor_name: &str,
    action: &str,
    before: Option<serde_json::Value>,
    after: Option<serde_json::Value>,
    note: Option<&str>,
) -> Result<(), sqlx::Error> {
    sqlx::query(
        r#"insert into geo_anomaly_history
           (id, anomaly_id, block_id, actor_user_id, actor_name, action, before_json, after_json, note, created_at)
           values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)"#,
    )
    .bind(Uuid::new_v4())
    .bind(anomaly_id)
    .bind(block_id)
    .bind(actor_user_id)
    .bind(actor_name)
    .bind(action)
    .bind(before)
    .bind(after)
    .bind(note)
    .bind(Utc::now())
    .execute(pool)
    .await?;
    Ok(())
}

#[get("/blocks/{block_id}/geo-anomalies")]
pub async fn list_for_block(
    block_id: web::Path<Uuid>,
    auth_user: AuthUser,
    db_pool: web::Data<PgPool>,
) -> impl Responder {
    let _ = auth_user;
    match sqlx::query_as::<_, GeoAnomaly>(&format!(
        "select {ANOMALY_COLS} from geo_anomalies where block_id = $1 order by chainage_min"
    ))
    .bind(*block_id)
    .fetch_all(db_pool.get_ref())
    .await
    {
        Ok(rows) => {
            let views: Vec<GeoAnomalyView> = rows.into_iter().map(GeoAnomalyView::from).collect();
            HttpResponse::Ok().json(views)
        }
        Err(e) => {
            log::error!("list geo anomalies: {e:?}");
            HttpResponse::InternalServerError().finish()
        }
    }
}

#[get("/geo-anomalies/{id}/history")]
pub async fn history(
    id: web::Path<Uuid>,
    auth_user: AuthUser,
    db_pool: web::Data<PgPool>,
) -> impl Responder {
    let _ = auth_user;
    match sqlx::query_as::<_, GeoAnomalyHistory>(
        r#"select id, anomaly_id, block_id, actor_user_id, actor_name, action,
                  before_json, after_json, note, created_at
           from geo_anomaly_history where anomaly_id = $1 order by created_at desc"#,
    )
    .bind(*id)
    .fetch_all(db_pool.get_ref())
    .await
    {
        Ok(rows) => HttpResponse::Ok().json(rows),
        Err(e) => {
            log::error!("geo history: {e:?}");
            HttpResponse::InternalServerError().finish()
        }
    }
}

#[post("/blocks/{block_id}/geo-anomalies")]
pub async fn create(
    block_id: web::Path<Uuid>,
    Json(body): Json<CreateGeoAnomalyRequest>,
    auth_user: AuthUser,
    db_pool: web::Data<PgPool>,
    hub: web::Data<CollabHubHandle>,
) -> impl Responder {
    let (actor_name, role) = actor_meta(db_pool.get_ref(), auth_user.user_id).await;
    if !can_edit_geo(&role) {
        return forbid_geo();
    }
    if body.mpa_value <= 0.0 {
        return HttpResponse::BadRequest().json(json!({"error": "mpa_value must be > 0"}));
    }
    let geom_json = match geometry_to_json(&body.geometry) {
        Ok(v) => v,
        Err(msg) => return HttpResponse::BadRequest().json(json!({"error": msg})),
    };
    let (ch_min, ch_max) = match body.geometry.chainage_extent() {
        Some(e) => e,
        None => {
            return HttpResponse::BadRequest().json(json!({"error": "invalid geometry extent"}));
        }
    };
    let band = severity_band_for_mpa(body.mpa_value);
    let id = Uuid::new_v4();
    let now = Utc::now();
    let source = if body.source.is_empty() {
        "predicted".into()
    } else {
        body.source.clone()
    };

    let inserted = sqlx::query_as::<_, GeoAnomaly>(&format!(
        r#"insert into geo_anomalies
           (id, block_id, mpa_value, severity_band, geometry_json, chainage_min, chainage_max,
            label, location_hint, source, confidence, created_by, updated_by, created_at, updated_at)
           values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$12,$13,$13)
           returning {ANOMALY_COLS}"#
    ))
    .bind(id)
    .bind(*block_id)
    .bind(body.mpa_value)
    .bind(band)
    .bind(geom_json.clone())
    .bind(ch_min)
    .bind(ch_max)
    .bind(&body.label)
    .bind(&body.location_hint)
    .bind(&source)
    .bind(&body.confidence)
    .bind(auth_user.user_id)
    .bind(now)
    .fetch_one(db_pool.get_ref())
    .await;

    match inserted {
        Ok(row) => {
            let after = serde_json::to_value(&row).ok();
            let _ = insert_history(
                db_pool.get_ref(),
                id,
                *block_id,
                Some(auth_user.user_id),
                &actor_name,
                "created",
                None,
                after,
                body.note.as_deref(),
            )
            .await;
            collab::emit(
                &hub,
                "geo_anomaly",
                "created",
                Some(*block_id),
                Some(id),
                Some(auth_user.user_id),
                Some(format!("{} {} MPa", body.label, body.mpa_value)),
            );
            HttpResponse::Ok().json(GeoAnomalyView::from(row))
        }
        Err(e) => {
            log::error!("create geo: {e:?}");
            HttpResponse::InternalServerError().finish()
        }
    }
}

#[patch("/geo-anomalies/{id}")]
pub async fn update(
    id: web::Path<Uuid>,
    Json(body): Json<UpdateGeoAnomalyRequest>,
    auth_user: AuthUser,
    db_pool: web::Data<PgPool>,
    hub: web::Data<CollabHubHandle>,
) -> impl Responder {
    let (actor_name, role) = actor_meta(db_pool.get_ref(), auth_user.user_id).await;
    if !can_edit_geo(&role) {
        return forbid_geo();
    }

    let existing = match sqlx::query_as::<_, GeoAnomaly>(&format!(
        "select {ANOMALY_COLS} from geo_anomalies where id = $1"
    ))
    .bind(*id)
    .fetch_optional(db_pool.get_ref())
    .await
    {
        Ok(Some(r)) => r,
        Ok(None) => return HttpResponse::NotFound().finish(),
        Err(e) => {
            log::error!("get geo: {e:?}");
            return HttpResponse::InternalServerError().finish();
        }
    };

    let before = serde_json::to_value(&existing).ok();
    let mpa = body.mpa_value.unwrap_or(existing.mpa_value);
    if mpa <= 0.0 {
        return HttpResponse::BadRequest().json(json!({"error": "mpa_value must be > 0"}));
    }
    let band = severity_band_for_mpa(mpa);

    let (geom_json, ch_min, ch_max) = if let Some(ref g) = body.geometry {
        match geometry_to_json(g) {
            Ok(v) => match g.chainage_extent() {
                Some((a, b)) => (v, a, b),
                None => {
                    return HttpResponse::BadRequest()
                        .json(json!({"error": "invalid geometry extent"}));
                }
            },
            Err(msg) => return HttpResponse::BadRequest().json(json!({"error": msg})),
        }
    } else {
        (
            existing.geometry_json.clone(),
            existing.chainage_min,
            existing.chainage_max,
        )
    };

    let label = body.label.clone().unwrap_or(existing.label.clone());
    let location_hint = body
        .location_hint
        .clone()
        .unwrap_or(existing.location_hint.clone());
    let mut source = body.source.clone().unwrap_or(existing.source.clone());
    if body.field_revise {
        source = if source == "predicted" {
            "observed".into()
        } else {
            "revised".into()
        };
    }
    let confidence = body
        .confidence
        .clone()
        .unwrap_or(existing.confidence.clone());
    let now = Utc::now();

    let updated = sqlx::query_as::<_, GeoAnomaly>(&format!(
        r#"update geo_anomalies set
            mpa_value = $1, severity_band = $2, geometry_json = $3,
            chainage_min = $4, chainage_max = $5, label = $6, location_hint = $7,
            source = $8, confidence = $9, updated_by = $10, updated_at = $11
           where id = $12
           returning {ANOMALY_COLS}"#
    ))
    .bind(mpa)
    .bind(band)
    .bind(geom_json)
    .bind(ch_min)
    .bind(ch_max)
    .bind(&label)
    .bind(&location_hint)
    .bind(&source)
    .bind(&confidence)
    .bind(auth_user.user_id)
    .bind(now)
    .bind(*id)
    .fetch_one(db_pool.get_ref())
    .await;

    match updated {
        Ok(row) => {
            let after = serde_json::to_value(&row).ok();
            let action = if body.field_revise {
                "field_revise"
            } else {
                "updated"
            };
            let _ = insert_history(
                db_pool.get_ref(),
                *id,
                existing.block_id,
                Some(auth_user.user_id),
                &actor_name,
                action,
                before,
                after,
                body.note.as_deref(),
            )
            .await;
            collab::emit(
                &hub,
                "geo_anomaly",
                action,
                Some(existing.block_id),
                Some(*id),
                Some(auth_user.user_id),
                Some(format!("{label} {mpa} MPa")),
            );
            HttpResponse::Ok().json(GeoAnomalyView::from(row))
        }
        Err(e) => {
            log::error!("update geo: {e:?}");
            HttpResponse::InternalServerError().finish()
        }
    }
}

#[delete("/geo-anomalies/{id}")]
pub async fn remove(
    id: web::Path<Uuid>,
    auth_user: AuthUser,
    db_pool: web::Data<PgPool>,
    hub: web::Data<CollabHubHandle>,
) -> impl Responder {
    let (actor_name, role) = actor_meta(db_pool.get_ref(), auth_user.user_id).await;
    if !can_edit_geo(&role) {
        return forbid_geo();
    }
    let existing = match sqlx::query_as::<_, GeoAnomaly>(&format!(
        "select {ANOMALY_COLS} from geo_anomalies where id = $1"
    ))
    .bind(*id)
    .fetch_optional(db_pool.get_ref())
    .await
    {
        Ok(Some(r)) => r,
        Ok(None) => return HttpResponse::NotFound().finish(),
        Err(e) => {
            log::error!("get geo: {e:?}");
            return HttpResponse::InternalServerError().finish();
        }
    };
    let before = serde_json::to_value(&existing).ok();
    match sqlx::query("delete from geo_anomalies where id = $1")
        .bind(*id)
        .execute(db_pool.get_ref())
        .await
    {
        Ok(_) => {
            let _ = insert_history(
                db_pool.get_ref(),
                *id,
                existing.block_id,
                Some(auth_user.user_id),
                &actor_name,
                "deleted",
                before,
                None,
                None,
            )
            .await;
            collab::emit(
                &hub,
                "geo_anomaly",
                "deleted",
                Some(existing.block_id),
                Some(*id),
                Some(auth_user.user_id),
                None,
            );
            HttpResponse::NoContent().finish()
        }
        Err(e) => {
            log::error!("delete geo: {e:?}");
            HttpResponse::InternalServerError().finish()
        }
    }
}

/// Seed predicted anomalies on a new block from observed/revised polygons on a source block.
#[post("/blocks/{block_id}/geo-anomalies/seed-from/{source_block_id}")]
pub async fn seed_from_block(
    path: web::Path<(Uuid, Uuid)>,
    auth_user: AuthUser,
    db_pool: web::Data<PgPool>,
    hub: web::Data<CollabHubHandle>,
) -> impl Responder {
    let (block_id, source_block_id) = path.into_inner();
    let (actor_name, role) = actor_meta(db_pool.get_ref(), auth_user.user_id).await;
    if !can_edit_geo(&role) {
        return forbid_geo();
    }

    let sources = match sqlx::query_as::<_, GeoAnomaly>(&format!(
        "select {ANOMALY_COLS} from geo_anomalies
         where block_id = $1 and source in ('observed','revised','predicted')
         order by chainage_min"
    ))
    .bind(source_block_id)
    .fetch_all(db_pool.get_ref())
    .await
    {
        Ok(r) => r,
        Err(e) => {
            log::error!("seed source list: {e:?}");
            return HttpResponse::InternalServerError().finish();
        }
    };

    let mut created = Vec::new();
    let now = Utc::now();
    for src in sources {
        let id = Uuid::new_v4();
        let band = severity_band_for_mpa(src.mpa_value);
        let label = if src.label.is_empty() {
            format!("Seeded {}", src.severity_band)
        } else {
            format!("{} (seeded)", src.label)
        };
        match sqlx::query_as::<_, GeoAnomaly>(&format!(
            r#"insert into geo_anomalies
               (id, block_id, mpa_value, severity_band, geometry_json, chainage_min, chainage_max,
                label, location_hint, source, confidence, created_by, updated_by, created_at, updated_at)
               values ($1,$2,$3,$4,$5,$6,$7,$8,$9,'predicted','seeded',$10,$10,$11,$11)
               returning {ANOMALY_COLS}"#
        ))
        .bind(id)
        .bind(block_id)
        .bind(src.mpa_value)
        .bind(band)
        .bind(src.geometry_json.clone())
        .bind(src.chainage_min)
        .bind(src.chainage_max)
        .bind(&label)
        .bind(&src.location_hint)
        .bind(auth_user.user_id)
        .bind(now)
        .fetch_one(db_pool.get_ref())
        .await
        {
            Ok(row) => {
                let after = serde_json::to_value(&row).ok();
                let _ = insert_history(
                    db_pool.get_ref(),
                    id,
                    block_id,
                    Some(auth_user.user_id),
                    &actor_name,
                    "seeded",
                    None,
                    after,
                    Some(&format!("from block {source_block_id}")),
                )
                .await;
                created.push(GeoAnomalyView::from(row));
            }
            Err(e) => log::error!("seed insert: {e:?}"),
        }
    }

    collab::emit(
        &hub,
        "geo_anomaly",
        "seeded",
        Some(block_id),
        None,
        Some(auth_user.user_id),
        Some(format!("{} anomalies seeded", created.len())),
    );
    HttpResponse::Ok().json(created)
}

/// Approaching anomalies relative to the **face chainage mark** on the board.
///
/// Longwall board convention (BlockBuilder):
/// - Chainage marks **decrease** as the face advances outbye (bar grows right).
/// - A zone occupies `[chainage_min, chainage_max]`.
/// - Face is **ahead of** a zone when `face_mark > chainage_max` (still inbye of it).
/// - Distance to first contact = `face_mark - chainage_max` (metres of advance remaining).
/// - **IN ZONE** only when `chainage_min <= face_mark <= chainage_max`.
/// - Past the zone (`face_mark < chainage_min`) → no banner (already cut through).
///
/// Do **not** pass metres-mined here — that falsely triggers IN ZONE for zones
/// whose chainage numbers overlap the mined-total by coincidence.
#[get("/blocks/{block_id}/geo-anomalies/approaching")]
pub async fn approaching(
    block_id: web::Path<Uuid>,
    query: web::Query<ApproachingQuery>,
    auth_user: AuthUser,
    db_pool: web::Data<PgPool>,
) -> impl Responder {
    let _ = auth_user;
    let face = query.face_chainage.unwrap_or(0.0);
    let warn = query.warning_metres.unwrap_or(100.0).max(0.0);
    let alarm = query.alarm_metres.unwrap_or(30.0).max(0.0);

    match sqlx::query_as::<_, GeoAnomaly>(&format!(
        "select {ANOMALY_COLS} from geo_anomalies
         where block_id = $1
         order by chainage_min"
    ))
    .bind(*block_id)
    .fetch_all(db_pool.get_ref())
    .await
    {
        Ok(rows) => {
            let mut out = Vec::new();
            for a in rows {
                let ch_min = a.chainage_min.min(a.chainage_max);
                let ch_max = a.chainage_min.max(a.chainage_max);

                // Already past the zone (face is outbye of the polygon).
                if face < ch_min {
                    continue;
                }

                let (level, metres_to_start) = if face <= ch_max {
                    // Face mark sits inside the polygon chainage span.
                    ("active", 0.0_f64)
                } else {
                    // Face still inbye of the zone — advancing reduces face mark.
                    let dist = face - ch_max;
                    if dist <= alarm {
                        ("alarm", dist)
                    } else if dist <= warn {
                        ("warning", dist)
                    } else {
                        continue;
                    }
                };

                out.push(json!({
                    "anomaly": GeoAnomalyView::from(a),
                    "metres_to_start": metres_to_start,
                    "level": level,
                    "face_chainage": face,
                }));
            }
            // Closest / most urgent first
            out.sort_by(|a, b| {
                let la = a.get("level").and_then(|v| v.as_str()).unwrap_or("");
                let lb = b.get("level").and_then(|v| v.as_str()).unwrap_or("");
                let rank = |l: &str| match l {
                    "active" => 0,
                    "alarm" => 1,
                    "warning" => 2,
                    _ => 3,
                };
                rank(la).cmp(&rank(lb)).then_with(|| {
                    let da = a
                        .get("metres_to_start")
                        .and_then(|v| v.as_f64())
                        .unwrap_or(f64::MAX);
                    let db = b
                        .get("metres_to_start")
                        .and_then(|v| v.as_f64())
                        .unwrap_or(f64::MAX);
                    da.partial_cmp(&db).unwrap_or(std::cmp::Ordering::Equal)
                })
            });
            HttpResponse::Ok().json(out)
        }
        Err(e) => {
            log::error!("approaching: {e:?}");
            HttpResponse::InternalServerError().finish()
        }
    }
}

#[derive(Debug, serde::Deserialize)]
pub struct ApproachingQuery {
    pub face_chainage: Option<f64>,
    pub warning_metres: Option<f64>,
    pub alarm_metres: Option<f64>,
}

// ─── Flight plans / info PDFs ────────────────────────────────────────────────

#[get("/blocks/{block_id}/geo-documents")]
pub async fn list_documents(
    block_id: web::Path<Uuid>,
    auth_user: AuthUser,
    db_pool: web::Data<PgPool>,
) -> impl Responder {
    let _ = auth_user;
    match sqlx::query_as::<_, GeoDocumentMeta>(
        r#"select id, block_id, title, original_name, content_type, byte_size,
                  uploaded_by, created_at
           from geo_documents where block_id = $1 order by created_at desc"#,
    )
    .bind(*block_id)
    .fetch_all(db_pool.get_ref())
    .await
    {
        Ok(rows) => HttpResponse::Ok().json(rows),
        Err(e) => {
            log::error!("list geo docs: {e:?}");
            HttpResponse::InternalServerError().finish()
        }
    }
}

#[post("/blocks/{block_id}/geo-documents")]
pub async fn upload_document(
    block_id: web::Path<Uuid>,
    Json(body): Json<UploadGeoDocumentRequest>,
    auth_user: AuthUser,
    db_pool: web::Data<PgPool>,
    hub: web::Data<CollabHubHandle>,
) -> impl Responder {
    let (actor_name, role) = actor_meta(db_pool.get_ref(), auth_user.user_id).await;
    if !can_edit_geo(&role) {
        return forbid_geo();
    }
    let raw = body.content_base64.trim();
    // Allow data URL prefix
    let b64 = raw
        .split(',')
        .last()
        .unwrap_or(raw)
        .trim();
    let bytes = match base64::engine::general_purpose::STANDARD.decode(b64) {
        Ok(b) => b,
        Err(_) => {
            return HttpResponse::BadRequest().json(json!({"error": "invalid base64 content"}));
        }
    };
    if bytes.is_empty() {
        return HttpResponse::BadRequest().json(json!({"error": "empty file"}));
    }
    // ~15 MB cap for demo
    if bytes.len() > 15 * 1024 * 1024 {
        return HttpResponse::BadRequest().json(json!({"error": "file too large (max 15MB)"}));
    }
    let title = body
        .title
        .clone()
        .filter(|t| !t.trim().is_empty())
        .unwrap_or_else(|| body.original_name.clone());
    let id = Uuid::new_v4();
    let now = Utc::now();
    match sqlx::query_as::<_, GeoDocumentMeta>(
        r#"insert into geo_documents
           (id, block_id, title, original_name, content_type, content_base64, byte_size, uploaded_by, created_at)
           values ($1,$2,$3,$4,$5,$6,$7,$8,$9)
           returning id, block_id, title, original_name, content_type, byte_size, uploaded_by, created_at"#,
    )
    .bind(id)
    .bind(*block_id)
    .bind(&title)
    .bind(&body.original_name)
    .bind(&body.content_type)
    .bind(b64)
    .bind(bytes.len() as i32)
    .bind(auth_user.user_id)
    .bind(now)
    .fetch_one(db_pool.get_ref())
    .await
    {
        Ok(row) => {
            let _ = actor_name;
            collab::emit(
                &hub,
                "geo_document",
                "created",
                Some(*block_id),
                Some(id),
                Some(auth_user.user_id),
                Some(title),
            );
            HttpResponse::Ok().json(row)
        }
        Err(e) => {
            log::error!("upload geo doc: {e:?}");
            HttpResponse::InternalServerError().finish()
        }
    }
}

#[get("/geo-documents/{id}")]
pub async fn get_document(
    id: web::Path<Uuid>,
    auth_user: AuthUser,
    db_pool: web::Data<PgPool>,
) -> impl Responder {
    let _ = auth_user;
    match sqlx::query_as::<_, (String, String, String)>(
        r#"select original_name, content_type, content_base64 from geo_documents where id = $1"#,
    )
    .bind(*id)
    .fetch_optional(db_pool.get_ref())
    .await
    {
        Ok(Some((name, ctype, b64))) => {
            let bytes = match base64::engine::general_purpose::STANDARD.decode(b64.trim()) {
                Ok(b) => b,
                Err(_) => return HttpResponse::InternalServerError().finish(),
            };
            HttpResponse::Ok()
                .content_type(ctype)
                .append_header((
                    "Content-Disposition",
                    format!("inline; filename=\"{}\"", name.replace('"', "")),
                ))
                .body(bytes)
        }
        Ok(None) => HttpResponse::NotFound().finish(),
        Err(e) => {
            log::error!("get geo doc: {e:?}");
            HttpResponse::InternalServerError().finish()
        }
    }
}

#[delete("/geo-documents/{id}")]
pub async fn delete_document(
    id: web::Path<Uuid>,
    auth_user: AuthUser,
    db_pool: web::Data<PgPool>,
    hub: web::Data<CollabHubHandle>,
) -> impl Responder {
    let (_, role) = actor_meta(db_pool.get_ref(), auth_user.user_id).await;
    if !can_edit_geo(&role) {
        return forbid_geo();
    }
    let block_id = sqlx::query_scalar::<_, Uuid>(
        r#"select block_id from geo_documents where id = $1"#,
    )
    .bind(*id)
    .fetch_optional(db_pool.get_ref())
    .await;
    match block_id {
        Ok(Some(bid)) => {
            if let Err(e) = sqlx::query("delete from geo_documents where id = $1")
                .bind(*id)
                .execute(db_pool.get_ref())
                .await
            {
                log::error!("delete geo doc: {e:?}");
                return HttpResponse::InternalServerError().finish();
            }
            collab::emit(
                &hub,
                "geo_document",
                "deleted",
                Some(bid),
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
