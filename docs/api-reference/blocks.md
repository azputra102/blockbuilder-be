# Blocks

## Overview

Blocks represent the primary organisational units in the BlockBuilder system, corresponding to a physical longwall block. Each block can contain multiple tasks, pillars, and chainage records.

**Base URL:** `/api/blocks`

**Related Resources:**

- [Tasks](tasks.md) - Work items associated with blocks
- [Pillars](pillars.md) - Support structure within blocks
- [Longwall Chainage](longwall-chainages.md) - Mined longwall segments
- [Monorail Chainage](monorail-chainages.md) - Installed monorail segments

---

## Block Object
```json
    {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "title": "LW101",
      "status": "in progress",
      "total_length_metres": 3000,
      "current_chainage_metres": 1500,
      "created_at": "2024-01-10T08:30:00Z",
      "updated_at": "2024-01-10T08:30:00Z",
    }
```

### Attributes
| Attribute | Type | Description|
|-----------|------|------------|
| `id` | string | Unique identifier (UUID) |
| `title` | string | Block title |
| `status` | string | Current status: `draft`, `in progress`, `completed` |
| `total_length_metres` | number | Block length in metres |
| `current_chainage_metres` | number | Block mined position in metres |
| `created_at` | string | Creation timestamp (ISO 8601 format) |
| `updated_at` | string | Last update timestamp (ISO 8601 format) |

---

## List All Blocks

Retrieve a list of all blocks.
```http
GET /api/blocks
```

### Request Example

=== "cURL"
```bash
    curl -X GET "https://localhost:8000/api/blocks \
      -H "Authorization: Bearer YOUR_TOKEN" \
      -H "Content-Type: application/json"
```

### Response

**Status Code:** `200 OK`
```json
{
  "blocks": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "title": "LW101",
      "status": "in progress",
      "total_length_metres": 3000,
      "current_chainage_metres": 1500,
      "created_at": "2024-01-10T08:30:00Z",
      "updated_at": "2024-01-10T08:30:00Z",
    }
  ]
}
```

---

## Get a Block

Retrieve details of a specific block by ID.
```http
GET /api/blocks/{id}
```

### Path Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `id` | string | Block ID (UUID) |

### Request Example
```bash
curl -X GET "https://localhost:8000/api/blocks/550e8400-e29b-41d4-a716-446655440000" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json"
```

### Response

**Status Code:** `200 OK`
```json
{
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "title": "LW101",
    "status": "in progress",
    "total_length_metres": 3000,
    "current_chainage_metres": 1500,
    "created_at": "2024-01-10T08:30:00Z",
    "updated_at": "2024-01-10T08:30:00Z",
}
```

---

## Create a Block
```http
POST /api/blocks
```

### Request Body

| Field | Type | Required | Description|
|-------|------|----------|------------|
| `title` | string | Yes | Block title |
| `total_length_metres` | number | Yes | Block length in metres |

### Request Example
```bash
curl -X POST "https://localhost:8000/api/blocks" \
    -H "Authorisation: Bearer YOUR_TOKEN" \
    -H "Content-Type: application/json" \
    -d '{
        "title": "LW101",
        "total_length_metres": 1200
    }'
```

### Response

**Status Code:** `201 Created`
```json
{
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "title": "LW101",
    "status": "in progress",
    "total_length_metres": 3000,
    "current_chainage_metres": 1500,
    "created_at": "2024-01-10T08:30:00Z",
    "updated_at": "2024-01-10T08:30:00Z",
}
```

---

## Update a Block
Update an existing block.
```http
PUT /api/blocks/{id}
```

### Path Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `id` | string | Block ID (UUID) |

### Request Body

Include only the fields you want to update.

### Request Example
```bash
curl -X PUT "https://localhost:8000/api/blocks/550e8400-e29b-41d4-a716-446655440000" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "status": "completed"
  }'
```

### Response

**Status Code:** `200 OK`
```json
{
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "title": "LW101",
    "status": "in progress",
    "total_length_metres": 3000,
    "current_chainage_metres": 1500,
    "created_at": "2024-01-10T08:30:00Z",
    "updated_at": "2024-01-10T08:30:00Z",
}
```

## Delete a Block

Delete a block. This operation cannot be undone.
```http
DELETE /api/blocks/{id}
```

!!! warning "Cascading Deletion"
    Deleting a block will also delete all associated tasks, pillars, and chainage records. Ensure you have backed up any critical data before proceeding.

### Path Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `id` | string | Block ID (UUID) |

### Request Example
```bash
curl -X DELETE "https://localhost:8000/blocks/550e8400-e29b-41d4-a716-446655440000" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### Response

**Status Code:** `204 No Content`

---

## Nested Resources

### List Block Tasks

Get all tasks associated with a specific block.
```http
GET /api/blocks/{id}/tasks
```

See [Tasks](tasks.md) for full documentation.

### List Block Pillars

Get all pillars within a specific block.
```http
GET /api/blocks/{id}/pillars
```

See [Pillars](pillars.md) for full documentation.

### List Longwall Chainages

Get all longwall chainage records for a block.
```http
GET /api/blocks/{id}/longwall_chainages
```

See [Longwall Chainages](longwall-chainages.md) for full documentation.

### List Monorail Chainages

Get all monorail chainage records for a block.
```http
GET /api/blocks/{id}/monorail_chainages
```

See [Monorail Chainages](monorail-chainages.md) for full documentation.

## Error Responses

### 400 Bad Request

Invalid request data.

### 401 Unauthorized

Missing or invalid authentication credentials.

### 404 Not Found

Block not found.

### 422 Unprocessable Entity

Request data fails business logic validation.