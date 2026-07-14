use actix_web::{
    HttpResponse, Responder, delete, get, patch, post,
    web::{self, Json},
};
use chrono::{DateTime, Utc};
use sqlx::PgPool;
use uuid::Uuid;

use crate::users::extractor::AuthUser;

#[derive(serde::Deserialize, Debug, Clone)]
pub struct AddMonorailChainageRequest {
    pub length_metres: i32,
    pub starting_position_metres: i32,
    pub crew_completed: Uuid,
}

#[derive(serde::Serialize, Debug, Clone)]
pub struct MonorailChainage {
    pub id: Uuid,
    pub block_id: Uuid,
    pub crew_completed: Uuid,
    pub length_metres: i32,
    pub starting_position_metres: i32,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(serde::Deserialize, Debug, Clone)]
pub struct UpdateMonorailChainageRequest {
    pub crew_completed: Option<Uuid>,
    pub length_metres: Option<i32>,
    pub starting_position_metres: Option<i32>,
}

#[derive(serde::Deserialize)]
struct AddJsonData {
    pub length_metres: i32,
    pub starting_position_metres: i32,
    pub crew_completed: Uuid,
}

impl TryFrom<AddJsonData> for AddMonorailChainageRequest {
    type Error = String;

    fn try_from(value: AddJsonData) -> Result<Self, Self::Error> {
        let length_metres = value.length_metres;
        let starting_position_metres = value.starting_position_metres;
        let crew_completed = value.crew_completed;

        Ok(Self {
            starting_position_metres,
            length_metres,
            crew_completed,
        })
    }
}

#[post("/blocks/{block_id}/monorail")]
pub async fn add(
    block_id: web::Path<Uuid>,
    json: Json<AddJsonData>,
    auth_user: AuthUser,
    db_pool: web::Data<PgPool>,
) -> impl Responder {
    log::info!(
        block_id:% = block_id,
        chainage_length_metres:% = json.0.length_metres,
        chainage_starting_position_metres:% = json.0.starting_position_metres,
        crew_completed:% = json.0.crew_completed,
        user_id:% = auth_user.user_id;
        "Adding a new monorail chainage to a block"
    );

    let block_id = block_id.into_inner();

    let add_monorail_chainage_request: AddMonorailChainageRequest = match json.0.try_into() {
        Ok(json) => json,
        Err(_) => return HttpResponse::BadRequest().finish(),
    };

    match insert_new_monorail_chainage(&db_pool, block_id, &add_monorail_chainage_request).await {
        Ok(new_chainage) => {
            let location_uri = format!(
                "/api/blocks/{}/monorail/{}",
                new_chainage.block_id, new_chainage.id
            );

            HttpResponse::Created()
                .append_header(("Location", location_uri))
                .json(new_chainage)
        }
        Err(e) => {
            log::error!("Failed to add new monorail chainage: {:?}", e);
            HttpResponse::InternalServerError().finish()
        }
    }
}

