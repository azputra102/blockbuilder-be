use crate::collab::{self, CollabHubHandle};
use crate::users::extractor::AuthUser;
use crate::wear::domain::{
    BlockWearSettings, CreateWearItemRequest, CreateWearMeasurementRequest, UpdateWearItemRequest,
    UpdateWearSettingsRequest, WearItem, WearMeasurement, ZeroWearItemRequest,
    default_longwall_catalogue,
};
use actix_web::web::Json;
use actix_web::{HttpResponse, Responder, delete, get, patch, post, web};
use chrono::Utc;
use sqlx::PgPool;
use uuid::Uuid;

const WEAR_ITEM_COLS: &str = r#"
    id, block_id, name, category, tonnes_per_item, zero_offset_tonnes,
    oem_ref, sort_order, measure_as_new, measure_limit, measure_unit,
    created_at, updated_at
"#;

// ─── Wear settings ───────────────────────────────────────────────────────────

#[get("/blocks/{block_id}/wear-settings")]
pub async fn get_settings(
    block_id: web::Path<Uuid>,
    auth_user: AuthUser,
    db_pool: web::Data<PgPool>,
) -> impl Responder {
    log::info!(
        block_id:% = *block_id,
        user_id:% = auth_user.user_id;
        "Getting wear settings for block"
    );
    match ensure_settings(&db_pool, *block_id).await {
        Ok(settings) => HttpResponse::Ok().json(settings),
        Err(e) => {
            log::error!("Failed to get wear settings: {:?}", e);
            if is_fk_violation(&e) {
                HttpResponse::NotFound().finish()
            } else {
                HttpResponse::InternalServerError().finish()
            }
        }
    }
}

#[patch("/blocks/{block_id}/wear-settings")]
pub async fn update_settings(
    block_id: web::Path<Uuid>,
    Json(body): Json<UpdateWearSettingsRequest>,
    auth_user: AuthUser,
    db_pool: web::Data<PgPool>,
    hub: web::Data<CollabHubHandle>,
) -> impl Responder {
    log::info!(
        block_id:% = *block_id,
        tonnes_per_metre:% = body.tonnes_per_metre,
        user_id:% = auth_user.user_id;
        "Updating wear settings for block"
    );
    if body.tonnes_per_metre <= 0.0 {
        return HttpResponse::BadRequest().json(serde_json::json!({
            "error": "tonnes_per_metre must be > 0"
        }));
    }
    match set_tonnes_per_metre(&db_pool, *block_id, body.tonnes_per_metre).await {
        Ok(settings) => {
            collab::emit(
                &hub,
                "wear_settings",
                "updated",
                Some(*block_id),
                None,
                Some(auth_user.user_id),
                Some("tonnes_per_metre".into()),
            );
            HttpResponse::Ok().json(settings)
        }
        Err(e) => {
            log::error!("Failed to update wear settings: {:?}", e);
            if is_fk_violation(&e) {
                HttpResponse::NotFound().finish()
            } else {
                HttpResponse::InternalServerError().finish()
            }
        }
    }
}

async fn ensure_settings(pool: &PgPool, block_id: Uuid) -> Result<BlockWearSettings, sqlx::Error> {
    if let Some(existing) = sqlx::query_as::<_, BlockWearSettings>(
        r#"select block_id, tonnes_per_metre, created_at, updated_at
           from block_wear_settings where block_id = $1"#,
    )
    .bind(block_id)
    .fetch_optional(pool)
    .await?
    {
        return Ok(existing);
    }
    let now = Utc::now();
    sqlx::query_as::<_, BlockWearSettings>(
        r#"insert into block_wear_settings (block_id, tonnes_per_metre, created_at, updated_at)
           values ($1, $2, $3, $4)
           returning block_id, tonnes_per_metre, created_at, updated_at"#,
    )
    .bind(block_id)
    .bind(12.0_f64)
    .bind(now)
    .bind(now)
    .fetch_one(pool)
    .await
}

