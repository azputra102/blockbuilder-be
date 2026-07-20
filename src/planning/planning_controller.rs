use crate::collab::{self, CollabHubHandle};
use crate::planning::domain::{
    CreatePlanTaskRequest, EnsureWeekRequest, LockWeekRequest, PlanAuditEntry, PlanCell, PlanTask,
    PlanCellView, PlanWeek, PlanWeekView, SHIFTS, ShiftPackQuery, ShiftPackView, UpdateCellRequest,
    UpdatePlanTaskRequest, Window24hView,
};
use crate::users::extractor::AuthUser;
use actix_web::web::Json;
use actix_web::{HttpResponse, Responder, delete, get, patch, post, web};
use chrono::{Datelike, Duration, NaiveDate, Utc};
use serde_json::json;
use sqlx::PgPool;
use uuid::Uuid;

const WEEK_COLS: &str =
    "id, block_id, week_start, status, locked_at, locked_by, created_at, updated_at";
const CELL_COLS: &str =
    "id, week_id, day_of_week, shift, target_metres, manning_note, equipment_note, high_risk";
const TASK_COLS: &str =
    "id, cell_id, sort_order, title, sequence_task_id, chainage_from, chainage_to, notes";

async fn actor_name(pool: &PgPool, user_id: Uuid) -> String {
    sqlx::query_scalar::<_, String>(r#"select username from user_accounts where id = $1"#)
        .bind(user_id)
        .fetch_optional(pool)
        .await
        .ok()
        .flatten()
        .unwrap_or_else(|| "unknown".into())
}

fn monday_of(d: NaiveDate) -> NaiveDate {
    let wd = d.weekday();
    let offset = wd.num_days_from_monday() as i64;
    d - Duration::days(offset)
}

async fn audit(
    pool: &PgPool,
    block_id: Uuid,
    entity_type: &str,
    entity_id: Option<Uuid>,
    action: &str,
    actor_user_id: Option<Uuid>,
    actor_name: &str,
    before: Option<serde_json::Value>,
    after: Option<serde_json::Value>,
    note: Option<&str>,
) {
    let _ = sqlx::query(
        r#"insert into plan_audit_log
           (id, block_id, entity_type, entity_id, action, actor_user_id, actor_name,
            before_json, after_json, note, created_at)
           values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)"#,
    )
    .bind(Uuid::new_v4())
    .bind(block_id)
    .bind(entity_type)
    .bind(entity_id)
    .bind(action)
    .bind(actor_user_id)
    .bind(actor_name)
    .bind(before)
    .bind(after)
    .bind(note)
    .bind(Utc::now())
    .execute(pool)
    .await;
}

async fn touch_week_status_after_edit(
    pool: &PgPool,
    week: &PlanWeek,
    actor_user_id: Uuid,
    actor: &str,
) -> Result<PlanWeek, sqlx::Error> {
    if week.status == "locked" {
        let now = Utc::now();
        let updated = sqlx::query_as::<_, PlanWeek>(&format!(
            r#"update block_plan_weeks set status = 'changed_after_lock', updated_at = $1
               where id = $2 returning {WEEK_COLS}"#
        ))
        .bind(now)
        .bind(week.id)
        .fetch_one(pool)
        .await?;
        audit(
            pool,
            week.block_id,
            "lock",
            Some(week.id),
            "changed_after_lock",
            Some(actor_user_id),
            actor,
            Some(json!({"status": "locked"})),
            Some(json!({"status": "changed_after_lock"})),
            Some("edit after 24h/weekly lock"),
        )
        .await;
        return Ok(updated);
    }
    let now = Utc::now();
    sqlx::query_as::<_, PlanWeek>(&format!(
        r#"update block_plan_weeks set updated_at = $1 where id = $2 returning {WEEK_COLS}"#
    ))
    .bind(now)
    .bind(week.id)
    .fetch_one(pool)
    .await
}

async fn load_tasks(pool: &PgPool, cell_id: Uuid) -> Result<Vec<PlanTask>, sqlx::Error> {
    sqlx::query_as::<_, PlanTask>(&format!(
        "select {TASK_COLS} from block_plan_tasks where cell_id = $1 order by sort_order, title"
    ))
    .bind(cell_id)
    .fetch_all(pool)
    .await
}

