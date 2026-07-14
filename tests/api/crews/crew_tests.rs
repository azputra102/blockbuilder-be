// use crate::helpers::spawn_app;
// use claims::assert_some;
// use reqwest::StatusCode;
// use reqwest::header::HeaderMap;
// use uuid::Uuid;

// #[derive(serde::Serialize)]
// pub struct CreateCrewRequest {
//     pub name: String,
//     pub colour: String,
// }

// #[derive(serde::Deserialize, Clone)]
// pub struct CreateCrewResponse {
//     pub id: Uuid,
//     pub name: String,
//     pub colour: String,
// }

// #[tokio::test]
// async fn given_i_am_a_planner_when_i_create_a_crew() {
//     let app = spawn_app().await;
//     let client = reqwest::Client::new();

//     let new_crew = CreateCrewRequest {
//         name: "Test name".to_string(),
//         colour: "Test colour".to_string(),
//     };

//     let response = client
//         .post(&format!("{}/api/crews", &app.address))
//         .json(&new_crew)
//         .send()
//         .await
//         .unwrap();

//     let status = response.status().clone();
//     let headers = response.headers().clone();
//     let crew = response.json::<CreateCrewResponse>().await.ok();

//     let crew = it_should_create_the_new_crew(status, crew);
//     it_should_show_where_to_locate_new_crew(headers, &crew);
//     it_should_allocate_a_new_id(&crew);
//     it_should_confirm_the_new_crew_details(&crew, &new_crew);
// }

// #[tokio::test]
// async fn given_i_have_created_a_crew_when_i_check_its_details() {
//     let app = spawn_app().await;
//     let client = reqwest::Client::new();
//     let test_crews = vec![
//         CreateCrewRequest {
//             name: "Test 1".to_string(),
//             colour: "#343434".to_string(),
//         },
//         CreateCrewRequest {
//             name: "Test 2".to_string(),
//             colour: "#555555".to_string(),
//         },
//     ];

//     for crew in test_crews {
//         let response = client
//             .post(&format!("{}/api/crews", &app.address))
//             .json(&crew)
//             .send()
//             .await
//             .unwrap();

//         let location = response
//             .headers()
//             .get("Location")
//             .unwrap()
//             .to_str()
//             .unwrap();

//         let response = client
//             .get(&format!("{}{}", &app.address, location))
//             .send()
//             .await
//             .unwrap();

//         let status = response.status().clone();
//         let new_crew = response.json::<CreateCrewResponse>().await.ok();

//         let new_crew = it_should_find_the_new_crew(status, new_crew);
//         it_should_confirm_the_new_crew_details(&new_crew, &crew);
//     }
// }

// fn it_should_find_the_new_crew(
//     status_code: StatusCode,
//     crew: Option<CreateCrewResponse>,
// ) -> CreateCrewResponse {
//     assert_eq!(status_code, StatusCode::OK);
//     assert_some!(crew.clone());
//     crew.unwrap()
// }

// fn it_should_show_where_to_locate_new_crew(headers: HeaderMap, crew: &CreateCrewResponse) {
//     let location = headers.get("Location");
//     assert_some!(location);
//     assert_eq!(
//         location.unwrap().to_str().unwrap(),
//         &format!("/api/crews/{}", crew.id)
//     );
// }

// fn it_should_create_the_new_crew(
//     status: StatusCode,
//     crew: Option<CreateCrewResponse>,
// ) -> CreateCrewResponse {
//     assert_eq!(status, StatusCode::CREATED);
//     assert_some!(crew.clone());
//     crew.unwrap()
// }

// fn it_should_allocate_a_new_id(crew: &CreateCrewResponse) {
//     assert_ne!(crew.id, Uuid::nil());
// }

// fn it_should_confirm_the_new_crew_details(
//     response: &CreateCrewResponse,
//     request: &CreateCrewRequest,
// ) {
//     assert_eq!(response.name, request.name);
//     assert_eq!(response.colour, request.colour);
// }
