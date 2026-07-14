use actix_web::{HttpResponse, Responder, delete, get, post, put, web};
use chrono::Utc;
use sqlx::PgPool;
use uuid::Uuid;

use crate::{
    task_templates::{
        NewTaskTemplate, TaskTemplate, TaskTemplateDetail, TaskTemplateDistance, TaskTemplateName,
        TaskTemplateWorkgroup,
    },
    users::extractor::AuthUser,
};

#[derive(serde::Deserialize)]
pub struct JsonData {
    name: String,
    detail: String,
    warning_distance_metres: i32,
    alarm_distance_metres: i32,
    workgroup: String,
}

impl TryFrom<JsonData> for NewTaskTemplate {
    type Error = String;

    fn try_from(value: JsonData) -> Result<Self, Self::Error> {
        let name = TaskTemplateName::parse(value.name)?;
        let detail = TaskTemplateDetail::parse(value.detail)?;
        let warning_distance_metres = TaskTemplateDistance::parse(value.warning_distance_metres)?;
        let alarm_distance_metres = TaskTemplateDistance::parse(value.alarm_distance_metres)?;
        let workgroup = TaskTemplateWorkgroup::parse(value.workgroup)?;
        Ok(Self {
            name,
            detail,
            warning_distance_metres,
            alarm_distance_metres,
            workgroup,
        })
    }
}

#[post("/task_templates")]
pub async fn create(
    json: web::Json<JsonData>,
    auth_user: AuthUser,
    db_pool: web::Data<PgPool>,
) -> impl Responder {
    log::info!(
        template_name:% = json.name,
        template_detail:% = json.detail,
        template_warning_distance:% = json.warning_distance_metres,
        template_alarm_distance:% = json.alarm_distance_metres,
        template_workgroup:% = json.workgroup,
        user_id:% = auth_user.user_id;
        "Creating new task template"
    );

    let new_task_template = match json.0.try_into() {
        Ok(json) => json,
        Err(_) => return HttpResponse::BadRequest().finish(),
    };

    match insert_task_template(&db_pool, &new_task_template).await {
        Ok(_) => {
            log::info!("New task template details have been saved");
            HttpResponse::Created().finish()
        }
        Err(_e) => HttpResponse::InternalServerError().finish(),
    }
}

pub async fn insert_task_template(
    pool: &PgPool,
    new_task_template: &NewTaskTemplate,
) -> Result<(), sqlx::Error> {
    log::info!("Saving new task template to database");
    sqlx::query!(
        r#"
            insert into task_templates (id, name, detail, warning_distance_metres, alarm_distance_metres, workgroup, created_at, updated_at)
            values ($1, $2, $3, $4, $5, $6, $7, $8)
        "#,
        Uuid::new_v4(),
        new_task_template.name.as_ref(),
        new_task_template.detail.as_ref(),
        new_task_template.warning_distance_metres.as_ref(),
        new_task_template.alarm_distance_metres.as_ref(),
        new_task_template.workgroup.as_ref(),
        Utc::now(),
        Utc::now(),
    )
    .execute(pool)
    .await
    .map_err(|e| {
        log::error!("Failed to execute query: {:?}", e);
        e
    })?;
    Ok(())
}

#[get("/task_templates/{id}")]
pub async fn get(
    id: web::Path<Uuid>,
    auth_user: AuthUser,
    pool: web::Data<PgPool>,
) -> impl Responder {
    log::info!(
        template_id:% = id,
        user_id:% = auth_user.user_id;
        "Getting a task template by id"
    );

    let id = id.into_inner();
    match get_task_template_by_id(&pool, id).await {
        Ok(template) => HttpResponse::Ok().json(template),
        Err(e) => {
            log::error!("Failed to get task template: {:?}", e);
            HttpResponse::NotFound().finish()
        }
    }
}

pub async fn get_task_template_by_id(pool: &PgPool, id: Uuid) -> Result<TaskTemplate, sqlx::Error> {
    log::info!("Getting task template from database by id");
    let template = sqlx::query_as!(
        TaskTemplate,
        r#"
        select id, name, detail, warning_distance_metres, alarm_distance_metres, workgroup, created_at, updated_at
        from task_templates
        where id = $1
        "#,
        id,
    )
    .fetch_one(pool)
    .await?;

    Ok(template)
}