async fn load_week_view(pool: &PgPool, week: PlanWeek) -> Result<PlanWeekView, sqlx::Error> {
    let cells = sqlx::query_as::<_, PlanCell>(&format!(
        "select {CELL_COLS} from block_plan_cells where week_id = $1
         order by day_of_week, case shift when 'DS' then 0 when 'AS' then 1 else 2 end"
    ))
    .bind(week.id)
    .fetch_all(pool)
    .await?;
    let mut cell_views = Vec::new();
    for cell in cells {
        let tasks = load_tasks(pool, cell.id).await?;
        cell_views.push(PlanCellView { cell, tasks });
    }
    Ok(PlanWeekView {
        week,
        cells: cell_views,
    })
}

async fn ensure_week_inner(
    pool: &PgPool,
    block_id: Uuid,
    week_start: NaiveDate,
    actor_user_id: Uuid,
    actor: &str,
) -> Result<PlanWeek, sqlx::Error> {
    if let Some(existing) = sqlx::query_as::<_, PlanWeek>(&format!(
        "select {WEEK_COLS} from block_plan_weeks where block_id = $1 and week_start = $2"
    ))
    .bind(block_id)
    .bind(week_start)
    .fetch_optional(pool)
    .await?
    {
        return Ok(existing);
    }

    let id = Uuid::new_v4();
    let now = Utc::now();
    let week = sqlx::query_as::<_, PlanWeek>(&format!(
        r#"insert into block_plan_weeks
           (id, block_id, week_start, status, locked_at, locked_by, created_at, updated_at)
           values ($1,$2,$3,'draft',null,null,$4,$4)
           returning {WEEK_COLS}"#
    ))
    .bind(id)
    .bind(block_id)
    .bind(week_start)
    .bind(now)
    .fetch_one(pool)
    .await?;

    // Pre-create 7×3 empty cells
    for day in 0..7 {
        for shift in SHIFTS {
            sqlx::query(
                r#"insert into block_plan_cells
                   (id, week_id, day_of_week, shift, target_metres, manning_note, equipment_note, high_risk)
                   values ($1,$2,$3,$4,null,'','',false)"#,
            )
            .bind(Uuid::new_v4())
            .bind(id)
            .bind(day)
            .bind(*shift)
            .execute(pool)
            .await?;
        }
    }

    audit(
        pool,
        block_id,
        "week",
        Some(id),
        "created",
        Some(actor_user_id),
        actor,
        None,
        Some(json!({"week_start": week_start.to_string()})),
        None,
    )
    .await;

    Ok(week)
}

#[post("/blocks/{block_id}/plan/weeks")]
pub async fn ensure_week(
    block_id: web::Path<Uuid>,
    body: Option<Json<EnsureWeekRequest>>,
    auth_user: AuthUser,
    db_pool: web::Data<PgPool>,
) -> impl Responder {
    let actor = actor_name(db_pool.get_ref(), auth_user.user_id).await;
    let week_start = body
        .as_ref()
        .and_then(|b| b.week_start)
        .map(monday_of)
        .unwrap_or_else(|| monday_of(Utc::now().date_naive()));

    match ensure_week_inner(
        db_pool.get_ref(),
        *block_id,
        week_start,
        auth_user.user_id,
        &actor,
    )
    .await
    {
        Ok(week) => match load_week_view(db_pool.get_ref(), week).await {
            Ok(view) => HttpResponse::Ok().json(view),
            Err(e) => {
                log::error!("load week: {e:?}");
                HttpResponse::InternalServerError().finish()
            }
        },
        Err(e) => {
            log::error!("ensure week: {e:?}");
            HttpResponse::InternalServerError().finish()
        }
    }
}

#[get("/blocks/{block_id}/plan/weeks")]
pub async fn get_week(
    block_id: web::Path<Uuid>,
    query: web::Query<EnsureWeekRequest>,
    auth_user: AuthUser,
    db_pool: web::Data<PgPool>,
) -> impl Responder {
    let actor = actor_name(db_pool.get_ref(), auth_user.user_id).await;
    let week_start = query
        .week_start
        .map(monday_of)
        .unwrap_or_else(|| monday_of(Utc::now().date_naive()));
    match ensure_week_inner(
        db_pool.get_ref(),
        *block_id,
        week_start,
        auth_user.user_id,
        &actor,
    )
    .await
    {
        Ok(week) => match load_week_view(db_pool.get_ref(), week).await {
            Ok(view) => HttpResponse::Ok().json(view),
            Err(e) => {
                log::error!("load week: {e:?}");
                HttpResponse::InternalServerError().finish()
            }
        },
        Err(e) => {
            log::error!("get week: {e:?}");
            HttpResponse::InternalServerError().finish()
        }
    }
}

