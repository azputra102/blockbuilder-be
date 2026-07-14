use actix_web::{
    HttpResponse, Responder, delete, get, patch, post,
    web::{self},
};
use chrono::{DateTime, Utc};
use log::{error, info};
use sqlx::PgPool;
use uuid::Uuid;

use crate::users::extractor::AuthUser;

#[derive(serde::Deserialize, Debug)]
pub struct InsertPillarRequest {
    pub gateroad: String,
    pub length_metres: i32,
    pub cut_through: String,
    pub inbye_angle_degrees: i32,
    pub outbye_angle_degrees: i32,
}

#[derive(serde::Serialize, Debug)]
pub struct Pillar {
    pub id: Uuid,
    pub block_id: Uuid,
    pub gateroad: String,
    pub length_metres: i32,
    pub cut_through: String,
    pub outbye_angle_degrees: i32,
    pub inbye_angle_degrees: i32,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(serde::Deserialize, Debug)]
pub struct UpdatePillarRequest {
    pub length_metres: Option<i32>,
    pub cut_through: Option<String>,
    pub inbye_angle_degrees: Option<i32>,
    pub outbye_angle_degrees: Option<i32>,
}

#[derive(serde::Deserialize)]
struct InsertJsonData {
    pub gateroad: String,
    pub length_metres: i32,
    pub cut_through: String,
    pub inbye_angle_degrees: i32,
    pub outbye_angle_degrees: i32,
}

impl TryFrom<InsertJsonData> for InsertPillarRequest {
    type Error = String;

    fn try_from(value: InsertJsonData) -> Result<Self, Self::Error> {
        let gateroad = value.gateroad;
        let length_metres = value.length_metres;
        let cut_through = value.cut_through;
        let inbye_angle_degrees = value.inbye_angle_degrees;
        let outbye_angle_degrees = value.outbye_angle_degrees;

        Ok(Self {
            gateroad,
            length_metres,
            cut_through,
            inbye_angle_degrees,
            outbye_angle_degrees,
        })
    }
}

#[post("/blocks/{block_id}/pillars")]
pub async fn insert(
    block_id: web::Path<Uuid>,
    json: web::Json<InsertJsonData>,
    auth_user: AuthUser,
    db_pool: web::Data<sqlx::PgPool>,
) -> impl Responder {
    info!(
        block_id:% = block_id,
        gateroad:% = json.gateroad,
        length_metres:% = json.length_metres,
        cut_through:% = json.cut_through,
        inbye_angle_degrees:% = json.inbye_angle_degrees,
        outbye_angle_degrees:% = json.outbye_angle_degrees,
        user_id:% = auth_user.user_id;
        "Inserting a new pillar into a block"
    );
    let insert_pillar_request: InsertPillarRequest = match json.0.try_into() {
        Ok(json) => json,
        Err(_) => return HttpResponse::BadRequest().finish(),
    };

    match insert_new_pillar(&db_pool, *block_id, &insert_pillar_request).await {
        Ok(new_pillar) => {
            let location_uri = format!(
                "/api/blocks/{}/pillars/{}",
                new_pillar.block_id, new_pillar.id
            );

            HttpResponse::Created()
                .append_header(("Location", location_uri))
                .json(new_pillar)
        }
        Err(e) => {
            error!("Failed to insert new pillar: {:?}", e);
            HttpResponse::InternalServerError().finish()
        }
    }
}

pub async fn insert_new_pillar(
    pool: &PgPool,
    block_id: Uuid,
    new_pillar: &InsertPillarRequest,
) -> Result<Pillar, sqlx::Error> {
    info!("Saving new pillar details to the database");
    let new_pillar = sqlx::query_as!(
        Pillar,
        r#"
            insert into pillars (id, block_id, gateroad, length_metres, cut_through, inbye_angle_degrees, outbye_angle_degrees, created_at, updated_at)
            values ($1, $2, $3, $4, $5, $6, $7, $8, $9) returning *
        "#,
        Uuid::new_v4(),
        block_id,
        new_pillar.gateroad,
        new_pillar.length_metres,
        new_pillar.cut_through,
        new_pillar.inbye_angle_degrees,
        new_pillar.outbye_angle_degrees,
        Utc::now(),
        Utc::now()
    )
    .fetch_one(pool)
    .await
    .map_err(|e| {
        error!("Failed to execute query: {:?}", e);
        e
    })?;
    Ok(new_pillar)
}

#[get("/blocks/{block_id}/pillars/{id}")]
pub async fn get(path: web::Path<(Uuid, Uuid)>, db_pool: web::Data<PgPool>) -> impl Responder {
    info!(
        block_id:% = path.0,
        pillar_id:% = path.1;
        "Getting a pillar from a block"
    );
    let (block_id, id) = path.into_inner();
    match get_a_pillar(&db_pool, block_id, id).await {
        Ok(pillar) => HttpResponse::Ok().json(pillar),
        Err(e) => {
            error!("Failed to get pillar: {:?}", e);
            HttpResponse::NotFound().finish()
        }
    }
}