async fn set_tonnes_per_metre(
    pool: &PgPool,
    block_id: Uuid,
    tonnes_per_metre: f64,
) -> Result<BlockWearSettings, sqlx::Error> {
    let _ = ensure_settings(pool, block_id).await?;
    let now = Utc::now();
    sqlx::query_as::<_, BlockWearSettings>(
        r#"update block_wear_settings
           set tonnes_per_metre = $1, updated_at = $2
           where block_id = $3
           returning block_id, tonnes_per_metre, created_at, updated_at"#,
    )
    .bind(tonnes_per_metre)
    .bind(now)
    .bind(block_id)
    .fetch_one(pool)
    .await
}

// ─── Wear items ──────────────────────────────────────────────────────────────

#[get("/blocks/{block_id}/wear-items")]
pub async fn list_for_block(
    block_id: web::Path<Uuid>,
    auth_user: AuthUser,
    db_pool: web::Data<PgPool>,
) -> impl Responder {
    log::info!(
        block_id:% = *block_id,
        user_id:% = auth_user.user_id;
        "Listing wear items for block"
    );
    match list_items(&db_pool, *block_id).await {
        Ok(items) => HttpResponse::Ok().json(items),
        Err(e) => {
            log::error!("Failed to list wear items: {:?}", e);
            HttpResponse::InternalServerError().finish()
        }
    }
}

async fn list_items(pool: &PgPool, block_id: Uuid) -> Result<Vec<WearItem>, sqlx::Error> {
    let sql = format!(
        "select {WEAR_ITEM_COLS} from wear_items where block_id = $1 order by sort_order asc, name asc"
    );
    sqlx::query_as::<_, WearItem>(&sql)
        .bind(block_id)
        .fetch_all(pool)
        .await
}

#[post("/blocks/{block_id}/wear-items")]
pub async fn create_for_block(
    block_id: web::Path<Uuid>,
    Json(body): Json<CreateWearItemRequest>,
    auth_user: AuthUser,
    db_pool: web::Data<PgPool>,
    hub: web::Data<CollabHubHandle>,
) -> impl Responder {
    log::info!(
        block_id:% = *block_id,
        name:% = body.name,
        user_id:% = auth_user.user_id;
        "Creating wear item"
    );
    if body.name.trim().is_empty() || body.tonnes_per_item <= 0.0 {
        return HttpResponse::BadRequest().json(serde_json::json!({
            "error": "name required and tonnes_per_item must be > 0"
        }));
    }
    match insert_item(&db_pool, *block_id, &body).await {
        Ok(item) => {
            collab::emit(
                &hub,
                "wear_item",
                "created",
                Some(*block_id),
                Some(item.id),
                Some(auth_user.user_id),
                Some(item.name.clone()),
            );
            let location = format!("/api/wear-items/{}", item.id);
            HttpResponse::Created()
                .append_header(("Location", location))
                .json(item)
        }
        Err(e) => {
            log::error!("Failed to create wear item: {:?}", e);
            if is_unique_violation(&e) {
                HttpResponse::Conflict().json(serde_json::json!({
                    "error": "wear item with that name already exists on this block"
                }))
            } else if is_fk_violation(&e) {
                HttpResponse::NotFound().finish()
            } else {
                HttpResponse::InternalServerError().finish()
            }
        }
    }
}

async fn insert_item(
    pool: &PgPool,
    block_id: Uuid,
    body: &CreateWearItemRequest,
) -> Result<WearItem, sqlx::Error> {
    let now = Utc::now();
    let id = Uuid::new_v4();
    let zero = body.zero_offset_tonnes.unwrap_or(0.0).max(0.0);
    let sort = body.sort_order.unwrap_or(0);
    let sql = format!(
        r#"
        insert into wear_items (
            id, block_id, name, category, tonnes_per_item, zero_offset_tonnes,
            oem_ref, sort_order, measure_as_new, measure_limit, measure_unit,
            created_at, updated_at
        )
        values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
        returning {WEAR_ITEM_COLS}
        "#
    );
    sqlx::query_as::<_, WearItem>(&sql)
        .bind(id)
        .bind(block_id)
        .bind(body.name.trim())
        .bind(body.category.trim())
        .bind(body.tonnes_per_item)
        .bind(zero)
        .bind(body.oem_ref.as_deref())
        .bind(sort)
        .bind(body.measure_as_new)
        .bind(body.measure_limit)
        .bind(body.measure_unit.as_deref())
        .bind(now)
        .bind(now)
        .fetch_one(pool)
        .await
}