#[patch("/plan/cells/{cell_id}")]
pub async fn update_cell(
    cell_id: web::Path<Uuid>,
    Json(body): Json<UpdateCellRequest>,
    auth_user: AuthUser,
    db_pool: web::Data<PgPool>,
    hub: web::Data<CollabHubHandle>,
) -> impl Responder {
    // Anyone authenticated may edit; fully audited.
    let actor = actor_name(db_pool.get_ref(), auth_user.user_id).await;
    let cell = match sqlx::query_as::<_, PlanCell>(&format!(
        "select {CELL_COLS} from block_plan_cells where id = $1"
    ))
    .bind(*cell_id)
    .fetch_optional(db_pool.get_ref())
    .await
    {
        Ok(Some(c)) => c,
        Ok(None) => return HttpResponse::NotFound().finish(),
        Err(e) => {
            log::error!("{e:?}");
            return HttpResponse::InternalServerError().finish();
        }
    };
    let week = match sqlx::query_as::<_, PlanWeek>(&format!(
        "select {WEEK_COLS} from block_plan_weeks where id = $1"
    ))
    .bind(cell.week_id)
    .fetch_one(db_pool.get_ref())
    .await
    {
        Ok(w) => w,
        Err(e) => {
            log::error!("{e:?}");
            return HttpResponse::InternalServerError().finish();
        }
    };

    let before = serde_json::to_value(&cell).ok();
    let target = body.target_metres.or(cell.target_metres);
    let manning = body.manning_note.unwrap_or(cell.manning_note.clone());
    let equipment = body.equipment_note.unwrap_or(cell.equipment_note.clone());
    let high_risk = body.high_risk.unwrap_or(cell.high_risk);

    let updated = match sqlx::query_as::<_, PlanCell>(&format!(
        r#"update block_plan_cells set
            target_metres = $1, manning_note = $2, equipment_note = $3, high_risk = $4
           where id = $5 returning {CELL_COLS}"#
    ))
    .bind(target)
    .bind(&manning)
    .bind(&equipment)
    .bind(high_risk)
    .bind(*cell_id)
    .fetch_one(db_pool.get_ref())
    .await
    {
        Ok(c) => c,
        Err(e) => {
            log::error!("{e:?}");
            return HttpResponse::InternalServerError().finish();
        }
    };

    let _ = touch_week_status_after_edit(
        db_pool.get_ref(),
        &week,
        auth_user.user_id,
        &actor,
    )
    .await;
    let after = serde_json::to_value(&updated).ok();
    audit(
        db_pool.get_ref(),
        week.block_id,
        "cell",
        Some(*cell_id),
        "updated",
        Some(auth_user.user_id),
        &actor,
        before,
        after,
        body.note.as_deref(),
    )
    .await;
    collab::emit(
        &hub,
        "plan",
        "updated",
        Some(week.block_id),
        Some(*cell_id),
        Some(auth_user.user_id),
        Some(format!("cell day{} {}", cell.day_of_week, cell.shift)),
    );

    let tasks = load_tasks(db_pool.get_ref(), *cell_id)
        .await
        .unwrap_or_default();
    HttpResponse::Ok().json(PlanCellView {
        cell: updated,
        tasks,
    })
}

