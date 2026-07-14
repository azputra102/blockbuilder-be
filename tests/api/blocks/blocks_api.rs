use crate::blocks::BlockResponse;
use crate::blocks::setup_new_block_request::SetupNewBlockRequest;
use crate::blocks::update_block_request::UpdateBlockRequest;
use crate::helpers::{TestApp, User, UserBody};
use reqwest::header::HeaderMap;
use reqwest::{Response, StatusCode};
use uuid::Uuid;

pub struct BlocksApi {
    pub app: TestApp,
    pub client: reqwest::Client,
}

impl BlocksApi {
    pub async fn new(app: TestApp) -> Self {
        Self {
            app,
            client: reqwest::Client::new(),
        }
    }

    pub async fn setup(
        &self,
        setup_block: &SetupNewBlockRequest,
    ) -> (StatusCode, HeaderMap, Option<BlockResponse>) {
        let user_credentials = self
            .client
            .post(&format!("{}/api/auth/register", &self.app.address))
            .header("Content-Type", "application/json")
            .json(&serde_json::json!({
                        "user": {
                            "username": "lw_tester",
                            "email": "building_more@blockbuilder.com",
                            "password": "buildblocks"
            }
                    }))
            .send()
            .await
            .expect("Failed to execute request.");

        println!("User login response status: {}", user_credentials.status());

        let user_credentials: UserBody<User> = user_credentials
            .json()
            .await
            .expect("Failed to parse user credentials.");

        println!("User token: {}", user_credentials.user.token);

        let response = self
            .client
            .post(&format!("{}/api/blocks", &self.app.address))
            .header("Content-Type", "application/json")
            .header(
                "Authorization",
                format!("Bearer {}", user_credentials.user.token),
            )
            .json(&setup_block)
            .send()
            .await
            .expect("Failed to execute request.");

        let headers = response.headers().clone();
        let status = response.status().clone();
        let block = response.json::<BlockResponse>().await.ok();

        (status, headers, block)
    }

    pub async fn get(&self, id: Uuid) -> (StatusCode, HeaderMap, Response) {
        let response = self
            .client
            .get(&format!("{}/api/blocks/{}", &self.app.address, id))
            .send()
            .await
            .expect("Failed to execute request.");

        let headers = response.headers().clone();
        let status = response.status();

        (status, headers, response)
    }

    pub async fn get_by_location(
        &self,
        location: &str,
    ) -> (StatusCode, HeaderMap, Option<BlockResponse>) {
        let response = self
            .client
            .get(&format!("{}{}", &self.app.address, location))
            .send()
            .await
            .expect("Failed to execute request.");

        let headers = response.headers().clone();
        let status = response.status().clone();
        let block = response.json::<BlockResponse>().await.ok();

        (status, headers, block)
    }

    pub async fn list(&self) -> (StatusCode, HeaderMap, Option<Vec<BlockResponse>>) {
        let response = self
            .client
            .get(&format!("{}/api/blocks", &self.app.address))
            .send()
            .await
            .expect("Failed to execute request.");

        let headers = response.headers().clone();
        let status = response.status().clone();
        let blocks = response.json::<Vec<BlockResponse>>().await.ok();

        (status, headers, blocks)
    }

    pub async fn update(
        &self,
        id: Uuid,
        update_request: &UpdateBlockRequest,
    ) -> (StatusCode, HeaderMap, Option<BlockResponse>) {
        let response = self
            .client
            .patch(&format!("{}/api/blocks/{}", &self.app.address, id))
            .json(&update_request)
            .send()
            .await
            .expect("Failed to execute request.");

        let headers = response.headers().clone();
        let status = response.status().clone();
        let block = response.json::<BlockResponse>().await.ok();

        (status, headers, block)
    }

    pub async fn remove(&self, id: Uuid) -> (StatusCode, HeaderMap, Response) {
        let response = self
            .client
            .delete(&format!("{}/api/blocks/{}", &self.app.address, id))
            .send()
            .await
            .expect("Failed to execute request.");

        let headers = response.headers().clone();
        let status = response.status();
        (status, headers, response)
    }
}