#[post("/blocks/{block_id}/wear-items/seed-defaults")]
pub async fn seed_defaults(
    block_id: web::Path<Uuid>,
    auth_user: AuthUser,
    db_pool: web::Data<PgPool>,
    hub: web::Data<CollabHubHandle>,
) -> impl Responder {
    log::info!(
        block_id:% = *block_id,
        user_id:% = auth_user.user_id;
        "Seeding default wear catalogue for block"
    );
    if let Err(e) = ensure_settings(&db_pool, *block_id).await {
        log::error!("Failed to ensure wear settings: {:?}", e);
        if is_fk_violation(&e) {
            return HttpResponse::NotFound().finish();
        }
        return HttpResponse::InternalServerError().finish();
    }
    match list_items(&db_pool, *block_id).await {
        Ok(existing) if !existing.is_empty() => {
            // Backfill OEM measure defaults if older seed lacked them
            let cat = default_longwall_catalogue();
            for item in &existing {
                if item.measure_as_new.is_some() {
                    continue;
                }
                if let Some((_, _, _, _, as_new, limit, unit)) =
                    cat.iter().find(|r| r.0 == item.name.as_str())
                {
                    let _ = update_item(
                        &db_pool,
                        item.id,
                        &UpdateWearItemRequest {
                            name: None,
                            category: None,
                            tonnes_per_item: None,
                            zero_offset_tonnes: None,
                            oem_ref: None,
                            sort_order: None,
                            measure_as_new: *as_new,
                            measure_limit: *limit,
                            measure_unit: unit.map(|s| s.to_string()),
                        },
                    )
                    .await;
                }
            }
            collab::emit(
                &hub,
                "wear_item",
                "seeded",
                Some(*block_id),
                None,
                Some(auth_user.user_id),
                Some("defaults refreshed".into()),
            );
            return match list_items(&db_pool, *block_id).await {
                Ok(rows) => HttpResponse::Ok().json(rows),
                Err(_) => HttpResponse::Ok().json(existing),
            };
        }
        Ok(_) => {}
        Err(e) => {
            log::error!("Failed to list before seed: {:?}", e);
            return HttpResponse::InternalServerError().finish();
        }
    }
    let mut created = Vec::new();
    for (i, (name, category, life, oem, as_new, limit, unit)) in
        default_longwall_catalogue().into_iter().enumerate()
    {
        let req = CreateWearItemRequest {
            name: name.to_string(),
            category: category.to_string(),
            tonnes_per_item: life,
            zero_offset_tonnes: Some(0.0),
            oem_ref: Some(oem.to_string()),
            sort_order: Some(i as i32),
            measure_as_new: as_new,
            measure_limit: limit,
            measure_unit: unit.map(|s| s.to_string()),
        };
        match insert_item(&db_pool, *block_id, &req).await {
            Ok(item) => created.push(item),
            Err(e) => {
                log::error!("Failed seeding {name}: {:?}", e);
                if is_fk_violation(&e) {
                    return HttpResponse::NotFound().finish();
                }
                return HttpResponse::InternalServerError().finish();
            }
        }
    }
    collab::emit(
        &hub,
        "wear_item",
        "seeded",
        Some(*block_id),
        None,
        Some(auth_user.user_id),
        Some(format!("{} items", created.len())),
    );
    HttpResponse::Created().json(created)
}

