pub mod extractor;
use crate::users::extractor::AuthUser;
use actix_web::{
    HttpResponse, post,
    web::{self, Json},
};
use anyhow::Context;
use argon2::{Argon2, PasswordHash, password_hash::SaltString};
use sqlx::PgPool;
use uuid::Uuid;

/// A wrapper type for all requests/responses from these routes.
#[derive(serde::Serialize, serde::Deserialize)]
pub struct UserBody<T> {
    user: T,
}

#[derive(serde::Deserialize)]
pub struct NewUser {
    username: String,
    email: String,
    password: String,
}

#[derive(serde::Deserialize)]
pub struct LoginUser {
    username: String,
    password: String,
}

#[derive(serde::Deserialize, Default, PartialEq, Eq)]
#[serde(default)] // fill in any missing fields with `..UpdateUser::default()`
pub struct UpdateUser {
    email: Option<String>,
    username: Option<String>,
    password: Option<String>,
}

#[derive(serde::Serialize, serde::Deserialize)]
pub struct User {
    email: String,
    token: String,
    username: String,
    /// Site role: planner | superintendent | geo_editor | deputy | engineer
    #[serde(default = "default_role")]
    role: String,
}

fn default_role() -> String {
    "planner".into()
}

#[post("/auth/register")]
pub async fn create_user(
    new_user_request: Json<UserBody<NewUser>>,
    db_pool: web::Data<PgPool>,
    config: web::Data<crate::configuration::Settings>,
) -> Result<HttpResponse, actix_web::Error> {
    log::info!("Creating new user");
    let new_user = new_user_request.into_inner().user;
    let db_pool = db_pool.get_ref();
    let password_hash = hash_password(new_user.password)
        .await
        .map_err(actix_web::error::ErrorUnauthorized)?;

    let user_id = sqlx::query_scalar!(
        r#"insert into user_accounts (id, username, email, password_hash, created_at, updated_at)
            values ($1, $2, $3, $4, $5, $6) 
            returning id
        "#,
        Uuid::new_v4(),
        new_user.username,
        new_user.email,
        password_hash,
        chrono::Utc::now(),
        chrono::Utc::now()
    )
    .fetch_one(db_pool)
    .await
    .map_err(|e| actix_web::error::ErrorInternalServerError(e))?;

    Ok(HttpResponse::Ok().json(UserBody {
        user: User {
            email: new_user.email,
            token: AuthUser { user_id }.to_jwt(config),
            username: new_user.username,
            role: "planner".into(),
        },
    }))
}

#[post("/auth/login")]
async fn login_user(
    login_request: Json<UserBody<LoginUser>>,
    db_pool: web::Data<PgPool>,
    config: web::Data<crate::configuration::Settings>,
) -> Result<HttpResponse, actix_web::Error> {
    log::info!("Logging in user");
    let login_request = login_request.into_inner();
    let user = sqlx::query_as::<_, (Uuid, String, String, String, String)>(
        r#"
            select id, email, username, password_hash, coalesce(role, 'planner') as role
            from user_accounts where username = $1
        "#,
        )
    .bind(&login_request.user.username)
    .fetch_optional(db_pool.get_ref())
    .await
    .map_err(actix_web::error::ErrorInternalServerError)?
    .ok_or(actix_web::error::ErrorUnauthorized(
        "Invalid username or password",
    ))?;

    let (user_id, email, username, password_hash, role) = user;

    verify_password(login_request.user.password, password_hash)
        .await
        .map_err(|e| actix_web::error::ErrorUnauthorized(e.to_string()))?;

    Ok(HttpResponse::Ok().json(UserBody {
        user: User {
            email,
            token: AuthUser { user_id }.to_jwt(config),
            username,
            role,
        },
    }))
}

// #[instrument(skip_all)]
// async fn get_current_user(
//     auth_user: AuthUser,
//     State(ctx): State<ApiContext>,
// ) -> Result<Json<UserBody<User>>> {
//     let user = sqlx::query!(
//         r#"select email, username from user_account where user_account_id = $1"#,
//         auth_user.user_id
//     )
//     .fetch_one(&ctx.db)
//     .await?;

//     Ok(Json(UserBody {
//         user: User {
//             email: user.email,
//             token: auth_user.to_jwt(&ctx),
//             username: user.username,
//         },
//     }))
// }

// #[instrument(skip_all)]
// async fn update_user(
//     auth_user: AuthUser,
//     ctx: State<ApiContext>,
//     Json(req): Json<UserBody<UpdateUser>>,
// ) -> Result<Json<UserBody<User>>> {
//     if req.user == UpdateUser::default() {
//         // If there's no fields to update, these two routes are effectively identical.
//         return get_current_user(auth_user, ctx).await;
//     }

//     let password_hash = if let Some(password) = req.user.password {
//         Some(hash_password(password).await?)
//     } else {
//         None
//     };

//     let user = sqlx::query!(
//         r#"
//             update user_account
//             set email = coalesce($1, user_account.email),
//                 username = coalesce($2, user_account.username),
//                 password_hash = coalesce($3, user_account.password_hash)
//             where user_account_id = $4
//             returning email, username
//         "#,
//         req.user.email,
//         req.user.username,
//         password_hash,
//         auth_user.user_id
//     )
//     .fetch_one(&ctx.db)
//     .await
//     .on_constraint("user_username_key", |_| {
//         Error::unprocessable_entity([("username", "username taken")])
//     })
//     .on_constraint("user_email_key", |_| {
//         Error::unprocessable_entity([("email", "email taken")])
//     })?;

//     Ok(Json(UserBody {
//         user: User {
//             email: user.email,
//             token: auth_user.to_jwt(&ctx),
//             username: user.username,
//         },
//     }))
// }

async fn hash_password(password: String) -> Result<String, anyhow::Error> {
    // Argon2 hashing is designed to be computationally intensive,
    // so we need to do this on a blocking thread.
    tokio::task::spawn_blocking(move || -> Result<String, anyhow::Error> {
        let salt = SaltString::generate(rand::thread_rng());
        Ok(PasswordHash::generate(Argon2::default(), password, &salt)
            .map_err(|e| anyhow::anyhow!("failed to generate password hash: {}", e))?
            .to_string())
    })
    .await
    .context("panic in generating password hash")?
}

async fn verify_password(password: String, password_hash: String) -> Result<(), anyhow::Error> {
    tokio::task::spawn_blocking(move || -> Result<(), anyhow::Error> {
        let hash = PasswordHash::new(&password_hash)
            .map_err(|e| anyhow::anyhow!("invalid password hash: {}", e))?;

        hash.verify_password(&[&Argon2::default()], password)
            .map_err(|e| match e {
                argon2::password_hash::Error::Password => anyhow::anyhow!("unauthorized").into(),
                _ => anyhow::anyhow!("failed to verify password hash: {}", e).into(),
            })
    })
    .await
    .context("panic in verifying password hash")?
}
