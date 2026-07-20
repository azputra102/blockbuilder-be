use crate::blocks::domain::block_length::BlockLength;
use crate::blocks::domain::block_title::BlockTitle;
use crate::blocks::domain::update_block_request::UpdateBlockRequest;
use crate::blocks::{Block, BlockStatus, SetupNewBlockRequest};
use crate::users::extractor::AuthUser;
use actix_web::http::header::HeaderValue;
use actix_web::http::{StatusCode, header};
use actix_web::{HttpResponse, Responder, ResponseError, delete, get, patch, post, web};
use anyhow::Context;
use chrono::Utc;
use sqlx::PgPool;
use uuid::Uuid;

#[derive(thiserror::Error)]
pub enum SetupError {
    #[error("{0}")]
    ValidationError(String),
    #[error("Authentication failed")]
    AuthError(#[source] anyhow::Error),
    #[error(transparent)]
    UnexpectedError(#[from] anyhow::Error),
}

impl std::fmt::Debug for SetupError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        error_chain_fmt(self, f)
    }
}

impl ResponseError for SetupError {
    fn error_response(&self) -> HttpResponse {
        match self {
            SetupError::ValidationError(_) => HttpResponse::new(StatusCode::BAD_REQUEST),
            SetupError::UnexpectedError(_) => HttpResponse::new(StatusCode::INTERNAL_SERVER_ERROR),
            SetupError::AuthError(_) => {
                let mut response = HttpResponse::new(StatusCode::UNAUTHORIZED);
                let header_value = HeaderValue::from_str(r#"Basic realm="blocks""#).unwrap();
                response
                    .headers_mut()
                    .insert(header::WWW_AUTHENTICATE, header_value);
                response
            }
        }
    }
}

#[derive(serde::Deserialize)]
struct SetupJsonData {
    title: String,
    total_length_metres: i32,
    /// Optional: "top" (default) or "bottom" — which side is maingate
    mg_side: Option<String>,
}

fn parse_mg_side(raw: Option<String>) -> Result<String, String> {
    let s = raw
        .unwrap_or_else(|| "top".into())
        .trim()
        .to_lowercase();
    match s.as_str() {
        "top" | "bottom" => Ok(s),
        "mg_top" | "maingate_top" => Ok("top".into()),
        "mg_bottom" | "maingate_bottom" => Ok("bottom".into()),
        _ => Err("mg_side must be 'top' or 'bottom'".into()),
    }
}

impl TryFrom<SetupJsonData> for SetupNewBlockRequest {
    type Error = String;