#[get("/wear-items/{id}")]
pub async fn get(
    id: web::Path<Uuid>,
    auth_user: AuthUser,
    db_pool: web::Data<PgPool>,
) -> impl Responder {
    log::info!(
        wear_item_id:% = *id,
        user_id:% = auth_user.user_id;
        "Getting wear item by id"
    );
    match get_item(&db_pool, *id).await {
        Ok(Some(item)) => HttpResponse::Ok().json(item),
        Ok(None) => HttpResponse::NotFound().finish(),
        Err(e) => {
            log::error!("Failed to get wear item: {:?}", e);
            HttpResponse::InternalServerError().finish()
        }
    }
}

async fn get_item(pool: &PgPool, id: Uuid) -> Result<Option<WearItem>, sqlx::Error> {
    let sql = format!("select {WEAR_ITEM_COLS} from wear_items where id = $1");
    sqlx::query_as::<_, WearItem>(&sql)
        .bind(id)
        .fetch_optional(pool)
        .await
}

#[patch("/wear-items/{id}")]
pub async fn update(
    id: web::Path<Uuid>,
    Json(body): Json<UpdateWearItemRequest>,
    auth_user: AuthUser,
    db_pool: web::Data<PgPool>,
    hub: web::Data<CollabHubHandle>,
) -> impl Responder {
    log::info!(
        wear_item_id:% = *id,
        user_id:% = auth_user.user_id;
        "Updating wear item"
    );
    if let Some(t) = body.tonnes_per_item {
        if t <= 0.0 {
            return HttpResponse::BadRequest().json(serde_json::json!({
                "error": "tonnes_per_item must be > 0"
            }));
        }
    }
    match update_item(&db_pool, *id, &body).await {
        Ok(Some(item)) => {
            collab::emit(
                &hub,
                "wear_item",
                "updated",
                Some(item.block_id),
                Some(item.id),
                Some(auth_user.user_id),
                Some(item.name.clone()),
            );
            HttpResponse::Ok().json(item)
        }
        Ok(None) => HttpResponse::NotFound().finish(),
        Err(e) => {
            log::error!("Failed to update wear item: {:?}", e);
            if is_unique_violation(&e) {
                HttpResponse::Conflict().finish()
            } else {
                HttpResponse::InternalServerError().finish()
            }
        }
    }
}

async fn update_item(
    pool: &PgPool,
    id: Uuid,
    body: &UpdateWearItemRequest,
) -> Result<Option<WearItem>, sqlx::Error> {
    let existing = match get_item(pool, id).await? {
        Some(i) => i,
        None => return Ok(None),
    };
    let name = body
        .name
        .as_ref()
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty())
        .unwrap_or(existing.name);
    let category = body
        .category
        .as_ref()
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty())
        .unwrap_or(existing.category);
    let tonnes_per_item = body.tonnes_per_item.unwrap_or(existing.tonnes_per_item);
    let zero_offset = body
        .zero_offset_tonnes
        .unwrap_or(existing.zero_offset_tonnes)
        .max(0.0);
    let oem_ref = match &body.oem_ref {
        Some(s) if s.is_empty() => None,
        Some(s) => Some(s.clone()),
        None => existing.oem_ref,
    };
    let sort_order = body.sort_order.unwrap_or(existing.sort_order);
    let measure_as_new = body.measure_as_new.or(existing.measure_as_new);
    let measure_limit = body.measure_limit.or(existing.measure_limit);
    let measure_unit = match &body.measure_unit {
        Some(s) if s.is_empty() => None,
        Some(s) => Some(s.clone()),
        None => existing.measure_unit,
    };
    let now = Utc::now();
    let sql = format!(
        r#"
        update wear_items set
            name = $1, category = $2, tonnes_per_item = $3, zero_offset_tonnes = $4,
            oem_ref = $5, sort_order = $6, measure_as_new = $7, measure_limit = $8,
            measure_unit = $9, updated_at = $10
        where id = $11
        returning {WEAR_ITEM_COLS}
        "#
    );
    let item = sqlx::query_as::<_, WearItem>(&sql)
        .bind(name)
        .bind(category)
        .bind(tonnes_per_item)
        .bind(zero_offset)
        .bind(oem_ref)
        .bind(sort_order)
        .bind(measure_as_new)
        .bind(measure_limit)
        .bind(measure_unit)
        .bind(now)
        .bind(id)
        .fetch_optional(pool)
        .await?;
    Ok(item)
}

