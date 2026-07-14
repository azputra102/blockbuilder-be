// use crate::blocks::block_response::BlockResponse;
// use crate::blocks::block_status::BlockStatus;
// use crate::blocks::blocks_api::BlocksApi;
// use crate::blocks::setup_new_block_request::SetupNewBlockRequest;
// use crate::blocks::update_block_request::UpdateBlockRequest;
// use crate::helpers::spawn_app;
// use claims::assert_some;
// use reqwest::StatusCode;
// use reqwest::header::HeaderMap;
// use uuid::Uuid;

// // #[tokio::test]
// // async fn non_existing_user_is_rejected() {
// //     let app = spawn_app().await;
// //     let setup_block = SetupNewBlockRequest {
// //         title: "LW101".to_string(),
// //         length: 2500,
// //     };
// //     let username = Uuid::new_v4().to_string();
// //     let password = Uuid::new_v4().to_string();

// //     let client = reqwest::Client::new();
// //     let response = client
// //         .post(format!("{}/api/blocks", app.address))
// //         .header("Content-Type", "application/json")
// //         .basic_auth(username, Some(password))
// //         .json(&setup_block)
// //         .send()
// //         .await
// //         .expect("Failed to execute request.");

// //     assert_eq!(response.status(), StatusCode::UNAUTHORIZED);
// //     assert_eq!(
// //         r#"Basic realm="blocks""#,
// //         response.headers()["WWW-Authenticate"]
// //     );
// // }

// // #[tokio::test]
// // async fn requests_without_authorization_are_rejected() {
// //     let app = spawn_app().await;
// //     let setup_block = SetupNewBlockRequest {
// //         title: "LW101".to_string(),
// //         length: 2500,
// //     };

// //     let client = reqwest::Client::new();
// //     let response = client
// //         .post(format!("{}/api/blocks", app.address))
// //         .header("Content-Type", "application/json")
// //         .json(&setup_block)
// //         .send()
// //         .await
// //         .expect("Failed to execute request.");

// //     assert_eq!(response.status(), StatusCode::UNAUTHORIZED);
// // }

// #[tokio::test]
// async fn setup_fails_if_there_is_a_fatal_database_error() {
//     let app = spawn_app().await;
//     // Sabotage the database
//     sqlx::query!("ALTER TABLE blocks DROP COLUMN title;")
//         .execute(&app.db_pool)
//         .await
//         .unwrap();
//     let api = BlocksApi::new(app).await;

//     let setup_block = SetupNewBlockRequest {
//         title: "LW101".to_string(),
//         total_length_metres: 2500,
//     };

//     api.setup(&setup_block).await;

//     let (status, _, _) = api.setup(&setup_block).await;

//     assert_eq!(status, StatusCode::INTERNAL_SERVER_ERROR);
// }

// #[tokio::test]
// async fn given_i_am_planner_when_i_setup_a_block() {
//     let app = spawn_app().await;
//     let api = BlocksApi::new(app).await;
//     let setup_block = SetupNewBlockRequest {
//         title: "LW101".to_string(),
//         total_length_metres: 2500,
//     };

//     let (status, headers, block) = api.setup(&setup_block).await;

//     let block = it_should_setup_a_new_block(status, block);
//     it_should_allocate_a_new_id(&block);
//     it_should_show_where_to_locate_new_block(headers, &block);
//     it_should_confirm_block_details(&block, &setup_block);
// }

// #[tokio::test]
// async fn given_i_have_setup_a_block_when_i_check_a_blocks_details() {
//     let app = spawn_app().await;
//     let api = BlocksApi::new(app).await;
//     let block_titles = vec!["Test 1", "Test 2"];

//     for title in block_titles {
//         let setup_block = SetupNewBlockRequest {
//             title: title.to_string(),
//             total_length_metres: 2500,
//         };

//         let (_, headers, _) = api.setup(&setup_block).await;

//         let new_block_location = headers.get("Location").unwrap().to_str().unwrap();

//         let (status, _, block) = api.get_by_location(new_block_location).await;

//         let block = it_should_find_the_new_block(status, block);
//         it_should_confirm_block_details(&block, &setup_block);
//     }
// }

// #[tokio::test]
// async fn given_i_have_the_wrong_id_when_i_check_a_blocks_details() {
//     let app = spawn_app().await;
//     let api = BlocksApi::new(app).await;
//     let wrong_id = Uuid::new_v4();

//     let (status, _, _) = api.get(wrong_id).await;

//     it_should_not_find_the_block(status);
// }

// #[tokio::test]
// async fn given_i_have_multiple_blocks_when_i_list_all_blocks() {
//     let app = spawn_app().await;
//     let api = BlocksApi::new(app).await;
//     let new_blocks = vec![
//         SetupNewBlockRequest {
//             title: "Test 1".to_string(),
//             total_length_metres: 1000,
//         },
//         SetupNewBlockRequest {
//             title: "Test 2".to_string(),
//             total_length_metres: 2000,
//         },
//     ];

//     for block in &new_blocks {
//         api.setup(&block).await;
//     }

//     let (status, _, blocks) = api.list().await;

