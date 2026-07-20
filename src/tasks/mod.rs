use actix_web::{HttpResponse, Responder, delete, get, patch, post, web};
use chrono::{DateTime, Utc};
use opentelemetry::global;
use sqlx::PgPool;
use uuid::Uuid;

use crate::collab::{self, CollabHubHandle};
use crate::users::extractor::AuthUser;

pub struct CreateNewTaskRequest {
    pub name: String,
    pub detail: String,
    pub warning_distance_metres: i32,
    pub alarm_distance_metres: i32,
    pub position_x_metres: i32,
    pub position_y_metres: i32,
}

#[derive(serde::Deserialize)]
pub struct UpdateTaskRequest {
    pub name: Option<String>,
    pub detail: Option<String>,
    pub warning_distance_metres: Option<i32>,
    pub alarm_distance_metres: Option<i32>,
    pub is_complete: Option<bool>,
    pub crew_completed: Option<Uuid>,
    pub position_x_metres: Option<i32>,
    pub position_y_metres: Option<i32>,
}

#[derive(serde::Serialize)]
pub struct Task {
    pub id: Uuid,
    pub block_id: Uuid,
    pub name: String,
    pub detail: String,
    pub warning_distance_metres: i32,
    pub alarm_distance_metres: i32,
    pub position_x_metres: i32,
    pub position_y_metres: i32,
    pub is_complete: bool,
    pub crew_completed: Option<Uuid>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(serde::Serialize)]
pub struct TaskWithCrewInformation {
    pub task_id: Uuid,
    pub block_id: Uuid,
    pub name: String,
    pub detail: String,
    pub warning_distance_metres: i32,
    pub alarm_distance_metres: i32,
    pub position_x_metres: i32,
    pub position_y_metres: i32,
    pub is_complete: bool,
    pub crew_completed: Option<Uuid>,
    pub crew_completed_name: Option<String>,
    pub crew_completed_colour: Option<String>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(serde::Deserialize)]
struct CreateJsonData {
    name: String,
    detail: String,
    warning_distance_metres: i32,
    alarm_distance_metres: i32,
    position_x_metres: i32,
    position_y_metres: i32,
}

impl TryFrom<CreateJsonData> for CreateNewTaskRequest {
    type Error = String;

    fn try_from(value: CreateJsonData) -> Result<Self, Self::Error> {
        let name = value.name;
        let detail = value.detail;
        let warning_distance_metres = value.warning_distance_metres;
        let alarm_distance_metres = value.alarm_distance_metres;
        let position_x_metres = value.position_x_metres;
        let position_y_metres = value.position_y_metres;

        Ok(Self {
            name,
            detail,
            warning_distance_metres,
            alarm_distance_metres,
            position_x_metres,
            position_y_metres,
        })
    }
}

#[post("/blocks/{block_id}/tasks")]
async fn create(
    block_id: web::Path<Uuid>,
    json: web::Json<CreateJsonData>,
    auth_user: AuthUser,
    db_pool: web::Data<PgPool>,
    hub: web::Data<CollabHubHandle>,
) -> impl Responder {
    log::info!(
        block_id:% = block_id,
        task_name:% = json.name,
        task_detail:% = json.detail,
        warning_distance_metres:% = json.warning_distance_metres,
        alarm_distance_metres:% = json.alarm_distance_metres,
        position_x_metres:% = json.position_x_metres,
        position_y_metres:% = json.position_y_metres,
        user_id:% = auth_user.user_id;
        "Creating new task for a block");

    let new_task_request = match json.0.try_into() {
        Ok(json) => json,
        Err(_) => return HttpResponse::BadRequest().finish(),
    };

    match insert_new_task(&db_pool, &block_id, &new_task_request).await {
        Ok(new_task) => {
            log::info!("New task details have been saved");
            collab::emit(
                &hub,
                "task",
                "created",
                Some(*block_id),
                Some(new_task.id),
                Some(auth_user.user_id),
                Some(new_task.name.clone()),
            );

            let location_uri = format!("/api/tasks/{}", new_task.id);

            HttpResponse::Created()
                .append_header(("Location", location_uri))
                .json(new_task)
        }
        Err(_e) => HttpResponse::InternalServerError().finish(),
    }
}

