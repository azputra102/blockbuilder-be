//! Helpers for REST handlers to fan-out domain changes to live peers.
use crate::collab::hub::CollabHubHandle;
use crate::collab::messages::DomainEvent;
use actix_web::web;
use uuid::Uuid;

pub fn emit(
    hub: &web::Data<CollabHubHandle>,
    entity: &str,
    action: &str,
    block_id: Option<Uuid>,
    entity_id: Option<Uuid>,
    actor_user_id: Option<Uuid>,
    summary: Option<String>,
) {
    hub.publish_domain(DomainEvent::new(
        entity,
        action,
        block_id,
        entity_id,
        actor_user_id,
        None,
        summary,
    ));
}
