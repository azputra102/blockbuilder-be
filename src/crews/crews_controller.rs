use crate::crews::domain::{CreateCrewRequest, Crew, UpdateCrewRequest};
use crate::users::extractor::AuthUser;
use actix_web::web::Json;
use actix_web::{HttpResponse, Responder, delete, get, patch, post, web};
use chrono::Utc;
use sqlx::PgPool;
use uuid::Uuid;

#[post("/crews")]
pub async fn create_crew(
    create_crew_request: Json<CreateCrewRequest>,
    auth_user: AuthUser,
    db_pool: web::Data<PgPool>,
) -> impl Responder {
    log::info!(
        crew_name:% = create_crew_request.name,
        crew_colour:% = create_crew_request.colour,
        user_id:% = auth_user.user_id;
        "Creating a new crew"
    );

    match insert_new_crew(&db_pool, &create_crew_request.into_inner()).await {
        Ok(new_crew) => {
            log::info!("New crew details have been saved");
            let location_uri = format!("/api/crews/{}", new_crew.id);

            HttpResponse::Created()
                .append_header(("Location", location_uri))
                .json(new_crew)
        }
        Err(e) => {
            log::error!("Failed to create crew: {:?}", e);
            if is_unique_violation(&e) {
                HttpResponse::Conflict().json(serde_json::json!({
                    "error": "A crew with that name already exists"
                }))
            } else {
                HttpResponse::InternalServerError().json(serde_json::json!({
                    "error": "Failed to create crew"
                }))
            }
        }
    }
}

fn is_unique_violation(e: &sqlx::Error) -> bool {
    match e {
        sqlx::Error::Database(db) => db.code().as_deref() == Some("23505"),
        _ => false,
    }
}

pub async fn insert_new_crew(
    pool: &PgPool,
    new_crew: &CreateCrewRequest,
) -> Result<Crew, sqlx::Error> {
    log::info!("Saving new crew details to the database");

    let new_crew = sqlx::query_as!(
        Crew,
        r#"
            insert into crews (id, name, colour, created_at, updated_at)
            values ($1, $2, $3, $4, $5) returning *
        "#,
        Uuid::new_v4(),
        new_crew.name,
        new_crew.colour,
        Utc::now(),
        Utc::now()
    )
    .fetch_one(pool)
    .await
    .map_err(|e| {
        log::error!("Failed to execute query: {:?}", e);
        e
    })?;
    Ok(new_crew)
}

#[get("/crews/{id}")]
pub async fn get(
    id: web::Path<Uuid>,
    auth_user: AuthUser,
    db_pool: web::Data<PgPool>,
) -> impl Responder {
    log::info!(
        crew_id:% = *id,
        user_id:% = auth_user.user_id;
        "Getting crew details by id"
    );

    match get_crew(&db_pool, *id).await {
        Ok(crew) => HttpResponse::Ok().json(crew),
        Err(e) => {
            log::error!("Failed to get crew: {:?}", e);
            HttpResponse::NotFound().finish()
        }
    }
}

pub async fn get_crew(pool: &PgPool, id: Uuid) -> Result<Crew, sqlx::Error> {
    log::info!("Getting a crew's details from the database");

    let crew = sqlx::query_as!(
        Crew,
        "select id, name, colour, created_at, updated_at from crews where id = $1",
        id
    )
    .fetch_one(pool)
    .await?;

    Ok(crew)
}

#[get("/crews")]
pub async fn list(auth_user: AuthUser, db_pool: web::Data<PgPool>) -> impl Responder {
    log::info!(
        user_id:% = auth_user.user_id;
        "Listing all crews"
    );

    match get_all_crews(&db_pool).await {
        Ok(crews) => HttpResponse::Ok().json(crews),
        Err(e) => {
            log::error!("Failed to list crews: {:?}", e);
            HttpResponse::InternalServerError().finish()
        }
    }
}

pub async fn get_all_crews(pool: &PgPool) -> Result<Vec<Crew>, sqlx::Error> {
    log::info!("Getting all crews from the database");

    let crews = sqlx::query_as!(
        Crew,
        "select id, name, colour, created_at, updated_at from crews"
    )
    .fetch_all(pool)
    .await?;

    Ok(crews)
}

#[delete("/crews/{id}")]
pub async fn remove(
    id: web::Path<Uuid>,
    auth_user: AuthUser,
    db_pool: web::Data<PgPool>,
) -> impl Responder {
    log::info!(
        crew_id:% = *id,
        user_id:% = auth_user.user_id;
        "Removing a crew by id"
    );

    match delete_crew(&db_pool, *id).await {
        Ok(1..) => HttpResponse::NoContent().finish(),
        Ok(0) => HttpResponse::NotFound().finish(),
        Err(e) => {
            log::error!("Failed to delete crew: {:?}", e);
            HttpResponse::InternalServerError().finish()
        }
    }
}

pub async fn delete_crew(pool: &PgPool, id: Uuid) -> Result<u64, sqlx::Error> {
    log::info!("Deleting a crew from the database");

    let count = sqlx::query!("delete from crews where id = $1", id)
        .execute(pool)
        .await?
        .rows_affected();

    Ok(count)
}

#[patch("/crews/{id}")]
pub async fn update(
    id: web::Path<Uuid>,
    Json(updated_crew): web::Json<UpdateCrewRequest>,
    auth_user: AuthUser,
    db_pool: web::Data<PgPool>,
) -> impl Responder {
    log::info!(
        crew_id:% = id,
        crew_name:? = updated_crew.name,
        crew_colour:? = updated_crew.colour,
        user_id:% = auth_user.user_id;
        "Updating a crew by id"
    );

    match update_crew(*id, updated_crew, &db_pool).await {
        Ok(crew) => HttpResponse::Ok().json(crew),
        Err(e) => {
            log::error!("Failed to update crew: {:?}", e);
            HttpResponse::InternalServerError().finish()
        }
    }
}

pub async fn update_crew(
    id: Uuid,
    updated_crew: UpdateCrewRequest,
    pool: &PgPool,
) -> Result<Crew, sqlx::Error> {
    log::info!("Updating crew details in the database");
    let crew = sqlx::query_as!(
        Crew,
        // This is how we do optional updates of fields without needing a separate query for each.
        r#"
            update crews
            set name = coalesce($1, crews.name),
                colour = coalesce($2, crews.colour)
            where id = $3
            returning *
        "#,
        updated_crew.name,
        updated_crew.colour,
        id
    )
    .fetch_one(pool)
    .await?;
    Ok(crew)
}
