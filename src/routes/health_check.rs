use actix_web::HttpResponse;

pub async fn health_check() -> HttpResponse {
    log::info!("Health check endpoint called");

    HttpResponse::Ok().finish()
}