pub async fn get_a_pillar(pool: &PgPool, block_id: Uuid, id: Uuid) -> Result<Pillar, sqlx::Error> {
    info!("Fetching pillar details from the database");
    let pillar = sqlx::query_as!(
        Pillar,
        r#"
            select id, block_id, gateroad, length_metres, cut_through, inbye_angle_degrees, outbye_angle_degrees, created_at, updated_at
            from pillars
            where block_id = $1 and id = $2
        "#,
        block_id,
        id
    )
    .fetch_one(pool)
    .await?;
    Ok(pillar)
}

#[get("/blocks/{block_id}/pillars")]
pub async fn list(block_id: web::Path<Uuid>, db_pool: web::Data<PgPool>) -> impl Responder {
    info!(
        block_id:% = block_id;
        "Listing all pillars for a block"
    );
    let block_id = block_id.into_inner();
    match get_all_pillars(&db_pool, block_id).await {
        Ok(pillars) => HttpResponse::Ok().json(pillars),
        Err(e) => {
            error!("Failed to list pillars: {:?}", e);
            HttpResponse::InternalServerError().finish()
        }
    }
}

pub async fn get_all_pillars(pool: &PgPool, block_id: Uuid) -> Result<Vec<Pillar>, sqlx::Error> {
    info!("Getting all pillars for a block from the database");
    let pillars = sqlx::query_as!(
        Pillar,
        r#"
            select id, block_id, gateroad, length_metres, cut_through, inbye_angle_degrees, outbye_angle_degrees, created_at, updated_at
            from pillars
            where block_id = $1
        "#,
        block_id
    )
    .fetch_all(pool)
    .await?;
    Ok(pillars)
}

#[patch("/blocks/{block_id}/pillars/{id}")]
pub async fn update(
    path: web::Path<(Uuid, Uuid)>,
    json: web::Json<UpdatePillarRequest>,
    auth_user: AuthUser,
    db_pool: web::Data<PgPool>,
) -> impl Responder {
    info!(
        block_id:% = path.0,
        pillar_id:% = path.1,
        user_id:% = auth_user.user_id;
        "Updating a pillar in a block"
    );

    let (block_id, id) = path.into_inner();
    let update_request = json.into_inner();

    match update_pillar(&db_pool, block_id, id, &update_request).await {
        Ok(updated_pillar) => HttpResponse::Ok().json(updated_pillar),
        Err(e) => {
            error!("Failed to update pillar: {:?}", e);
            HttpResponse::InternalServerError().finish()
        }
    }
}

pub async fn update_pillar(
    pool: &PgPool,
    block_id: Uuid,
    id: Uuid,
    update_request: &UpdatePillarRequest,
) -> Result<Pillar, sqlx::Error> {
    info!("Updating pillar details in the database");
    let updated_pillar = sqlx::query_as!(
        Pillar,
        r#"
            update pillars
            set
                length_metres = coalesce($1, length_metres),
                cut_through = coalesce($2, cut_through),
                inbye_angle_degrees = coalesce($3, inbye_angle_degrees),
                outbye_angle_degrees = coalesce($4, outbye_angle_degrees),
                updated_at = $5
            where block_id = $6 and id = $7
            returning id, block_id, gateroad, length_metres, cut_through, inbye_angle_degrees, outbye_angle_degrees, created_at, updated_at
        "#,
        update_request.length_metres,
        update_request.cut_through,
        update_request.inbye_angle_degrees,
        update_request.outbye_angle_degrees,
        Utc::now(),
        block_id,
        id,
    )
    .fetch_one(pool)
    .await?;
    Ok(updated_pillar)
}

#[delete("/blocks/{block_id}/pillars/{id}")]
pub async fn remove(
    path: web::Path<(Uuid, Uuid)>,
    db_pool: web::Data<PgPool>,
    auth_user: AuthUser,
) -> impl Responder {
    info!(
        block_id:% = path.0,
        pillar_id:% = path.1,
        user_id:% = auth_user.user_id;
        "Removing a pillar from a block"
    );

    let (block_id, id) = path.into_inner();
    match delete_pillar(&db_pool, block_id, id).await {
        Ok(1..) => HttpResponse::NoContent().finish(),
        Ok(0) => HttpResponse::NotFound().finish(),
        Err(e) => {
            error!("Failed to delete pillar: {:?}", e);
            HttpResponse::InternalServerError().finish()
        }
    }
}

pub async fn delete_pillar(pool: &PgPool, block_id: Uuid, id: Uuid) -> Result<u64, sqlx::Error> {
    info!("Deleting pillar from the database");
    let count = sqlx::query!(
        "delete from pillars where block_id = $1 and id = $2",
        block_id,
        id
    )
    .execute(pool)
    .await?
    .rows_affected();
    Ok(count)
}
