// use serde_json::json;

// use crate::helpers::spawn_app;

// #[tokio::test]
// async fn task_templates_returns_a_201_for_valid_data() {
//     // Arrange
//     let test_app = spawn_app().await;
//     let body = json!({
//         "name": "Move Tx",
//         "detail": "Move the transformer to the next cut through",
//         "warning_distance_metres": 50,
//         "alarm_distance_metres": 10,
//         "workgroup": "Electrical"
//     });

//     // Act
//     let response = test_app.post_task_template(body).await;

//     // Assert
//     assert_eq!(201, response.status().as_u16());
//     let saved = sqlx::query!(
//         "SELECT name, detail, warning_distance_metres, alarm_distance_metres, workgroup FROM task_templates",
//     )
//     .fetch_one(&test_app.db_pool)
//     .await
//     .expect("Failed to fetch saved task template.");
//     assert_eq!(saved.name, "Move Tx");
//     assert_eq!(saved.detail, "Move the transformer to the next cut through");
//     assert_eq!(saved.warning_distance_metres, 50);
//     assert_eq!(saved.alarm_distance_metres, 10);
//     assert_eq!(saved.workgroup, "Electrical");
// }
