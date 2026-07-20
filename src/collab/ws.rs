use crate::collab::hub::CollabHubHandle;
use crate::collab::messages::{ClientMessage, ServerMessage};
use crate::configuration::Settings;
use actix_web::{Error, HttpRequest, HttpResponse, rt, web};
use actix_ws::Message;
use chrono::Utc;
use futures_util::StreamExt as _;
use hmac::{Hmac, Mac};
use jwt::VerifyWithKey;
use sha2::Sha384;
use tokio::sync::broadcast;
use uuid::Uuid;

const SCHEME_PREFIX: &str = "Bearer ";

#[derive(serde::Serialize, serde::Deserialize)]
struct AuthUserClaims {
    user_id: Uuid,
    exp: i64,
}

/// WebSocket upgrade: `/api/collab/ws?token=<jwt>&block_id=<uuid>`
pub async fn collab_ws(
    req: HttpRequest,
    stream: web::Payload,
    hub: web::Data<CollabHubHandle>,
    config: web::Data<Settings>,
) -> Result<HttpResponse, Error> {
    let token = req
        .headers()
        .get(actix_web::http::header::AUTHORIZATION)
        .and_then(|h| h.to_str().ok())
        .and_then(|h| h.strip_prefix(SCHEME_PREFIX).map(|s| s.to_string()))
        .or_else(|| query_param(req.uri().query(), "token").map(|s| urlencoding_decode(&s)));

    let Some(token) = token else {
        return Ok(HttpResponse::Unauthorized().body("missing token"));
    };

    let user_id = match verify_token(&token, &config) {
        Ok(uid) => uid,
        Err(msg) => return Ok(HttpResponse::Unauthorized().body(msg)),
    };

    let auto_block = query_param(req.uri().query(), "block_id").and_then(|s| Uuid::parse_str(&s).ok());

    let (res, mut session, mut msg_stream) = actix_ws::handle(&req, stream)?;

    let session_id = Uuid::new_v4();
    let hub = hub.get_ref().clone();

    // Hello
    let _ = session
        .text(json_msg(&ServerMessage::Hello {
            session_id,
            server_time: Utc::now(),
        }))
        .await;

    // Subscribe *before* any presence upsert so this socket receives its own
    // join snapshot (previously auto-join published before subscribe → missed
    // roster, then peer_joined merged into a stale client-side list).
    let mut rx = hub.subscribe();
    let hub_bg = hub.clone();
    let mut session_out = session.clone();

    // Optional query-string board focus — client also sends join on open.
    if let Some(block_id) = auto_block {
        let peer = CollabHubHandle::now_peer(
            session_id,
            user_id,
            format!("User {}", short_id(user_id)),
            None,
            block_id,
            None,
            None,
            Some("viewing".into()),
        );
        hub.upsert_presence(peer).await;
    }

    rt::spawn(async move {
        loop {
            tokio::select! {
                inbound = msg_stream.next() => {
                    match inbound {
                        Some(Ok(Message::Text(text))) => {
                            if let Ok(client_msg) = serde_json::from_str::<ClientMessage>(&text) {
                                handle_client_msg(
                                    &hub_bg,
                                    session_id,
                                    user_id,
                                    client_msg,
                                    &mut session_out,
                                )
                                .await;
                            }
                        }
                        Some(Ok(Message::Ping(bytes))) => {
                            let _ = session_out.pong(&bytes).await;
                        }
                        Some(Ok(Message::Close(_))) | None => break,
                        Some(Ok(_)) => {}
                        Some(Err(_)) => break,
                    }
                }
                outbound = rx.recv() => {
                    match outbound {
                        Ok(server_msg) => {
                            if session_out.text(json_msg(&server_msg)).await.is_err() {
                                break;
                            }
                        }
                        Err(broadcast::error::RecvError::Lagged(_)) => continue,
                        Err(broadcast::error::RecvError::Closed) => break,
                    }
                }
            }
        }
        hub_bg.remove_session(session_id).await;
    });

    Ok(res)
}

