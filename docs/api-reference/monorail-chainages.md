# Monorail Chainages

## Overview

Monorail Chainages represent installed sections of service monorail associated with blocks, measured in metres, and attributed to a crew.

**Base URL:** `/api/blocks/{id}/monorail

**Related Resources:**

- None

---

## Monorail Chainage Object
```json
{
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "length_metres": 55,
    "starting_position_metres": 1200,
    "block_id":"550e8400-e29b-41d4-a716-446655440222",
    "crew_completed": "550e8400-e29b-41d4-a716-446655441234",
    "created_at": "2024-01-10T08:30:00Z",
    "updated_at": "2024-01-10T08:30:00Z",
}
```

### Attributes
| Attribute | Type | Description|
|-----------|------|------------|
| `id` | string | Unique identifier (UUID) |
| `length_metres` | number | Length of the section in metres |
| `starting_position_metres` | number | Chainage the section starts at |
| `block_id` | string | Associated Block ID (UUID) |
| `crew_completed` | string | ID of the Crew that completed the monorail installation (UUID) |
| `created_at` | string | Creation timestamp (ISO 8601 format) |
| `updated_at` | string | Last update timestamp (ISO 8601 format) |

---

## List All Monorail Chainages

Retrieve a list of all monorail chainages.
```http
GET /api/blocks/{id}/monorail
```

### Path Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `id` | string | Block ID (UUID) |

### Request Example

=== "cURL"
```bash
    curl -X GET "https://localhost:8000/api/blocks/550e8400-e29b-41d4-a716-446655440222/monorail \
      -H "Authorization: Bearer YOUR_TOKEN" \
      -H "Content-Type: application/json"
```

### Response

**Status Code:** `200 OK`
```json
{
  "monorail_chainages": [
    {
        "id": "550e8400-e29b-41d4-a716-446655440000",
        "length_metres": 55,
        "starting_position": 1200,
        "block_id":"550e8400-e29b-41d4-a716-446655440222",
        "crew_completed": "550e8400-e29b-41d4-a716-446655441234",
        "created_at": "2024-01-10T08:30:00Z",
        "updated_at": "2024-01-10T08:30:00Z",
    }
  ]
}
```

---

## Get a Monorail Chainage

Retrieve details of a specific monorail chainage by ID.
```http
GET /api/blocks/{block_id}/monorail/{id}
```

### Path Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `id` | string | Monorail Chainage ID (UUID) |
| `block_id` | string | Associated Block ID (UUID) |

### Request Example
```bash
curl -X GET "https://localhost:8000/api/blocks/550e8400-e29b-41d4-a716-446655440000/monorail/550e8400-e29b-41d4-a716-446655440222" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json"
```

### Response

**Status Code:** `200 OK`
```json
{
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "length_metres": 55,
    "starting_position_metres": 1200,
    "block_id":"550e8400-e29b-41d4-a716-446655440222",
    "crew_completed": "550e8400-e29b-41d4-a716-446655441234",
    "created_at": "2024-01-10T08:30:00Z",
    "updated_at": "2024-01-10T08:30:00Z",
}
```

---

## Create a Monorail Chainage
```http
POST /api/blocks/{id}/monorail
```

### Path Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `id` | string | Block ID (UUID) |

### Request Body

| Field | Type | Required | Description|
|-------|------|----------|------------|
| `length_metres` | number | Yes | Monorail segment length |
| `starting_position_metres` | number | Yes | Starting position as chainage |
| `crew_completed` | string | Yes | ID of the Crew that completed the monorail installation (UUID) |

### Request Example
```bash
curl -X POST "https://localhost:8000/api/blocks/550e8400-e29b-41d4-a716-446655440222/monorail" \
    -H "Authorisation: Bearer YOUR_TOKEN" \
    -H "Content-Type: application/json" \
    -d '{
        "length_metres": 5,
        "starting_position_metres": 1250,
        "crew_completed": "550e8400-e29b-41d4-a716-446655441234"
    }'
```

### Response

**Status Code:** `201 Created`
```json
{
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "length_mtres": 5,
    "starting_position_metres": 1250,
    "block_id": "550e8400-e29b-41d4-a716-446655440222",
    "crew_completed": "550e8400-e29b-41d4-a716-446655441234",
    "created_at": "2024-01-10T08:30:00Z",
    "updated_at": "2024-01-10T08:30:00Z",
}
```

---

## Update a Monorail Chainage
Update an existing monorail chainage.
```http
PUT /api/blocks/{block_id}/monorail/{id}
```

### Path Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `id` | string | Monorail Chainage ID (UUID) |
| `block_id` | string | Associated Block ID (UUID) |

### Request Body

Include only the fields you want to update.

### Request Example
```bash
curl -X PUT "https://localhost:8000/api/blocks/550e8400-e29b-41d4-a716-446655440000/monorail/550e8400-e29b-41d4-a716-44665544222" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "length_metres": 10
  }'
```

### Response

**Status Code:** `200 OK`
```json
{
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "length_metres": 10,
    "starting_position_metres": 1250,
    "block_id": "550e8400-e29b-41d4-a716-446655440222",
    "crew_completed": "550e8400-e29b-41d4-a716-446655441234",
    "created_at": "2024-01-10T08:30:00Z",
    "updated_at": "2024-01-10T08:30:00Z",
}
```

## Delete a Monorail Chainage

Delete a monorail chainage. This operation cannot be undone.
```http
DELETE /api/blocks/{block_id}/monorail/{id}
```

!!! warning "Loss of Data"
    Ensure you have backed up any critical data before proceeding.

### Path Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `id` | string | Monorail Chainage ID (UUID) |
| `block_id` | string | Associated Block ID (UUID) |

### Request Example
```bash
curl -X DELETE "https://localhost:8000/blocks/550e8400-e29b-41d4-a716-446655440000/monorail/550e8400-e29b-41d4-a716-446655440222" \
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

Block or Monorail Chainage not found.

### 422 Unprocessable Entity

Request data fails business logic validation.