use crate::collab::{self, CollabHubHandle};
use crate::longwall_chainages::LongwallChainage;
use crate::longwall_chainages::{AddLongwallChainageRequest, UpdateLongwallChainageRequest};
use crate::users::extractor::AuthUser;
use actix_web::web::Json;
use actix_web::{HttpResponse, Responder, delete, get, patch, post, web};
use chrono::Utc;
use sqlx::PgPool;
use uuid::Uuid;

#[derive(serde::Deserialize)]
struct AddJsonData {
    pub length_metres: i32,
    pub starting_position_metres: i32,
    pub crew_completed: Uuid,
}

impl TryFrom<AddJsonData> for AddLongwallChainageRequest {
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

#[post("/blocks/{block_id}/chainages")]
pub async fn add(
    block_id: web::Path<Uuid>,
    json: Json<AddJsonData>,
    auth_user: AuthUser,
    db_pool: web::Data<PgPool>,
    hub: web::Data<CollabHubHandle>,
) -> impl Responder {
    log::info!(
        block_id:% = block_id,
        chainage_length_metres:% = json.length_metres,
        chainage_starting_position_metres:% = json.starting_position_metres,
        chainage_crew_completed:% = json.crew_completed,
        user_id:% = auth_user.user_id;
        "Adding new longwall chainage to a block"
    );

    let add_longwall_chainage_request: AddLongwallChainageRequest = match json.0.try_into() {
        Ok(json) => json,
        Err(_) => return HttpResponse::BadRequest().finish(),
    };

    match insert_new_chainage(&db_pool, *block_id, &add_longwall_chainage_request).await {
        Ok(new_chainage) => {
            collab::emit(
                &hub,
                "chainage",
                "created",
                Some(*block_id),
                Some(new_chainage.id),
                Some(auth_user.user_id),
                Some(format!("{} m segment", new_chainage.length_metres)),
            );
            let location_uri = format!(
                "/api/blocks/{}/chainages/{}",
                new_chainage.block_id, new_chainage.id
            );

            HttpResponse::Created()
                .append_header(("Location", location_uri))
                .json(new_chainage)
        }
        Err(e) => {
            log::error!("Failed to add new longwall chainage: {:?}", e);
            HttpResponse::InternalServerError().finish()
        }
    }
}

pub async fn insert_new_chainage(
    pool: &PgPool,
    block_id: Uuid,
    new_chainage: &AddLongwallChainageRequest,
) -> Result<LongwallChainage, sqlx::Error> {
    log::info!("Saving new longwall chainage details to the database");
    let new_chainage = sqlx::query_as!(
        LongwallChainage,
        r#"
            insert into longwall_chainages (id, block_id, crew_completed, length_metres, starting_position_metres, created_at, updated_at)
            values ($1, $2, $3, $4, $5, $6, $7) returning *
        "#,
        Uuid::new_v4(),
        block_id,
        new_chainage.crew_completed,
        new_chainage.length_metres,
        new_chainage.starting_position_metres,
        Utc::now(),
        Utc::now()
    )
    .fetch_one(pool)
    .await
    .map_err(|e| {
        log::error!("Failed to execute query: {:?}", e);
        e
    })?;
    Ok(new_chainage)
}

#[get("/blocks/{block_id}/chainages/{id}")]
pub async fn get(
    path: web::Path<(Uuid, Uuid)>,
    auth_user: AuthUser,
    db_pool: web::Data<PgPool>,
) -> impl Responder {
    log::info!(
        block_id:% = path.0,
        id:% = path.1,
        user_id:% = auth_user.user_id;
        "Retrieving a longwall chainage from a block by id"
    );

    let (block_id, id) = path.into_inner();
    match get_a_chainage(&db_pool, block_id, id).await {
        Ok(chainage) => HttpResponse::Ok().json(chainage),
        Err(e) => {
            log::error!("Failed to get chainage: {:?}", e);
            HttpResponse::NotFound().finish()
        }
    }
}

pub async fn get_a_chainage(
    pool: &PgPool,
    block_id: Uuid,
    id: Uuid,
) -> Result<LongwallChainage, sqlx::Error> {
    log::info!("Getting a chainage from the database");

    let chainage = sqlx::query_as!(
        LongwallChainage,
        "select id, block_id, crew_completed, length_metres, starting_position_metres, created_at, updated_at \
        from longwall_chainages \
        where block_id = $1 and id = $2",
        block_id,
        id
    )
    .fetch_one(pool)
    .await?;

    Ok(chainage)
}

#[get("/blocks/{block_id}/chainages")]
pub async fn list(
    block_id: web::Path<Uuid>,
    auth_user: AuthUser,
    db_pool: web::Data<PgPool>,
) -> impl Responder {
    log::info!(
        block_id:% = block_id,
        user_id:% = auth_user.user_id;
        "Listing all longwall chainages from a block"
    );

    match get_all_chainages(&db_pool, *block_id).await {
        Ok(chainages) => HttpResponse::Ok().json(chainages),
        Err(e) => {
            log::error!("Failed to list chainages: {:?}", e);
            HttpResponse::InternalServerError().finish()
        }
    }
}

pub async fn get_all_chainages(
    pool: &PgPool,
    block_id: Uuid,
) -> Result<Vec<LongwallChainage>, sqlx::Error> {
    log::info!("Getting all chainages from the database");

    let chainages = sqlx::query_as!(
        LongwallChainage,
        "select id, block_id, crew_completed, length_metres, starting_position_metres, created_at, updated_at from longwall_chainages where block_id = $1",
        block_id
    )
    .fetch_all(pool)
    .await?;

    Ok(chainages)
}

#[delete("/blocks/{block_id}/chainages/{id}")]
pub async fn remove(
    path: web::Path<(Uuid, Uuid)>,
    auth_user: AuthUser,
    db_pool: web::Data<PgPool>,
    hub: web::Data<CollabHubHandle>,
) -> impl Responder {
    log::info!(
        block_id:% = path.0,
        id:% = path.1,
        user_id:% = auth_user.user_id;
        "Removing a longwall chainage from a block"
    );
    let (block_id, id) = path.into_inner();
    match delete_chainage(&db_pool, id).await {
        Ok(1..) => {
            collab::emit(
                &hub,
                "chainage",
                "deleted",
                Some(block_id),
                Some(id),
                Some(auth_user.user_id),
                None,
            );
            HttpResponse::NoContent().finish()
        }
        Ok(0) => HttpResponse::NotFound().finish(),
        Err(e) => {
            log::error!("Failed to delete chainage: {:?}", e);
            HttpResponse::InternalServerError().finish()
        }
    }
}

pub async fn delete_chainage(pool: &PgPool, id: Uuid) -> Result<u64, sqlx::Error> {
    log::info!("Deleting a chainage from the database");
    let count = sqlx::query!("delete from longwall_chainages where id = $1", id)
        .execute(pool)
        .await?
        .rows_affected();

    Ok(count)
}

#[patch("/blocks/{block_id}/chainages/{id}")]
pub async fn update(
    path: web::Path<(Uuid, Uuid)>,
    auth_user: AuthUser,
    updated_chainage: web::Json<UpdateLongwallChainageRequest>,
    db_pool: web::Data<PgPool>,
    hub: web::Data<CollabHubHandle>,
) -> impl Responder {
    log::info!(
        block_id:% = path.0,
        id:% = path.1,
        user_id:% = auth_user.user_id,
        chainage_crew_completed:? = updated_chainage.crew_completed,
        chainage_starting_position_metres = updated_chainage.starting_position_metres,
        chainage_length_metres = updated_chainage.length_metres;
        "Updating a longwall chainage for a block"
    );

    let (block_id, id) = path.into_inner();
    let updated_chainage = updated_chainage.into_inner();
    match update_chainage(block_id, id, updated_chainage, &db_pool).await {
        Ok(chainage) => {
            collab::emit(
                &hub,
                "chainage",
                "updated",
                Some(block_id),
                Some(id),
                Some(auth_user.user_id),
                None,
            );
            HttpResponse::Ok().json(chainage)
        }
        Err(e) => {
            log::error!("Failed to update block: {:?}", e);
            HttpResponse::InternalServerError().finish()
        }
    }
}

pub async fn update_chainage(
    block_id: Uuid,
    id: Uuid,
    updated_chainage: UpdateLongwallChainageRequest,
    pool: &PgPool,
) -> Result<LongwallChainage, sqlx::Error> {
    log::info!("Updating longwall chainage details in the database");

    let block = sqlx::query_as!(
        LongwallChainage,
        // This is how we do optional updates of fields without needing a separate query for each.
        r#"
            update longwall_chainages
            set crew_completed = coalesce($1, longwall_chainages.crew_completed),
                length_metres = coalesce($2, longwall_chainages.length_metres),
                starting_position_metres = coalesce($3, longwall_chainages.starting_position_metres),
                updated_at = $4
                    where block_id = $5 and id = $6
            returning *
        "#,
        updated_chainage.crew_completed,
        updated_chainage.length_metres,
        updated_chainage.starting_position_metres,
        Utc::now(),
        block_id,
        id
    )
    .fetch_one(pool)
    .await?;
    Ok(block)
}