#[post("/plan/cells/{cell_id}/tasks")]
pub async fn add_task(
    cell_id: web::Path<Uuid>,
    Json(body): Json<CreatePlanTaskRequest>,
    auth_user: AuthUser,
    db_pool: web::Data<PgPool>,
    hub: web::Data<CollabHubHandle>,
) -> impl Responder {
    let actor = actor_name(db_pool.get_ref(), auth_user.user_id).await;
    if body.title.trim().is_empty() {
        return HttpResponse::BadRequest().json(json!({"error": "title required"}));
    }
    let cell = match sqlx::query_as::<_, PlanCell>(&format!(
        "select {CELL_COLS} from block_plan_cells where id = $1"
    ))
    .bind(*cell_id)
    .fetch_optional(db_pool.get_ref())
    .await
    {
        Ok(Some(c)) => c,
        Ok(None) => return HttpResponse::NotFound().finish(),
        Err(e) => {
            log::error!("{e:?}");
            return HttpResponse::InternalServerError().finish();
        }
    };
    let week = match sqlx::query_as::<_, PlanWeek>(&format!(
        "select {WEEK_COLS} from block_plan_weeks where id = $1"
    ))
    .bind(cell.week_id)
    .fetch_one(db_pool.get_ref())
    .await
    {
        Ok(w) => w,
        Err(e) => {
            log::error!("{e:?}");
            return HttpResponse::InternalServerError().finish();
        }
    };

    let sort = body.sort_order.unwrap_or_else(|| {
        // append
        100
    });
    let id = Uuid::new_v4();
    let task = match sqlx::query_as::<_, PlanTask>(&format!(
        r#"insert into block_plan_tasks
           (id, cell_id, sort_order, title, sequence_task_id, chainage_from, chainage_to, notes)
           values ($1,$2,$3,$4,$5,$6,$7,$8)
           returning {TASK_COLS}"#
    ))
    .bind(id)
    .bind(*cell_id)
    .bind(sort)
    .bind(body.title.trim())
    .bind(body.sequence_task_id)
    .bind(body.chainage_from)
    .bind(body.chainage_to)
    .bind(body.notes.as_deref().unwrap_or(""))
    .fetch_one(db_pool.get_ref())
    .await
    {
        Ok(t) => t,
        Err(e) => {
            log::error!("{e:?}");
            return HttpResponse::InternalServerError().finish();
        }
    };

    let _ = touch_week_status_after_edit(
        db_pool.get_ref(),
        &week,
        auth_user.user_id,
        &actor,
    )
    .await;
    let after = serde_json::to_value(&task).ok();
    audit(
        db_pool.get_ref(),
        week.block_id,
        "task",
        Some(id),
        "created",
        Some(auth_user.user_id),
        &actor,
        None,
        after,
        body.audit_note.as_deref(),
    )
    .await;
    collab::emit(
        &hub,
        "plan",
        "task_created",
        Some(week.block_id),
        Some(id),
        Some(auth_user.user_id),
        Some(task.title.clone()),
    );
    HttpResponse::Ok().json(task)
}

#[patch("/plan/tasks/{task_id}")]
pub async fn update_task(
    task_id: web::Path<Uuid>,
    Json(body): Json<UpdatePlanTaskRequest>,
    auth_user: AuthUser,
    db_pool: web::Data<PgPool>,
    hub: web::Data<CollabHubHandle>,
) -> impl Responder {
    let actor = actor_name(db_pool.get_ref(), auth_user.user_id).await;
    let task = match sqlx::query_as::<_, PlanTask>(&format!(
        "select {TASK_COLS} from block_plan_tasks where id = $1"
    ))
    .bind(*task_id)
    .fetch_optional(db_pool.get_ref())
    .await
    {
        Ok(Some(t)) => t,
        Ok(None) => return HttpResponse::NotFound().finish(),
        Err(e) => {
            log::error!("{e:?}");
            return HttpResponse::InternalServerError().finish();
        }
    };
    let cell = match sqlx::query_as::<_, PlanCell>(&format!(
        "select {CELL_COLS} from block_plan_cells where id = $1"
    ))
    .bind(task.cell_id)
    .fetch_one(db_pool.get_ref())
    .await
    {
        Ok(c) => c,
        Err(e) => {
            log::error!("{e:?}");
            return HttpResponse::InternalServerError().finish();
        }
    };
    let week = match sqlx::query_as::<_, PlanWeek>(&format!(
        "select {WEEK_COLS} from block_plan_weeks where id = $1"
    ))
    .bind(cell.week_id)
    .fetch_one(db_pool.get_ref())
    .await
    {
        Ok(w) => w,
        Err(e) => {
            log::error!("{e:?}");
            return HttpResponse::InternalServerError().finish();
        }
    };

    let before = serde_json::to_value(&task).ok();
    let title = body.title.unwrap_or(task.title.clone());
    let seq = body.sequence_task_id.or(task.sequence_task_id);
    let ch_from = body.chainage_from.or(task.chainage_from);
    let ch_to = body.chainage_to.or(task.chainage_to);
    let notes = body.notes.unwrap_or(task.notes.clone());
    let sort = body.sort_order.unwrap_or(task.sort_order);

    let updated = match sqlx::query_as::<_, PlanTask>(&format!(
        r#"update block_plan_tasks set
            title = $1, sequence_task_id = $2, chainage_from = $3, chainage_to = $4,
            notes = $5, sort_order = $6
           where id = $7 returning {TASK_COLS}"#
    ))
    .bind(&title)
    .bind(seq)
    .bind(ch_from)
    .bind(ch_to)
    .bind(&notes)
    .bind(sort)
    .bind(*task_id)
    .fetch_one(db_pool.get_ref())
    .await
    {
        Ok(t) => t,
        Err(e) => {
            log::error!("{e:?}");
            return HttpResponse::InternalServerError().finish();
        }
    };

    let _ = touch_week_status_after_edit(
        db_pool.get_ref(),
        &week,
        auth_user.user_id,
        &actor,
    )
    .await;
    let after = serde_json::to_value(&updated).ok();
    audit(
        db_pool.get_ref(),
        week.block_id,
        "task",
        Some(*task_id),
        "updated",
        Some(auth_user.user_id),
        &actor,
        before,
        after,
        body.audit_note.as_deref(),
    )
    .await;
    collab::emit(
        &hub,
        "plan",
        "task_updated",
        Some(week.block_id),
        Some(*task_id),
        Some(auth_user.user_id),
        Some(title),
    );
    HttpResponse::Ok().json(updated)
}

