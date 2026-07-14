use crate::configuration::Settings;
use actix_web::{Error, FromRequest, http::header::HeaderValue, web};
use hmac::{Hmac, Mac};
use jwt::{SignWithKey, VerifyWithKey};
use log::debug;
use sha2::Sha384;
use uuid::Uuid;

const DEFAULT_SESSION_LENGTH: chrono::Duration = chrono::Duration::weeks(2);

const SCHEME_PREFIX: &str = "Bearer ";

/// Add this as a parameter to a handler function to require the user to be logged in.
///
/// Parses a JWT from the `Authorization: Bearer <token>` header.
#[derive(Clone)]
pub struct AuthUser {
    pub user_id: Uuid,
}

/// Add this as a parameter to a handler function to optionally check if the user is logged in.
///
/// If the `Authorization` header is absent then this will be `Self(None)`, otherwise it will
/// validate the token.
///
/// This is in contrast to directly using `Option<AuthUser>`, which will be `None` if there
/// is *any* error in deserializing, which isn't exactly what we want.
pub struct MaybeAuthUser(pub Option<AuthUser>);

#[derive(serde::Serialize, serde::Deserialize)]
struct AuthUserClaims {
    user_id: Uuid,
    /// Standard JWT `exp` claim.
    exp: i64,
}

impl AuthUser {
    pub(in crate::users) fn to_jwt(&self, config: web::Data<Settings>) -> String {
        let hmac = Hmac::<Sha384>::new_from_slice(config.application.hmac_key.as_bytes())
            .expect("HMAC-SHA-384 can accept any key length");

        AuthUserClaims {
            user_id: self.user_id,
            exp: (chrono::Utc::now() + DEFAULT_SESSION_LENGTH).timestamp(),
        }
        .sign_with_key(&hmac)
        .expect("HMAC signing should be infallible")
    }

    /// Attempt to parse `Self` from an `Authorization` header.
    fn from_authorization(
        config: web::Data<Settings>,
        auth_header: &HeaderValue,
    ) -> Result<Self, anyhow::Error> {
        let auth_header = auth_header.to_str().map_err(|_| {
            debug!("Authorization header is not UTF-8");
            anyhow::anyhow!("Unauthorized")
        })?;

        if !auth_header.starts_with(SCHEME_PREFIX) {
            debug!(
                "Authorization header is using the wrong scheme: {:?}",
                auth_header
            );
            return Err(anyhow::anyhow!("Unauthorized"));
        }

        let token = &auth_header[SCHEME_PREFIX.len()..];

        let jwt =
            jwt::Token::<jwt::Header, AuthUserClaims, _>::parse_unverified(token).map_err(|e| {
                debug!(
                    "failed to parse Authorization header {:?}: {}",
                    auth_header, e
                );
                anyhow::anyhow!("Unauthorized")
            })?;

        // SHA-384 Harder to brute-force but probably overkill
        let hmac = Hmac::<Sha384>::new_from_slice(config.application.hmac_key.as_bytes())
            .expect("HMAC-SHA-384 can accept any key length");

        let jwt = jwt.verify_with_key(&hmac).map_err(|e| {
            debug!("JWT failed to verify: {}", e);
            anyhow::anyhow!("Unauthorized")
        })?;

        let (_header, claims) = jwt.into();

        if claims.exp < chrono::Utc::now().timestamp() {
            debug!("token expired");
            return Err(anyhow::anyhow!("Unauthorized"));
        }

        Ok(Self {
            user_id: claims.user_id,
        })
    }
}

impl MaybeAuthUser {
    /// If this is `Self(Some(AuthUser))`, return `AuthUser::user_id`
    pub fn user_id(&self) -> Option<Uuid> {
        self.0.as_ref().map(|auth_user| auth_user.user_id)
    }
}

// Extractor
impl FromRequest for AuthUser {
    type Error = Error;
    type Future = futures::future::Ready<Result<Self, Self::Error>>;

    fn from_request(
        req: &actix_web::HttpRequest,
        _payload: &mut actix_web::dev::Payload,
    ) -> Self::Future {
        let config = match req.app_data::<web::Data<Settings>>() {
            Some(cfg) => cfg.clone(),
            None => {
                return futures::future::ready(Err(actix_web::error::ErrorInternalServerError(
                    "App data missing Settings",
                )));
            }
        };

        let auth_header = req.headers().get("Authorization");

        match auth_header {
            Some(header_value) => futures::future::ready(
                Self::from_authorization(config, header_value)
                    .map_err(actix_web::error::ErrorUnauthorized),
            ),
            None => futures::future::ready(Err(actix_web::error::ErrorUnauthorized(
                "Authorization header missing",
            ))),
        }
    }
}

impl FromRequest for MaybeAuthUser {
    type Error = Error;
    type Future = futures::future::Ready<Result<Self, Self::Error>>;

    fn from_request(
        req: &actix_web::HttpRequest,
        _payload: &mut actix_web::dev::Payload,
    ) -> Self::Future {
        let config = match req.app_data::<web::Data<Settings>>() {
            Some(cfg) => cfg.clone(),
            None => {
                return futures::future::ready(Err(actix_web::error::ErrorInternalServerError(
                    "App data missing Settings",
                )));
            }
        };

        let auth_header = req.headers().get("Authorization");

        match auth_header {
            Some(header_value) => match AuthUser::from_authorization(config, header_value) {
                Ok(auth_user) => futures::future::ready(Ok(Self(Some(auth_user)))),
                Err(_) => futures::future::ready(Err(actix_web::error::ErrorUnauthorized(
                    "Invalid authorization token",
                ))),
            },
            None => futures::future::ready(Ok(Self(None))),
        }
    }
}
