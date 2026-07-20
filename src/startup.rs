use crate::{
    blocks, collab, crews, face_ops, geo, longwall_chainages, monorail_chainages, pillars,
    planning, task_templates, tasks, users, wear,
};
use crate::{
    configuration::{DatabaseSettings, Settings},
    routes::health_check,
};
use actix_cors::Cors;
use actix_web::http::header;
use actix_web::{App, HttpServer, dev::Server, web};
use opentelemetry_instrumentation_actix_web::RequestTracing;
use sqlx::{PgPool, postgres::PgPoolOptions};
use std::net::TcpListener;

// Holds the newly build server and its port
pub struct Application {
    port: u16,
    server: Server,
}

impl Application {
    pub async fn build(configuration: Settings) -> Result<Self, std::io::Error> {
        let connection_pool = get_connection_pool(&configuration.database);

        println!("Starting Migrations...");

        match sqlx::migrate!("./migrations").run(&connection_pool).await {
            Ok(_) => println!("Migrations complete."),
            Err(e) => {
                println!("Migrations failed: {}", e);
                return Err(std::io::Error::new(
                    std::io::ErrorKind::Other,
                    "Migrations Failed",
                ));
            }
        };

        let address = format!(
            "{}:{}",
            configuration.application.host, configuration.application.port
        );
        let listener = TcpListener::bind(address)?;
        let port = listener.local_addr().unwrap().port();
        let server = run(listener, connection_pool, configuration)?;

        Ok(Self { port, server })
    }

    pub fn port(&self) -> u16 {
        self.port
    }

    pub async fn run_until_stopped(self) -> Result<(), std::io::Error> {
        self.server.await
    }
}

pub fn get_connection_pool(configuration: &DatabaseSettings) -> PgPool {
    PgPoolOptions::new().connect_lazy_with(configuration.connection_options())
}

pub fn run(
    listener: TcpListener,
    db_pool: PgPool,
    configuration: Settings,
) -> Result<Server, std::io::Error> {
    // Wrap the connection in a smart pointer
    let db_pool = web::Data::new(db_pool);
    let configuration = web::Data::new(configuration);
    let collab_hub = web::Data::new(collab::CollabHub::new());
    let server = HttpServer::new(move || {
        // Configure CORS
        let cors = if &configuration.application.cors_location != "*" {
            Cors::default()
                .allowed_origin(&configuration.application.cors_location)
                .allowed_methods(vec!["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"])
                .allowed_headers(vec![
                    header::CONTENT_TYPE,
                    header::ACCEPT,
                    header::AUTHORIZATION,
                    header::UPGRADE,
                    header::CONNECTION,
                ])
                .supports_credentials()
        } else {
            Cors::default()
                .allow_any_origin()
                .send_wildcard()
                .allowed_methods(vec!["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"])
                .allowed_headers(vec![
                    header::CONTENT_TYPE,
                    header::ACCEPT,
                    header::AUTHORIZATION,
                    header::UPGRADE,
                    header::CONNECTION,
                ])
        };

        App::new()
            .wrap(cors)
            .wrap(RequestTracing::new())
            .app_data(collab_hub.clone())
            .service(
                web::scope("/api")
                    .service(users::create_user)
                    .service(users::login_user)
                    // Live multi-user collaboration (WebSocket)
                    .route("/collab/ws", web::get().to(collab::collab_ws))
                    .service(blocks::setup)
                    .service(blocks::get)
                    .service(blocks::list)
                    .service(blocks::update)
                    .service(blocks::remove)
                    .service(longwall_chainages::add)
                    .service(longwall_chainages::get)
                    .service(longwall_chainages::list)
                    .service(longwall_chainages::update)
                    .service(longwall_chainages::remove)
                    .service(crews::create_crew)
                    .service(crews::get)
                    .service(crews::list)
                    .service(crews::update)
                    .service(crews::remove)
                    .service(pillars::insert)
                    .service(pillars::get)
                    .service(pillars::list)
                    .service(pillars::update)
                    .service(pillars::remove)
                    .service(monorail_chainages::add)
                    .service(monorail_chainages::get)
                    .service(monorail_chainages::list)
                    .service(monorail_chainages::update)
                    .service(monorail_chainages::remove)
                    .service(tasks::create)
                    .service(tasks::get)
                    .service(tasks::list)
                    .service(tasks::update)
                    .service(tasks::delete)
                    .service(task_templates::create)
                    .service(task_templates::get)
                    .service(task_templates::list)
                    .service(task_templates::update)
                    .service(task_templates::remove)
                    // Wear / maintenance (longwall consumables — OCN catalogue)
                    .service(wear::get_settings)
                    .service(wear::update_settings)
                    .service(wear::list_for_block)
                    .service(wear::create_for_block)
                    .service(wear::seed_defaults)
                    .service(wear::get)
                    .service(wear::update)
                    .service(wear::zero_item)
                    .service(wear::remove)
                    .service(wear::list_measurements)
                    .service(wear::add_measurement)
                    .service(wear::delete_measurement)
                    // Geological MPa polygons (Technical Services + field revise)
                    .service(geo::list_for_block)
                    .service(geo::create)
                    .service(geo::update)
                    .service(geo::remove)
                    .service(geo::history)
                    .service(geo::seed_from_block)
                    .service(geo::approaching)
                    .service(geo::list_documents)
                    .service(geo::upload_document)
                    .service(geo::get_document)
                    .service(geo::delete_document)
                    // Weekly / 24h / shift planning (process-room wall)
                    .service(planning::ensure_week)
                    .service(planning::get_week)
                    .service(planning::update_cell)
                    .service(planning::add_task)
                    .service(planning::update_task)
                    .service(planning::delete_task)
                    .service(planning::lock_week)
                    .service(planning::list_audit)
                    .service(planning::shift_pack)
                    .service(planning::window_24h)
                    // Face creep centreline + MG/TG gas (mock | PI | Citect)
                    .service(face_ops::get_creep_settings)
                    .service(face_ops::update_creep_settings)
                    .service(face_ops::list_creep)
                    .service(face_ops::create_creep)
                    .service(face_ops::delete_creep)
                    .service(face_ops::get_gas)
                    .service(face_ops::get_gas_settings)
                    .service(face_ops::update_gas_settings)
                    .route("/health_check", web::get().to(health_check)), //.route("/task_templates", web::post().to(create_task_template)),
            )
            .app_data(db_pool.clone())
            .app_data(configuration.clone())
    })
    .listen(listener)?
    .run();
    Ok(server)
}