#[delete("/plan/tasks/{task_id}")]
pub async fn delete_task(
    task_id: web::Path<Uuid>,
    auth_user: AuthUser,
    db_pool: web::Data<PgPool>,
    hub: web::Data<CollabHubHandle>,
) -> impl Responder {
    let actor = actor_name(db_pool.get_ref(), auth_user.user_id).await;
    let task = match sqlx::query_as::<_, PlanTask>(&format!(
        "select {TASK_COLS} from block_plan_tasks where id = $1"
    ))
    .bind(*task_id)
    .fetch_optional(db_pool.get_ref())
    .await
    {
        Ok(Some(t)) => t,
        Ok(None) => return HttpResponse::NotFound().finish(),
        Err(e) => {
            log::error!("{e:?}");
            return HttpResponse::InternalServerError().finish();
        }
    };
    let cell = match sqlx::query_as::<_, PlanCell>(&format!(
        "select {CELL_COLS} from block_plan_cells where id = $1"
    ))
    .bind(task.cell_id)
    .fetch_one(db_pool.get_ref())
    .await
    {
        Ok(c) => c,
        Err(e) => {
            log::error!("{e:?}");
            return HttpResponse::InternalServerError().finish();
        }
    };
    let week = match sqlx::query_as::<_, PlanWeek>(&format!(
        "select {WEEK_COLS} from block_plan_weeks where id = $1"
    ))
    .bind(cell.week_id)
    .fetch_one(db_pool.get_ref())
    .await
    {
        Ok(w) => w,
        Err(e) => {
            log::error!("{e:?}");
            return HttpResponse::InternalServerError().finish();
        }
    };
    let before = serde_json::to_value(&task).ok();
    if let Err(e) = sqlx::query("delete from block_plan_tasks where id = $1")
        .bind(*task_id)
        .execute(db_pool.get_ref())
        .await
    {
        log::error!("{e:?}");
        return HttpResponse::InternalServerError().finish();
    }
    let _ = touch_week_status_after_edit(
        db_pool.get_ref(),
        &week,
        auth_user.user_id,
        &actor,
    )
    .await;
    audit(
        db_pool.get_ref(),
        week.block_id,
        "task",
        Some(*task_id),
        "deleted",
        Some(auth_user.user_id),
        &actor,
        before,
        None,
        None,
    )
    .await;
    collab::emit(
        &hub,
        "plan",
        "task_deleted",
        Some(week.block_id),
        Some(*task_id),
        Some(auth_user.user_id),
        None,
    );
    HttpResponse::NoContent().finish()
}