pub async fn insert_new_monorail_chainage(
    pool: &PgPool,
    block_id: Uuid,
    request: &AddMonorailChainageRequest,
) -> Result<MonorailChainage, sqlx::Error> {
    log::info!("Adding a monorail chainage for a block to the database");

    let new_chainage = sqlx::query_as!(
        MonorailChainage,
        r#"
        INSERT INTO monorail_chainages (id, block_id, crew_completed, length_metres, starting_position_metres, created_at, updated_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        RETURNING id, block_id, crew_completed, length_metres, starting_position_metres, created_at, updated_at
        "#,
        Uuid::new_v4(),
        block_id,
        request.crew_completed,
        request.length_metres,
        request.starting_position_metres,
        Utc::now(),
        Utc::now(),
    )
    .fetch_one(pool)
    .await?;

    Ok(new_chainage)
}

#[get("/blocks/{block_id}/monorail/{id}")]
pub async fn get(
    path: web::Path<(Uuid, Uuid)>,
    auth_user: AuthUser,
    db_pool: web::Data<PgPool>,
) -> impl Responder {
    log::info!(
        block_id:% = path.0,
        chainage_id:% = path.1,
        user_id:% = auth_user.user_id;
        "Retrieving a monorail chainage for a block by id"
    );

    let (block_id, id) = path.into_inner();
    match get_a_monorail_chainage(&db_pool, block_id, id).await {
        Ok(chainage) => HttpResponse::Ok().json(chainage),
        Err(e) => {
            log::error!("Failed to get monorail chainage: {:?}", e);
            HttpResponse::NotFound().finish()
        }
    }
}

pub async fn get_a_monorail_chainage(
    pool: &PgPool,
    block_id: Uuid,
    id: Uuid,
) -> Result<MonorailChainage, sqlx::Error> {
    log::info!("Retrieving a monorail chainage for a block from the database");

    let chainage = sqlx::query_as!(
        MonorailChainage,
        r#"
        SELECT id, block_id, crew_completed, length_metres, starting_position_metres, created_at, updated_at
        FROM monorail_chainages
        WHERE block_id = $1 AND id = $2
        "#,
        block_id,
        id,
    )
    .fetch_one(pool)
    .await?;

    Ok(chainage)
}

#[get("/blocks/{block_id}/monorail")]
pub async fn list(
    block_id: web::Path<Uuid>,
    auth_user: AuthUser,
    db_pool: web::Data<PgPool>,
) -> impl Responder {
    log::info!(
        block_id:% = block_id,
        user_id:% = auth_user.user_id;
        "Listing all monorail chainages for a block"
    );

    let block_id = block_id.into_inner();
    match list_monorail_chainages(&db_pool, block_id).await {
        Ok(chainages) => HttpResponse::Ok().json(chainages),
        Err(e) => {
            log::error!("Failed to list monorail chainages: {:?}", e);
            HttpResponse::InternalServerError().finish()
        }
    }
}

pub async fn list_monorail_chainages(
    pool: &PgPool,
    block_id: Uuid,
) -> Result<Vec<MonorailChainage>, sqlx::Error> {
    log::info!("Retrieving all monorail chainages for a block from the database");

    let chainages = sqlx::query_as!(
        MonorailChainage,
        r#"
        SELECT id, block_id, crew_completed, length_metres, starting_position_metres, created_at, updated_at
        FROM monorail_chainages
        WHERE block_id = $1
        "#,
        block_id,
    )
    .fetch_all(pool)
    .await?;

    Ok(chainages)
}

#[patch("/blocks/{block_id}/monorail/{id}")]
pub async fn update(
    path: web::Path<(Uuid, Uuid)>,
    json: Json<UpdateMonorailChainageRequest>,
    auth_user: AuthUser,
    db_pool: web::Data<PgPool>,
) -> impl Responder {
    log::info!(
        block_id:% = path.0,
        id:% = path.1,
        user_id:% = auth_user.user_id;
        "Updating a monorail chainage for a block"
    );

    let (block_id, id) = path.into_inner();
    match update_monorail_chainage(&db_pool, block_id, id, &json.0).await {
        Ok(updated_chainage) => HttpResponse::Ok().json(updated_chainage),
        Err(e) => {
            log::error!("Failed to update monorail chainage: {:?}", e);
            HttpResponse::InternalServerError().finish()
        }
    }
}

pub async fn update_monorail_chainage(
    pool: &PgPool,
    block_id: Uuid,
    id: Uuid,
    request: &UpdateMonorailChainageRequest,
) -> Result<MonorailChainage, sqlx::Error> {
    log::info!("Updating a monorail chainage for a block in the database");

    let existing_chainage = sqlx::query_as!(
        MonorailChainage,
        r#"
        update monorail_chainages
        set crew_completed = COALESCE($1, crew_completed),
            length_metres = COALESCE($2, length_metres),
            starting_position_metres = COALESCE($3, starting_position_metres),
            updated_at = $4
        WHERE block_id = $5 AND id = $6
        returning id, block_id, crew_completed, length_metres, starting_position_metres, created_at, updated_at
        "#,
        request.crew_completed,
        request.length_metres,
        request.starting_position_metres,
        Utc::now(),
        block_id,
        id,
    )
    .fetch_one(pool)
    .await?;

    Ok(existing_chainage)
}

#[delete("/blocks/{block_id}/monorail/{id}")]
pub async fn remove(
    path: web::Path<(Uuid, Uuid)>,
    db_pool: web::Data<PgPool>,
    auth_user: AuthUser,
) -> impl Responder {
    log::info!(
        block_id:% = path.0,
        id:% = path.1,
        user_id:% = auth_user.user_id;
        "Removing a monorail chainage from a block"
    );

    let (block_id, id) = path.into_inner();
    match delete_monorail_chainage(&db_pool, block_id, id).await {
        Ok(1..) => HttpResponse::NoContent().finish(),
        Ok(0) => HttpResponse::NotFound().finish(),
        Err(e) => {
            log::error!("Failed to delete monorail chainage: {:?}", e);
            HttpResponse::InternalServerError().finish()
        }
    }
}

pub async fn delete_monorail_chainage(
    pool: &PgPool,
    block_id: Uuid,
    id: Uuid,
) -> Result<u64, sqlx::Error> {
    log::info!("Deleting monorail chainage from the database");

    let count = sqlx::query!(
        "delete from monorail_chainages where block_id = $1 and id = $2",
        block_id,
        id
    )
    .execute(pool)
    .await?
    .rows_affected();

    Ok(count)
}