async fn handle_client_msg(
    hub: &CollabHubHandle,
    session_id: Uuid,
    user_id: Uuid,
    msg: ClientMessage,
    session: &mut actix_ws::Session,
) {
    match msg {
        ClientMessage::Ping => {
            let _ = session
                .text(json_msg(&ServerMessage::Pong {
                    server_time: Utc::now(),
                }))
                .await;
        }
        ClientMessage::Join {
            block_id,
            display_name,
            colour,
        } => {
            let peer = CollabHubHandle::now_peer(
                session_id,
                user_id,
                display_name,
                colour,
                block_id,
                None,
                None,
                Some("viewing".into()),
            );
            hub.upsert_presence(peer).await;
        }
        ClientMessage::Leave { block_id: _ } => {
            hub.remove_session(session_id).await;
        }
        ClientMessage::Presence {
            block_id,
            cursor_x,
            cursor_y,
            activity,
        } => {
            let existing = hub.presence_for_block(block_id).await;
            let prev = existing.into_iter().find(|p| p.session_id == session_id);
            let display_name = prev
                .as_ref()
                .map(|p| p.display_name.clone())
                .unwrap_or_else(|| format!("User {}", short_id(user_id)));
            let colour = prev.as_ref().map(|p| p.colour.clone());
            let peer = CollabHubHandle::now_peer(
                session_id,
                user_id,
                display_name,
                colour,
                block_id,
                cursor_x,
                cursor_y,
                activity,
            );
            hub.upsert_presence(peer).await;
        }
        ClientMessage::Note { block_id, text } => {
            let name = hub
                .presence_for_block(block_id)
                .await
                .into_iter()
                .find(|p| p.session_id == session_id)
                .map(|p| p.display_name)
                .unwrap_or_else(|| "Collaborator".into());
            hub.publish(ServerMessage::Note {
                block_id,
                from_user_id: user_id,
                from_name: name,
                text,
                at: Utc::now(),
            });
        }
    }
}

fn json_msg(msg: &ServerMessage) -> String {
    serde_json::to_string(msg).unwrap_or_else(|_| "{}".into())
}

fn short_id(id: Uuid) -> String {
    id.to_string()[..8].to_string()
}

fn query_param(query: Option<&str>, key: &str) -> Option<String> {
    query.and_then(|q| {
        q.split('&').find_map(|pair| {
            let mut it = pair.splitn(2, '=');
            match (it.next(), it.next()) {
                (Some(k), Some(v)) if k == key => Some(v.to_string()),
                _ => None,
            }
        })
    })
}

fn verify_token(token: &str, config: &Settings) -> Result<Uuid, String> {
    let hmac = Hmac::<Sha384>::new_from_slice(config.application.hmac_key.as_bytes())
        .map_err(|_| "bad hmac".to_string())?;
    let claims: AuthUserClaims = token
        .verify_with_key(&hmac)
        .map_err(|_| "invalid token".to_string())?;
    let now = Utc::now().timestamp();
    if claims.exp < now {
        return Err("token expired".into());
    }
    Ok(claims.user_id)
}

fn urlencoding_decode(s: &str) -> String {
    let mut out = String::with_capacity(s.len());
    let bytes = s.as_bytes();
    let mut i = 0;
    while i < bytes.len() {
        match bytes[i] {
            b'+' => {
                out.push(' ');
                i += 1;
            }
            b'%' if i + 2 < bytes.len() => {
                if let Ok(b) = u8::from_str_radix(std::str::from_utf8(&bytes[i + 1..i + 3]).unwrap_or(""), 16)
                {
                    out.push(b as char);
                    i += 3;
                } else {
                    out.push('%');
                    i += 1;
                }
            }
            c => {
                out.push(c as char);
                i += 1;
            }
        }
    }
    out
}