//     let blocks = it_should_find_the_blocks(status, blocks);
//     it_should_confirm_block_count(&blocks);
//     for (index, block) in blocks.iter().enumerate() {
//         it_should_confirm_block_details(&block, new_blocks.get(index).unwrap());
//     }
// }

// #[tokio::test]
// async fn given_i_am_a_planner_when_i_remove_a_block() {
//     let app = spawn_app().await;
//     let api = BlocksApi::new(app).await;
//     let setup_block = SetupNewBlockRequest {
//         title: "LW101".to_string(),
//         total_length_metres: 2500,
//     };

//     let (_, _, block) = api.setup(&setup_block).await;
//     let block_id = block.unwrap().id;

//     let (_, _, blocks) = api.list().await;
//     let original_block_count = blocks.unwrap().len();

//     let (status, _, _) = api.remove(block_id).await;

//     let (_, _, blocks) = api.list().await;
//     let block_count = blocks.unwrap().len();

//     it_should_delete_the_block(status);
//     it_should_reduce_the_total_blocks(original_block_count, block_count);
// }

// #[tokio::test]
// async fn given_i_have_setup_a_block_when_i_update_its_details() {
//     let app = spawn_app().await;
//     let api = BlocksApi::new(app).await;
//     let setup_block = SetupNewBlockRequest {
//         title: "LW101".to_string(),
//         total_length_metres: 2500,
//     };

//     let (_, _, block) = api.setup(&setup_block).await;
//     let block_id = block.unwrap().id;

//     let new_title = "LW102".to_string();
//     let new_length = 3000;
//     let new_status = BlockStatus::InProgress;
//     let new_chainage = 1423;

//     let update_request = UpdateBlockRequest {
//         title: Some(new_title),
//         total_length_metres: Some(new_length),
//         status: Some(new_status),
//         current_chainage_metres: Some(new_chainage),
//     };

//     let (status, _, updated_block) = api.update(block_id, &update_request).await;

//     let updated_block = it_should_update_the_block(status, updated_block);
//     it_should_confirm_details_were_updated(&updated_block, &update_request);
// }

// fn it_should_confirm_details_were_updated(response: &BlockResponse, request: &UpdateBlockRequest) {
//     assert!(response.title.eq(request.title.as_ref().unwrap()));
//     assert!(
//         response
//             .total_length_metres
//             .eq(request.total_length_metres.as_ref().unwrap())
//     );
//     assert_eq!(Some(response.status.clone()), request.status);
//     assert_eq!(
//         Some(response.current_chainage_metres),
//         request.current_chainage_metres
//     );
// }

// fn it_should_update_the_block(status: StatusCode, block: Option<BlockResponse>) -> BlockResponse {
//     assert_eq!(status, StatusCode::OK);
//     assert_some!(block.clone());
//     block.unwrap()
// }

// fn it_should_reduce_the_total_blocks(original_block_count: usize, new_block_count: usize) {
//     assert_eq!(original_block_count - 1, new_block_count);
// }

// fn it_should_delete_the_block(status: StatusCode) {
//     assert_eq!(status, StatusCode::NO_CONTENT);
// }

// fn it_should_confirm_block_count(response: &Vec<BlockResponse>) {
//     assert_eq!(2, response.len());
// }

// fn it_should_find_the_blocks(
//     status: StatusCode,
//     blocks: Option<Vec<BlockResponse>>,
// ) -> Vec<BlockResponse> {
//     assert_eq!(status, StatusCode::OK);
//     assert_some!(blocks.clone());
//     blocks.unwrap()
// }

// fn it_should_not_find_the_block(status: StatusCode) {
//     assert_eq!(status, StatusCode::NOT_FOUND);
// }

// fn it_should_setup_a_new_block(status: StatusCode, block: Option<BlockResponse>) -> BlockResponse {
//     assert_eq!(status, StatusCode::CREATED);
//     assert_some!(block.clone());
//     block.unwrap()
// }

// fn it_should_allocate_a_new_id(block: &BlockResponse) {
//     assert_ne!(block.id, Uuid::nil());
// }

// fn it_should_show_where_to_locate_new_block(headers: HeaderMap, block: &BlockResponse) {
//     let location = headers.get("Location");
//     assert_some!(location);
//     assert_eq!(
//         location.unwrap().to_str().unwrap(),
//         &format!("/api/blocks/{}", block.id)
//     );
// }

// fn it_should_confirm_block_details(response: &BlockResponse, request: &SetupNewBlockRequest) {
//     assert_eq!(response.title, request.title);
//     assert_eq!(response.total_length_metres, request.total_length_metres);
//     assert_eq!(response.status.to_string(), "draft");
//     assert_eq!(response.current_chainage_metres, 0);
//     // assert_gt!(
//     //     response.created_at,
//     //     Utc::now() - chrono::Duration::seconds(1)
//     // );
//     // assert_gt!(
//     //     response.updated_at,
//     //     Utc::now() - chrono::Duration::seconds(1)
//     // );
// }

// fn it_should_find_the_new_block(status: StatusCode, block: Option<BlockResponse>) -> BlockResponse {
//     assert_eq!(status, StatusCode::OK);
//     assert_some!(block.clone());
//     block.unwrap()
// }