pub async fn insert_new_task(
    pool: &PgPool,
    block_id: &Uuid,
    new_task: &CreateNewTaskRequest,
) -> Result<Task, sqlx::Error> {
    log::info!("Saving new task details to the database");
    let new_task = sqlx::query_as!(
        Task,
        r#"
        INSERT INTO tasks (id, block_id, name, detail, is_complete, warning_distance_metres, alarm_distance_metres, position_x_metres, position_y_metres, updated_at, created_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
        RETURNING id, block_id, name, detail, warning_distance_metres, alarm_distance_metres, position_x_metres, position_y_metres, is_complete, crew_completed, created_at, updated_at
        "#,
        Uuid::new_v4(),
        block_id,
        new_task.name,
        new_task.detail,
        false,
        new_task.warning_distance_metres,
        new_task.alarm_distance_metres,
        new_task.position_x_metres,
        new_task.position_y_metres,
        Utc::now(),
        Utc::now()
    )
    .fetch_one(pool)
    .await
    .map_err(|e| {
        log::error!("Failed to execute query: {:?}", e);
        e
    })?;
    Ok(new_task)
}

#[get("/blocks/{block_id}/tasks/{id}")]
pub async fn get(
    path: web::Path<(Uuid, Uuid)>,
    auth_user: AuthUser,
    db_pool: web::Data<PgPool>,
) -> impl Responder {
    log::info!(
        block_id:% = path.0,
        task_id:% = path.1,
        user_id:% = auth_user.user_id;
        "Getting a task's details for a block"
    );

    let (block_id, id) = path.into_inner();

    match get_task(&db_pool, &block_id, &id).await {
        Ok(new_task) => {
            let location_uri = format!("/api/blocks/{}/tasks/{}", new_task.block_id, new_task.id);

            HttpResponse::Created()
                .append_header(("Location", location_uri))
                .json(new_task)
        }
        Err(e) => {
            log::error!("Failed to get task: {:?}", e);
            HttpResponse::NotFound().finish()
        }
    }
}

pub async fn get_task(pool: &PgPool, block_id: &Uuid, id: &Uuid) -> Result<Task, sqlx::Error> {
    log::info!("Getting a task's details from the database");
    let task = sqlx::query_as!(
        Task,
        r#"
        SELECT id, block_id, name, detail, warning_distance_metres, alarm_distance_metres, position_x_metres, 
            position_y_metres, is_complete, crew_completed, created_at, updated_at 
        FROM tasks 
        WHERE block_id = $1 AND id = $2
        "#,
        block_id,
        id
    )
    .fetch_one(pool)
    .await?;
    Ok(task)
}

#[get("/blocks/{block_id}/tasks")]
pub async fn list(
    block_id: web::Path<Uuid>,
    auth_user: AuthUser,
    db_pool: web::Data<PgPool>,
) -> impl Responder {
    log::info!(
        block_id:% = block_id,
        user_id:% = auth_user.user_id;
        "Listing all tasks with crew information for a block"
    );

    match get_all_tasks_with_crew_information(&db_pool, &block_id).await {
        Ok(tasks) => HttpResponse::Ok().json(tasks),
        Err(e) => {
            log::error!("Failed to list tasks: {:?}", e);
            HttpResponse::InternalServerError().finish()
        }
    }
}

pub async fn get_all_tasks_with_crew_information(
    pool: &PgPool,
    block_id: &Uuid,
) -> Result<Vec<TaskWithCrewInformation>, sqlx::Error> {
    log::info!("Getting all tasks with crew information for a block from the database");

    // Create a meter
    let meter = global::meter("get_tasks_time_meter");
    let processing_time = meter.f64_histogram("get_tasks_time").build();
    let start_time = std::time::Instant::now();

    let tasks = sqlx::query_as!(
        TaskWithCrewInformation,
        r#"
        SELECT 
            t.id AS task_id,
            t.block_id,
            t.name,
            t.detail,
            t.warning_distance_metres,
            t.alarm_distance_metres,
            t.position_x_metres,
            t.position_y_metres,
            t.is_complete,
            t.crew_completed,
            c.name AS "crew_completed_name?",
            c.colour AS "crew_completed_colour?",
            t.created_at,
            t.updated_at
        FROM tasks t
        LEFT JOIN crews c ON t.crew_completed = c.id
        WHERE t.block_id = $1
        "#,
        block_id
    )
    .fetch_all(pool)
    .await?;

    // Record the processing time
    processing_time.record(start_time.elapsed().as_secs_f64(), &[]);
    Ok(tasks)
}

#[patch("/blocks/{block_id}/tasks/{id}")]
pub async fn update(
    path: web::Path<(Uuid, Uuid)>,
    json: web::Json<UpdateTaskRequest>,
    auth_user: AuthUser,
    db_pool: web::Data<PgPool>,
    hub: web::Data<CollabHubHandle>,
) -> impl Responder {
    log::info!(
        block_id:% = path.0,
        task_id:% = path.1,
        user_id:% = auth_user.user_id;
        "Updating a task for a block"
    );
    let (block_id, id) = path.into_inner();

    match update_task(&db_pool, &block_id, &id, &json).await {
        Ok(updated_task) => {
            collab::emit(
                &hub,
                "task",
                "updated",
                Some(block_id),
                Some(id),
                Some(auth_user.user_id),
                Some(updated_task.name.clone()),
            );
            HttpResponse::Ok().json(updated_task)
        }
        Err(e) => {
            log::error!("Failed to update task: {:?}", e);
            HttpResponse::InternalServerError().finish()
        }
    }
}

pub async fn update_task(
    pool: &PgPool,
    block_id: &Uuid,
    id: &Uuid,
    update_request: &UpdateTaskRequest,
) -> Result<Task, sqlx::Error> {
    log::info!("Updating a task's details in the database");
    let updated_task = sqlx::query_as!(
        Task,
        r#"
        UPDATE tasks
        SET
            name = COALESCE($1, name),
            detail = COALESCE($2, detail),
            warning_distance_metres = COALESCE($3, warning_distance_metres),
            alarm_distance_metres = COALESCE($4, alarm_distance_metres),
            is_complete = COALESCE($5, is_complete),
            crew_completed = COALESCE($6, crew_completed),
            position_x_metres = COALESCE($7, position_x_metres),
            position_y_metres = COALESCE($8, position_y_metres),
            updated_at = $9
        WHERE block_id = $10 AND id = $11
        RETURNING id, block_id, name, detail, warning_distance_metres, alarm_distance_metres, position_x_metres, position_y_metres, is_complete, crew_completed, created_at, updated_at
        "#,
        update_request.name,
        update_request.detail,
        update_request.warning_distance_metres,
        update_request.alarm_distance_metres,
        update_request.is_complete,
        update_request.crew_completed,
        update_request.position_x_metres,
        update_request.position_y_metres,
        Utc::now(),
        block_id,
        id
    )
    .fetch_one(pool)
    .await?;
    Ok(updated_task)
}

#[delete("/blocks/{block_id}/tasks/{id}")]
pub async fn delete(
    path: web::Path<(Uuid, Uuid)>,
    auth_user: AuthUser,
    db_pool: web::Data<PgPool>,
    hub: web::Data<CollabHubHandle>,
) -> impl Responder {
    log::info!(
        block_id:% = path.0,
        task_id:% = path.1,
        user_id:% = auth_user.user_id;
        "Deleting a task for a block"
    );

    let (block_id, id) = path.into_inner();
    match delete_task(&db_pool, &block_id, &id).await {
        Ok(1..) => {
            collab::emit(
                &hub,
                "task",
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
            log::error!("Failed to delete task: {:?}", e);
            HttpResponse::InternalServerError().finish()
        }
    }
}

pub async fn delete_task(pool: &PgPool, block_id: &Uuid, id: &Uuid) -> Result<u64, sqlx::Error> {
    log::info!("Deleting a task from the database");
    let count = sqlx::query!(
        "DELETE FROM tasks WHERE block_id = $1 AND id = $2",
        block_id,
        id
    )
    .execute(pool)
    .await?
    .rows_affected();
    Ok(count)
}