#[get("/task_templates")]
pub async fn list(auth_user: AuthUser, pool: web::Data<PgPool>) -> impl Responder {
    log::info!(
        user_id:% = auth_user.user_id;
        "Getting all task templates"
    );
    match get_all_task_templates(&pool).await {
        Ok(templates) => HttpResponse::Ok().json(templates),
        Err(e) => {
            log::error!("Failed to get task templates: {:?}", e);
            HttpResponse::InternalServerError().finish()
        }
    }
}

pub async fn get_all_task_templates(pool: &PgPool) -> Result<Vec<TaskTemplate>, sqlx::Error> {
    log::info!("Getting all task templates from database");
    let templates = sqlx::query_as!(
        TaskTemplate,
        r#"
        select id, name, detail, warning_distance_metres, alarm_distance_metres, workgroup, created_at, updated_at
        from task_templates
        "#,
    )
    .fetch_all(pool)
    .await?;

    Ok(templates)
}

#[put("/task_templates/{id}")]
pub async fn update(
    id: web::Path<Uuid>,
    json: web::Json<JsonData>,
    auth_user: AuthUser,
    db_pool: web::Data<PgPool>,
) -> impl Responder {
    log::info!(
        template_id:% = id,
        template_name:% = json.name,
        template_detail:% = json.detail,
        template_warning_distance_metres:% = json.warning_distance_metres,
        template_alarm_distance_metres:% = json.alarm_distance_metres,
        template_workgroup:% = json.workgroup,
        user_id:% = auth_user.user_id;
        "Updating task template details"
    );

    let id = id.into_inner();
    let updated_task_template = match json.0.try_into() {
        Ok(json) => json,
        Err(_) => return HttpResponse::BadRequest().finish(),
    };

    match update_task_template(&db_pool, id, &updated_task_template).await {
        Ok(_) => {
            log::info!("Task template details have been updated");
            HttpResponse::Ok().finish()
        }
        Err(_e) => HttpResponse::InternalServerError().finish(),
    }
}

pub async fn update_task_template(
    pool: &PgPool,
    id: Uuid,
    updated_task_template: &NewTaskTemplate,
) -> Result<(), sqlx::Error> {
    log::info!("Updating task template details in database");
    sqlx::query!(
        r#"
            update task_templates
            set name = $1,
                detail = $2,
                warning_distance_metres = $3,
                alarm_distance_metres = $4,
                workgroup = $5,
                updated_at = $6
            where id = $7
        "#,
        updated_task_template.name.as_ref(),
        updated_task_template.detail.as_ref(),
        updated_task_template.warning_distance_metres.as_ref(),
        updated_task_template.alarm_distance_metres.as_ref(),
        updated_task_template.workgroup.as_ref(),
        Utc::now(),
        id,
    )
    .execute(pool)
    .await
    .map_err(|e| {
        log::error!("Failed to execute query: {:?}", e);
        e
    })?;
    Ok(())
}

#[delete("/task_templates/{id}")]
pub async fn remove(
    id: web::Path<Uuid>,
    auth_user: AuthUser,
    db_pool: web::Data<PgPool>,
) -> impl Responder {
    log::info!(
        template_id:% = id,
        user_id:% = auth_user.user_id;
        "Removing a task template by id"
    );
    let id = id.into_inner();

    match delete_task_template(&db_pool, id).await {
        Ok(1..) => HttpResponse::NoContent().finish(),
        Ok(0) => HttpResponse::NotFound().finish(),
        Err(e) => {
            log::error!("Failed to delete task template: {:?}", e);
            HttpResponse::InternalServerError().finish()
        }
    }
}

pub async fn delete_task_template(pool: &PgPool, id: Uuid) -> Result<u64, sqlx::Error> {
    log::info!("Deleting task template from database");
    let rows_affected = sqlx::query!(
        r#"
            delete from task_templates
            where id = $1
        "#,
        id,
    )
    .execute(pool)
    .await
    .map_err(|e| {
        log::error!("Failed to execute query: {:?}", e);
        e
    })?
    .rows_affected();

    Ok(rows_affected)
}
