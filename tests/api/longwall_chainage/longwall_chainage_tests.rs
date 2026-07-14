// use crate::blocks::{BlocksApi, SetupNewBlockRequest};
// use crate::crews::{CreateCrewRequest, CreateCrewResponse};
// use crate::helpers::spawn_app;
// use crate::longwall_chainage::add_longwall_chainage_request::AddLongwallChainageRequest;
// use crate::longwall_chainage::longwall_chainage_response::LongwallChainageResponse;
// use claims::assert_some;
// use reqwest::StatusCode;
// use reqwest::header::HeaderMap;
// use uuid::Uuid;

// #[tokio::test]
// async fn given_i_am_planner_when_i_add_longwall_chainage_to_a_block() {
//     let app = spawn_app().await;
//     let client = reqwest::Client::new();
//     let block_api = BlocksApi::new(app.clone()).await;

//     let setup_block = SetupNewBlockRequest {
//         title: "LW101".to_string(),
//         total_length_metres: 2500,
//     };

//     let (_, _, block) = block_api.setup(&setup_block).await;
//     let block_id = block.unwrap().id;

//     let new_crew = CreateCrewRequest {
//         name: "Crew A".to_string(),
//         colour: "#445566".to_string(),
//     };

//     let crew_response = client
//         .post(&format!("{}/api/crews", app.address))
//         .json(&new_crew)
//         .send()
//         .await
//         .unwrap();

//     let chainage_to_add = AddLongwallChainageRequest {
//         length_metres: 55,
//         starting_position_metres: 100,
//         crew_completed: crew_response.json::<CreateCrewResponse>().await.unwrap().id,
//     };

//     let response = client
//         .post(&format!(
//             "{}/api/blocks/{}/chainages",
//             app.address, block_id
//         ))
//         .json(&chainage_to_add)
//         .send()
//         .await
//         .unwrap();

//     let status = response.status().clone();
//     let headers = response.headers().clone();
//     let chainage = response.json::<LongwallChainageResponse>().await.ok();

//     let chainage = it_should_add_the_chainage(status, chainage);
//     it_should_allocate_a_new_id(&chainage);
//     it_should_show_me_where_to_locate_new_longwall_chainage(headers, &chainage);
//     it_should_confirm_longwall_chainage_details(&chainage, &chainage_to_add);
// }

// #[tokio::test]
// async fn given_i_have_added_a_longwall_chainage_when_i_check_its_details() {
//     let app = spawn_app().await;
//     let block_api = BlocksApi::new(app.clone()).await;
//     let client = reqwest::Client::new();

//     let setup_block = SetupNewBlockRequest {
//         title: "LW101".to_string(),
//         total_length_metres: 2500,
//     };

//     let (_, _, block) = block_api.setup(&setup_block).await;
//     let block_id = block.unwrap().id;

//     let new_crew = CreateCrewRequest {
//         name: "Crew A".to_string(),
//         colour: "#445566".to_string(),
//     };

//     let crew_response = client
//         .post(&format!("{}/api/crews", app.address))
//         .json(&new_crew)
//         .send()
//         .await
//         .unwrap();

//     let add_chainage = AddLongwallChainageRequest {
//         length_metres: 55,
//         starting_position_metres: 100,
//         crew_completed: crew_response.json::<CreateCrewResponse>().await.unwrap().id,
//     };
//     let response = client
//         .post(&format!(
//             "{}/api/blocks/{}/chainages",
//             app.address, block_id
//         ))
//         .json(&add_chainage)
//         .send()
//         .await
//         .unwrap();

//     let location = response
//         .headers()
//         .get("Location")
//         .unwrap()
//         .to_str()
//         .unwrap()
//         .to_string();

//     println!("Location: {}{}", &app.address, location);
//     let response = client
//         .get(&format!("{}{}", &app.address, location))
//         .send()
//         .await
//         .unwrap();
//     let status = response.status().clone();
//     let chainage = response.json::<LongwallChainageResponse>().await.ok();

//     let _chainage = it_should_find_the_new_chainage(status, chainage);
//     //it_should_confirm_longwall_chainage_details(&chainage, &add_chainage);
// }

// fn it_should_find_the_new_chainage(
//     status: StatusCode,
//     chainage: Option<LongwallChainageResponse>,
// ) -> LongwallChainageResponse {
//     assert_eq!(status, StatusCode::OK);
//     assert_some!(chainage.clone());
//     chainage.unwrap()
// }

// fn it_should_confirm_longwall_chainage_details(
//     response: &LongwallChainageResponse,
//     request: &AddLongwallChainageRequest,
// ) {
//     assert_eq!(response.length_metres, request.length_metres);
//     assert_eq!(
//         response.starting_position_metres,
//         request.starting_position_metres
//     );
// }

// fn it_should_show_me_where_to_locate_new_longwall_chainage(
//     headers: HeaderMap,
//     chainage: &LongwallChainageResponse,
// ) {
//     let location = headers.get("Location");
//     assert_some!(location);
//     assert_eq!(
//         location.unwrap().to_str().unwrap(),
//         &format!(
//             "/api/blocks/{}/chainages/{}",
//             chainage.block_id, chainage.id
//         )
//     );
// }

// fn it_should_add_the_chainage(
//     status: StatusCode,
//     chainage: Option<LongwallChainageResponse>,
// ) -> LongwallChainageResponse {
//     assert_eq!(status, StatusCode::CREATED);
//     assert_some!(chainage.clone());
//     chainage.unwrap()
// }

// fn it_should_allocate_a_new_id(chainage: &LongwallChainageResponse) {
//     assert_ne!(chainage.id, Uuid::nil());
// }