#[post("/plan/weeks/{week_id}/lock")]
pub async fn lock_week(
    week_id: web::Path<Uuid>,
    body: Option<Json<LockWeekRequest>>,
    auth_user: AuthUser,
    db_pool: web::Data<PgPool>,
    hub: web::Data<CollabHubHandle>,
) -> impl Responder {
    let actor = actor_name(db_pool.get_ref(), auth_user.user_id).await;
    let week = match sqlx::query_as::<_, PlanWeek>(&format!(
        "select {WEEK_COLS} from block_plan_weeks where id = $1"
    ))
    .bind(*week_id)
    .fetch_optional(db_pool.get_ref())
    .await
    {
        Ok(Some(w)) => w,
        Ok(None) => return HttpResponse::NotFound().finish(),
        Err(e) => {
            log::error!("{e:?}");
            return HttpResponse::InternalServerError().finish();
        }
    };
    let before = serde_json::to_value(&week).ok();
    let now = Utc::now();
    let updated = match sqlx::query_as::<_, PlanWeek>(&format!(
        r#"update block_plan_weeks set status = 'locked', locked_at = $1, locked_by = $2, updated_at = $1
           where id = $3 returning {WEEK_COLS}"#
    ))
    .bind(now)
    .bind(auth_user.user_id)
    .bind(*week_id)
    .fetch_one(db_pool.get_ref())
    .await
    {
        Ok(w) => w,
        Err(e) => {
            log::error!("{e:?}");
            return HttpResponse::InternalServerError().finish();
        }
    };
    let after = serde_json::to_value(&updated).ok();
    let note = body.as_ref().and_then(|b| b.note.as_deref());
    audit(
        db_pool.get_ref(),
        week.block_id,
        "lock",
        Some(*week_id),
        "locked",
        Some(auth_user.user_id),
        &actor,
        before,
        after,
        note,
    )
    .await;
    collab::emit(
        &hub,
        "plan",
        "locked",
        Some(week.block_id),
        Some(*week_id),
        Some(auth_user.user_id),
        Some("week locked".into()),
    );
    match load_week_view(db_pool.get_ref(), updated).await {
        Ok(v) => HttpResponse::Ok().json(v),
        Err(e) => {
            log::error!("{e:?}");
            HttpResponse::InternalServerError().finish()
        }
    }
}

#[get("/blocks/{block_id}/plan/audit")]
pub async fn list_audit(
    block_id: web::Path<Uuid>,
    auth_user: AuthUser,
    db_pool: web::Data<PgPool>,
) -> impl Responder {
    let _ = auth_user;
    match sqlx::query_as::<_, PlanAuditEntry>(
        r#"select id, block_id, entity_type, entity_id, action, actor_user_id, actor_name,
                  before_json, after_json, note, created_at
           from plan_audit_log where block_id = $1
           order by created_at desc limit 200"#,
    )
    .bind(*block_id)
    .fetch_all(db_pool.get_ref())
    .await
    {
        Ok(rows) => HttpResponse::Ok().json(rows),
        Err(e) => {
            log::error!("{e:?}");
            HttpResponse::InternalServerError().finish()
        }
    }
}