#[post("/wear-items/{id}/zero")]
pub async fn zero_item(
    id: web::Path<Uuid>,
    Json(body): Json<ZeroWearItemRequest>,
    auth_user: AuthUser,
    db_pool: web::Data<PgPool>,
    hub: web::Data<CollabHubHandle>,
) -> impl Responder {
    log::info!(
        wear_item_id:% = *id,
        total_tonnes:% = body.total_tonnes,
        user_id:% = auth_user.user_id;
        "Zeroing wear item after change-out"
    );
    if body.total_tonnes < 0.0 {
        return HttpResponse::BadRequest().json(serde_json::json!({
            "error": "total_tonnes must be >= 0"
        }));
    }
    let req = UpdateWearItemRequest {
        name: None,
        category: None,
        tonnes_per_item: None,
        zero_offset_tonnes: Some(body.total_tonnes),
        oem_ref: None,
        sort_order: None,
        measure_as_new: None,
        measure_limit: None,
        measure_unit: None,
    };
    match update_item(&db_pool, *id, &req).await {
        Ok(Some(item)) => {
            collab::emit(
                &hub,
                "wear_item",
                "updated",
                Some(item.block_id),
                Some(item.id),
                Some(auth_user.user_id),
                Some(format!("zeroed {}", item.name)),
            );
            HttpResponse::Ok().json(item)
        }
        Ok(None) => HttpResponse::NotFound().finish(),
        Err(e) => {
            log::error!("Failed to zero wear item: {:?}", e);
            HttpResponse::InternalServerError().finish()
        }
    }
}

#[delete("/wear-items/{id}")]
pub async fn remove(
    id: web::Path<Uuid>,
    auth_user: AuthUser,
    db_pool: web::Data<PgPool>,
    hub: web::Data<CollabHubHandle>,
) -> impl Responder {
    log::info!(
        wear_item_id:% = *id,
        user_id:% = auth_user.user_id;
        "Deleting wear item"
    );
    let existing = match get_item(&db_pool, *id).await {
        Ok(v) => v,
        Err(e) => {
            log::error!("Failed to load wear item before delete: {:?}", e);
            return HttpResponse::InternalServerError().finish();
        }
    };
    match delete_item(&db_pool, *id).await {
        Ok(0) => HttpResponse::NotFound().finish(),
        Ok(_) => {
            if let Some(item) = existing {
                collab::emit(
                    &hub,
                    "wear_item",
                    "deleted",
                    Some(item.block_id),
                    Some(item.id),
                    Some(auth_user.user_id),
                    Some(item.name),
                );
            }
            HttpResponse::NoContent().finish()
        }
        Err(e) => {
            log::error!("Failed to delete wear item: {:?}", e);
            HttpResponse::InternalServerError().finish()
        }
    }
}

async fn delete_item(pool: &PgPool, id: Uuid) -> Result<u64, sqlx::Error> {
    let result = sqlx::query("delete from wear_items where id = $1")
        .bind(id)
        .execute(pool)
        .await?;
    Ok(result.rows_affected())
}

// ─── OEM measurements ────────────────────────────────────────────────────────

#[get("/wear-items/{id}/measurements")]
pub async fn list_measurements(
    id: web::Path<Uuid>,
    auth_user: AuthUser,
    db_pool: web::Data<PgPool>,
) -> impl Responder {
    log::info!(
        wear_item_id:% = *id,
        user_id:% = auth_user.user_id;
        "Listing wear measurements"
    );
    match list_measurements_db(&db_pool, *id).await {
        Ok(rows) => HttpResponse::Ok().json(rows),
        Err(e) => {
            log::error!("Failed to list measurements: {:?}", e);
            HttpResponse::InternalServerError().finish()
        }
    }
}

