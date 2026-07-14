# Task Templates

## Overview

Task Templates represent a pre-configured tasks to make creating repetitive easier.

**Base URL:** `/api/task_templates`

**Related Resources:**

- None

---

## Task Template Object
```json
{
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "name": "Build Cogs",
    "detail": "Erect cog timbers at this location",
    "warning_distance_metres": 100,
    "alarm_distance_metres": 10,
    "workgroup": "Operations",
    "created_at": "2024-01-10T08:30:00Z",
    "updated_at": "2024-01-10T08:30:00Z",
}
```

### Attributes
| Attribute | Type | Description|
|-----------|------|------------|
| `id` | string | Unique identifier (UUID) |
| `name` | string | Task Template name |
| `detail` | string | Description of the task |
| `warning_distance_metres` | number | Minimum distance to the current longwall chainage for a warning |
| `alarm_distance_metres` | number | Minimum distance to the current longwall chainage for an alarm | 
| `workgroup` | string | Unit the work belongs to |
| `created_at` | string | Creation timestamp (ISO 8601 format) |
| `updated_at` | string | Last update timestamp (ISO 8601 format) |

---

## List All Task Templates

Retrieve a list of all task templates.
```http
GET /api/task_templates
```

### Request Example

=== "cURL"
```bash
    curl -X GET "https://localhost:8000/api/task_templates \
      -H "Authorization: Bearer YOUR_TOKEN" \
      -H "Content-Type: application/json"
```

### Response

**Status Code:** `200 OK`
```json
{
  "task_templates": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "name": "Build Cogs",
      "detail": "Erect cog timbers at this location",
      "warning_distance_metres": 100,
      "alarm_distance_metres": 10,
      "workgroup": "Operations",
      "created_at": "2024-01-10T08:30:00Z",
      "updated_at": "2024-01-10T08:30:00Z",
    }
  ]
}
```

---

## Get a Task Template

Retrieve details of a specific task template by ID.
```http
GET /api/task_templates/{id}
```

### Path Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `id` | string | Task Template ID (UUID) |

### Request Example
```bash
curl -X GET "https://localhost:8000/api/task_templates/550e8400-e29b-41d4-a716-446655440000" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json"
```

### Response

**Status Code:** `200 OK`
```json
{
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "name": "Build Cogs",
    "detail": "Erect cog timbers at this location",
    "warning_distance_metres": 100,
    "alarm_distance_metres": 10,
    "workgroup": "Operations",
    "created_at": "2024-01-10T08:30:00Z",
    "updated_at": "2024-01-10T08:30:00Z",
}
```

---

## Create a Task Template
```http
POST /api/task_templates
```

### Request Body

| Field | Type | Required | Description|
|-------|------|----------|------------|
| `name` | string | Yes | Task Template name |
| `detail` | string | Yes | Description of task |
| `warning_distance_metres` | number | Yes | Distance to warn at |
| `alarm_distance_metres` | number | Yes | Distance to alarm at |
| `workgroup` | string | Yes | Unit the work belongs to |
| `colour` | string | Yes | Unique crew colour |

### Request Example
```bash
curl -X POST "https://localhost:8000/api/task_templates" \
    -H "Authorisation: Bearer YOUR_TOKEN" \
    -H "Content-Type: application/json" \
    -d '{
        "name": "Muck Sump",
        "detail": "Clean out the sump",
        "warning_distnace": 50,
        "alarm_distance_metres": 6,
        "workgroup": "Electrical"
    }'
```

### Response

**Status Code:** `201 Created`
```json
{
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "name": "Muck Sump",
    "detail": "Clean out sump",
    "warning_distance_metres": 50,
    "alarm_distance_metres": 6,
    "workgroup": "Electrical",
    "created_at": "2024-01-10T08:30:00Z",
    "updated_at": "2024-01-10T08:30:00Z",
}
```

---

## Update a Task Template
Update an existing task template.
```http
PUT /api/task_templates/{id}
```

### Path Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `id` | string | Task Template ID (UUID) |

### Request Body

Include only the fields you want to update.

### Request Example
```bash
curl -X PUT "https://localhost:8000/api/task_templates/550e8400-e29b-41d4-a716-446655440000" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "warning_distance_metres": 80
  }'
```

### Response

**Status Code:** `200 OK`
```json
{
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "name": "Muck Sump",
    "detail": "Clean out sump",
    "warning_distance_metres": 80,
    "alarm_distance_metres": 6,
    "workgroup": "Electrical",
    "created_at": "2024-01-10T08:30:00Z",
    "updated_at": "2024-01-10T08:30:00Z",
}
```

## Delete a Task Template

Delete a task template. This operation cannot be undone.
```http
DELETE /api/task_templates/{id}
```

!!! warning "Loss of Data"
     Ensure you have backed up any critical data before proceeding.

### Path Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `id` | string | Task Template ID (UUID) |

### Request Example
```bash
curl -X DELETE "https://localhost:8000/task_templates/550e8400-e29b-41d4-a716-446655440000" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### Response

**Status Code:** `204 No Content`

---

## Error Responses

### 400 Bad Request

Invalid request data.

### 401 Unauthorized

Missing or invalid authentication credentials.

### 404 Not Found

Crew not found.

### 422 Unprocessable Entity

Request data fails business logic validation.