    fn try_from(value: SetupJsonData) -> Result<Self, Self::Error> {
        let title = BlockTitle::parse(value.title)?;
        let total_length_metres = BlockLength::parse(value.total_length_metres)?;
        let mg_side = parse_mg_side(value.mg_side)?;

        Ok(Self {
            title,
            total_length_metres,
            mg_side,
        })
    }
}

#[post("/blocks")]
pub async fn setup(
    json: web::Json<SetupJsonData>,
    db_pool: web::Data<PgPool>,
    auth_user: AuthUser,
    // request: HttpRequest,
) -> Result<HttpResponse, SetupError> {
    log::info!(
        block_title:% = json.title,
        block_total_length_metres:% = json.total_length_metres,
        user_id:% = auth_user.user_id;
        "Setting up new block"
    );

    let new_block_request = json.0.try_into().map_err(SetupError::ValidationError)?;
    let new_block = insert_new_block(&db_pool, &new_block_request)
        .await
        .context("Failed to store new block in the database.")?;

    log::info!("New block details have been saved");
    let location_uri = format!("/api/blocks/{}", new_block.id);
    Ok(HttpResponse::Created()
        .append_header(("Location", location_uri))
        .json(new_block))
}

pub async fn insert_new_block(
    pool: &PgPool,
    new_block: &SetupNewBlockRequest,
) -> Result<Block, sqlx::Error> {
    log::info!("Saving new block details to the database");

    let new_block = sqlx::query_as!(
        Block,
        r#"
            insert into blocks (id, title, total_length_metres, status, current_chainage_metres, image_path, mg_side, created_at, updated_at)
            values ($1, $2, $3, $4, $5, $6, $7, $8, $9) returning *
        "#,
        Uuid::new_v4(),
        new_block.title.as_ref(),
        new_block.total_length_metres.as_ref(),
        BlockStatus::default().to_string(),
        0,
        "".to_string(),
        new_block.mg_side,
        Utc::now(),
        Utc::now()
    )
    .fetch_one(pool)
    .await?;
    Ok(new_block)
}

#[get("/blocks/{id}")]
pub async fn get(
    id: web::Path<Uuid>,
    db_pool: web::Data<PgPool>,
    auth_user: AuthUser,
) -> impl Responder {
    log::info!(
        block_id:% = id,
        user_id:% = auth_user.user_id;
        "Getting a blocks details"
    );

    match get_block(&db_pool, *id).await {
        Ok(block) => HttpResponse::Ok().json(block),
        Err(e) => {
            log::error!("Failed to get block: {:?}", e);
            HttpResponse::NotFound().finish()
        }
    }
}

pub async fn get_block(pool: &PgPool, id: Uuid) -> Result<Block, sqlx::Error> {
    log::info!("Getting a blocks details from the database");

    let block = sqlx::query_as!(
        Block,
        "select id, title, total_length_metres, status, current_chainage_metres, image_path, mg_side, created_at, updated_at from blocks where id = $1",
        id
    )
        .fetch_one(pool)
        .await?;

    Ok(block)
}

#[get("/blocks")]
pub async fn list(db_pool: web::Data<PgPool>, auth_user: AuthUser) -> impl Responder {
    log::info!(
        user_id:% = auth_user.user_id;
        "Listing all blocks"
    );

    match get_all_blocks(&db_pool).await {
        Ok(blocks) => HttpResponse::Ok().json(blocks),
        Err(e) => {
            log::error!("Failed to list blocks: {:?}", e);
            HttpResponse::InternalServerError().finish()
        }
    }
}

pub async fn get_all_blocks(pool: &PgPool) -> Result<Vec<Block>, sqlx::Error> {
    log::info!("Getting all blocks from the database");

    let blocks = sqlx::query_as!(
        Block,
        "select id, title, total_length_metres, status, current_chainage_metres, image_path, mg_side, created_at, updated_at from blocks"
    )
    .fetch_all(pool)
    .await?;

    Ok(blocks)
}

#[patch("/blocks/{id}")]
pub async fn update(
    id: web::Path<Uuid>,
    updated_block: web::Json<UpdateBlockRequest>,
    db_pool: web::Data<PgPool>,
    auth_user: AuthUser,
) -> impl Responder {
    log::info!(
        block_id:% = id,
        block_title:? = updated_block.title,
        block_total_length_metres:? = updated_block.total_length_metres,
        user_id:% = auth_user.user_id;
        "Updating a blocks details"
    );

    let updated_block = updated_block.into_inner();
    match update_block(*id, updated_block, &db_pool).await {
        Ok(block) => HttpResponse::Ok().json(block),
        Err(e) => {
            log::error!("Failed to update block: {:?}", e);
            HttpResponse::InternalServerError().finish()
        }
    }
}

pub async fn update_block(
    id: Uuid,
    updated_block: UpdateBlockRequest,
    pool: &PgPool,
) -> Result<Block, sqlx::Error> {
    log::info!("Updating a blocks details in the database");

    let block_status = updated_block.status.map(|status| status.to_string());
    let mg_side = match updated_block.mg_side {
        Some(ref s) => Some(parse_mg_side(Some(s.clone())).map_err(|e| {
            sqlx::Error::Protocol(e.into())
        })?),
        None => None,
    };

    let block = sqlx::query_as!(
        Block,
        // This is how we do optional updates of fields without needing a separate query for each.
        r#"
            update blocks
            set title = coalesce($1, blocks.title),
                total_length_metres = coalesce($2, blocks.total_length_metres),
                status = coalesce($3, blocks.status),
                current_chainage_metres = coalesce($4, blocks.current_chainage_metres),
                mg_side = coalesce($5, blocks.mg_side),
                updated_at = $6
            where id = $7
            returning *
        "#,
        updated_block.title,
        updated_block.total_length_metres,
        block_status,
        updated_block.current_chainage_metres,
        mg_side,
        Utc::now(),
        id
    )
    .fetch_one(pool)
    .await?;
    Ok(block)
}

#[delete("/blocks/{id}")]
pub async fn remove(
    id: web::Path<Uuid>,
    db_pool: web::Data<PgPool>,
    auth_user: AuthUser,
) -> impl Responder {
    log::info!(
        block_id:% = id,
        user_id:% = auth_user.user_id;
        "Removing a block"
    );

    match delete_block(&db_pool, *id).await {
        Ok(1..) => HttpResponse::NoContent().finish(),
        Ok(0) => HttpResponse::NotFound().finish(),
        Err(e) => {
            log::error!("Failed to delete block: {:?}", e);
            HttpResponse::InternalServerError().finish()
        }
    }
}

pub async fn delete_block(pool: &PgPool, id: Uuid) -> Result<u64, sqlx::Error> {
    log::info!("Deleting a block from the database");

    let count = sqlx::query!("delete from blocks where id = $1", id)
        .execute(pool)
        .await?
        .rows_affected();

    Ok(count)
}

pub struct StoreBlockError(sqlx::Error);

impl std::error::Error for StoreBlockError {
    fn source(&self) -> Option<&(dyn std::error::Error + 'static)> {
        Some(&self.0)
    }
}

impl std::fmt::Debug for StoreBlockError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        error_chain_fmt(self, f)
    }
}

impl std::fmt::Display for StoreBlockError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        write!(
            f,
            "A database error was encountered while \
            trying to store a new block"
        )
    }
}

fn error_chain_fmt(e: &dyn std::error::Error, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
    writeln!(f, "{}\n", e)?;
    let mut current = e.source();
    while let Some(cause) = current {
        writeln!(f, "Caused by:\n\t{}", cause)?;
        current = cause.source();
    }
    Ok(())
}
