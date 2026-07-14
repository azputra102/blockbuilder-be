# Crews

## Overview

Crews represent teams and personnel assigned to perform work. Crews are assinged a unique colour to visually represent work they have completed.

**Base URL:** `/api/crews`

**Related Resources:**

- None

---

## Crew Object
```json
    {
        "id": "550e8400-e29b-41d4-a716-446655440000",
        "name": "C",
        "colour": "#454545",
        "created_at": "2024-01-10T08:30:00Z",
        "updated_at": "2024-01-10T08:30:00Z",
    }
```

### Attributes
| Attribute | Type | Description|
|-----------|------|------------|
| `id` | string | Unique identifier (UUID) |
| `name` | string | Crew name |
| `colour` | string | Hex colour code |
| `created_at` | string | Creation timestamp (ISO 8601 format) |
| `updated_at` | string | Last update timestamp (ISO 8601 format) |

---

## List All Crews

Retrieve a list of all crews.
```http
GET /api/crews
```

### Request Example

=== "cURL"
```bash
    curl -X GET "https://localhost:8000/api/crews \
      -H "Authorization: Bearer YOUR_TOKEN" \
      -H "Content-Type: application/json"
```

### Response

**Status Code:** `200 OK`
```json
{
  "crews": [
    {
        "id": "550e8400-e29b-41d4-a716-446655440000",
        "name": "C",
        "colour": "#454545",
        "created_at": "2024-01-10T08:30:00Z",
        "updated_at": "2024-01-10T08:30:00Z",
    }
  ]
}
```

---

## Get a Crew

Retrieve details of a specific crew by ID.
```http
GET /api/crews/{id}
```

### Path Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `id` | string | Crew ID (UUID) |

### Request Example
```bash
curl -X GET "https://localhost:8000/api/crews/550e8400-e29b-41d4-a716-446655440000" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json"
```

### Response

**Status Code:** `200 OK`
```json
{
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "name": "C",
    "colour": "#454545",
    "created_at": "2024-01-10T08:30:00Z",
    "updated_at": "2024-01-10T08:30:00Z",
}
```

---

## Create a Crew
```http
POST /api/crews
```

### Request Body

| Field | Type | Required | Description|
|-------|------|----------|------------|
| `name` | string | Yes | Crew name |
| `colour` | string | Yes | Unique crew colour |

### Request Example
```bash
curl -X POST "https://localhost:8000/api/crews" \
    -H "Authorisation: Bearer YOUR_TOKEN" \
    -H "Content-Type: application/json" \
    -d '{
        "name": "B",
        "colour": "#676767"
    }'
```

### Response

**Status Code:** `201 Created`
```json
{
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "name": "B",
    "colour": "#676767",
    "created_at": "2024-01-10T08:30:00Z",
    "updated_at": "2024-01-10T08:30:00Z",
}
```

---

## Update a Crew
Update an existing crew.
```http
PUT /api/crews/{id}
```

### Path Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `id` | string | Crew ID (UUID) |

### Request Body

Include only the fields you want to update.

### Request Example
```bash
curl -X PUT "https://localhost:8000/api/crews/550e8400-e29b-41d4-a716-446655440000" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "F"
  }'
```

### Response

**Status Code:** `200 OK`
```json
{
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "name": "F",
    "colour": "#676767",
    "created_at": "2024-01-10T08:30:00Z",
    "updated_at": "2024-01-10T08:30:00Z",
}
```

## Delete a Crew

Delete a crew. This operation cannot be undone.
```http
DELETE /api/crews/{id}
```

!!! warning "Loss of Data"
     Ensure you have backed up any critical data before proceeding.

### Path Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `id` | string | Crew ID (UUID) |

### Request Example
```bash
curl -X DELETE "https://localhost:8000/crews/550e8400-e29b-41d4-a716-446655440000" \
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