async fn list_measurements_db(
    pool: &PgPool,
    wear_item_id: Uuid,
) -> Result<Vec<WearMeasurement>, sqlx::Error> {
    sqlx::query_as::<_, WearMeasurement>(
        r#"
        select id, wear_item_id, measured_at, value, metres_at_measure, tonnes_at_measure,
               note, created_at
        from wear_measurements
        where wear_item_id = $1
        order by measured_at asc, created_at asc
        "#,
    )
    .bind(wear_item_id)
    .fetch_all(pool)
    .await
}

#[post("/wear-items/{id}/measurements")]
pub async fn add_measurement(
    id: web::Path<Uuid>,
    Json(body): Json<CreateWearMeasurementRequest>,
    auth_user: AuthUser,
    db_pool: web::Data<PgPool>,
    hub: web::Data<CollabHubHandle>,
) -> impl Responder {
    log::info!(
        wear_item_id:% = *id,
        value:% = body.value,
        user_id:% = auth_user.user_id;
        "Adding wear measurement"
    );
    if body.metres_at_measure < 0.0 || body.tonnes_at_measure < 0.0 {
        return HttpResponse::BadRequest().json(serde_json::json!({
            "error": "metres_at_measure and tonnes_at_measure must be >= 0"
        }));
    }
    // Ensure parent exists
    let parent = match get_item(&db_pool, *id).await {
        Ok(None) => return HttpResponse::NotFound().finish(),
        Err(e) => {
            log::error!("Failed to load wear item: {:?}", e);
            return HttpResponse::InternalServerError().finish();
        }
        Ok(Some(item)) => item,
    };
    let now = Utc::now();
    let measured_at = body.measured_at.unwrap_or(now);
    let mid = Uuid::new_v4();
    match sqlx::query_as::<_, WearMeasurement>(
        r#"
        insert into wear_measurements (
            id, wear_item_id, measured_at, value, metres_at_measure, tonnes_at_measure,
            note, created_at
        )
        values ($1,$2,$3,$4,$5,$6,$7,$8)
        returning id, wear_item_id, measured_at, value, metres_at_measure, tonnes_at_measure,
                  note, created_at
        "#,
    )
    .bind(mid)
    .bind(*id)
    .bind(measured_at)
    .bind(body.value)
    .bind(body.metres_at_measure)
    .bind(body.tonnes_at_measure)
    .bind(body.note.as_deref())
    .bind(now)
    .fetch_one(db_pool.get_ref())
    .await
    {
        Ok(row) => {
            collab::emit(
                &hub,
                "wear_measurement",
                "created",
                Some(parent.block_id),
                Some(row.id),
                Some(auth_user.user_id),
                Some(parent.name),
            );
            HttpResponse::Created().json(row)
        }
        Err(e) => {
            log::error!("Failed to insert measurement: {:?}", e);
            HttpResponse::InternalServerError().finish()
        }
    }
}

#[delete("/wear-measurements/{id}")]
pub async fn delete_measurement(
    id: web::Path<Uuid>,
    auth_user: AuthUser,
    db_pool: web::Data<PgPool>,
) -> impl Responder {
    log::info!(
        measurement_id:% = *id,
        user_id:% = auth_user.user_id;
        "Deleting wear measurement"
    );
    match sqlx::query("delete from wear_measurements where id = $1")
        .bind(*id)
        .execute(db_pool.get_ref())
        .await
    {
        Ok(r) if r.rows_affected() == 0 => HttpResponse::NotFound().finish(),
        Ok(_) => HttpResponse::NoContent().finish(),
        Err(e) => {
            log::error!("Failed to delete measurement: {:?}", e);
            HttpResponse::InternalServerError().finish()
        }
    }
}

fn is_fk_violation(e: &sqlx::Error) -> bool {
    match e {
        sqlx::Error::Database(db) => {
            db.constraint().is_some() && db.code().as_deref() == Some("23503")
        }
        _ => false,
    }
}

fn is_unique_violation(e: &sqlx::Error) -> bool {
    match e {
        sqlx::Error::Database(db) => db.code().as_deref() == Some("23505"),
        _ => false,
    }
}