#[get("/blocks/{block_id}/plan/shift-pack")]
pub async fn shift_pack(
    block_id: web::Path<Uuid>,
    query: web::Query<ShiftPackQuery>,
    auth_user: AuthUser,
    db_pool: web::Data<PgPool>,
) -> impl Responder {
    let actor = actor_name(db_pool.get_ref(), auth_user.user_id).await;
    let shift = query.shift.to_uppercase();
    if !SHIFTS.contains(&shift.as_str()) {
        return HttpResponse::BadRequest().json(json!({"error": "shift must be DS, AS, or NS"}));
    }
    if !(0..=6).contains(&query.day_of_week) {
        return HttpResponse::BadRequest().json(json!({"error": "day_of_week 0..6 (Mon..Sun)"}));
    }
    let week_start = query
        .week_start
        .map(monday_of)
        .unwrap_or_else(|| monday_of(Utc::now().date_naive()));
    let week = match ensure_week_inner(
        db_pool.get_ref(),
        *block_id,
        week_start,
        auth_user.user_id,
        &actor,
    )
    .await
    {
        Ok(w) => w,
        Err(e) => {
            log::error!("{e:?}");
            return HttpResponse::InternalServerError().finish();
        }
    };
    let cell = match sqlx::query_as::<_, PlanCell>(&format!(
        "select {CELL_COLS} from block_plan_cells
         where week_id = $1 and day_of_week = $2 and shift = $3"
    ))
    .bind(week.id)
    .bind(query.day_of_week)
    .bind(&shift)
    .fetch_optional(db_pool.get_ref())
    .await
    {
        Ok(Some(c)) => c,
        Ok(None) => return HttpResponse::NotFound().finish(),
        Err(e) => {
            log::error!("{e:?}");
            return HttpResponse::InternalServerError().finish();
        }
    };
    let tasks = load_tasks(db_pool.get_ref(), cell.id)
        .await
        .unwrap_or_default();

    // Geo notes intersecting any task chainage range, or all active labels for the block.
    let mut geo_notes = Vec::new();
    if let Ok(geos) = sqlx::query_as::<_, (String, f64, f64, String)>(
        r#"select label, chainage_min, chainage_max, severity_band
           from geo_anomalies where block_id = $1 order by chainage_min"#,
    )
    .bind(*block_id)
    .fetch_all(db_pool.get_ref())
    .await
    {
        for (label, amin, amax, band) in geos {
            let relevant = tasks.iter().any(|t| {
                let from = t.chainage_from.unwrap_or(amin);
                let to = t.chainage_to.unwrap_or(amax);
                from <= amax && to >= amin
            });
            if relevant || tasks.is_empty() {
                geo_notes.push(format!(
                    "[{band}] {label} ch {amin:.0}–{amax:.0}"
                ));
            }
        }
        if geo_notes.len() > 12 {
            geo_notes.truncate(12);
        }
    }

    HttpResponse::Ok().json(ShiftPackView {
        week_id: week.id,
        week_start: week.week_start,
        week_status: week.status,
        day_of_week: query.day_of_week,
        shift,
        cell: PlanCellView { cell, tasks },
        geo_notes,
    })
}

/// Next ~24h slots: today remaining shifts + tomorrow early slots (simplified).
#[get("/blocks/{block_id}/plan/24h")]
pub async fn window_24h(
    block_id: web::Path<Uuid>,
    auth_user: AuthUser,
    db_pool: web::Data<PgPool>,
) -> impl Responder {
    let actor = actor_name(db_pool.get_ref(), auth_user.user_id).await;
    let today = Utc::now().date_naive();
    let week_start = monday_of(today);
    let day = today.weekday().num_days_from_monday() as i32;

    let week = match ensure_week_inner(
        db_pool.get_ref(),
        *block_id,
        week_start,
        auth_user.user_id,
        &actor,
    )
    .await
    {
        Ok(w) => w,
        Err(e) => {
            log::error!("{e:?}");
            return HttpResponse::InternalServerError().finish();
        }
    };
    let view = match load_week_view(db_pool.get_ref(), week.clone()).await {
        Ok(v) => v,
        Err(e) => {
            log::error!("{e:?}");
            return HttpResponse::InternalServerError().finish();
        }
    };

    // Pick today's 3 shifts + tomorrow's DS (or wrap to next week Monday DS)
    let mut slots = Vec::new();
    for shift in SHIFTS {
        if let Some(cv) = view
            .cells
            .iter()
            .find(|c| c.cell.day_of_week == day && c.cell.shift == *shift)
        {
            slots.push(ShiftPackView {
                week_id: week.id,
                week_start: week.week_start,
                week_status: week.status.clone(),
                day_of_week: day,
                shift: (*shift).into(),
                cell: PlanCellView {
                    cell: cv.cell.clone(),
                    tasks: cv.tasks.clone(),
                },
                geo_notes: vec![],
            });
        }
    }
    let next_day = if day >= 6 { 0 } else { day + 1 };
    if let Some(cv) = view
        .cells
        .iter()
        .find(|c| c.cell.day_of_week == next_day && c.cell.shift == "DS")
    {
        slots.push(ShiftPackView {
            week_id: week.id,
            week_start: week.week_start,
            week_status: week.status.clone(),
            day_of_week: next_day,
            shift: "DS".into(),
            cell: PlanCellView {
                cell: cv.cell.clone(),
                tasks: cv.tasks.clone(),
            },
            geo_notes: vec![],
        });
    }

    HttpResponse::Ok().json(Window24hView {
        week: view,
        slots,
    })
}
