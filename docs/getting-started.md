# Getting Started

This guide will help you make your first API request BlockBuilder in just a few minutes.

## Prerequisites

Before you begin, you'll need:

1. A BlockBuilder account
2. A tool to make HTTP requests (cURL, Postman, or your favourite HTTP library)

## Step 1: Get Your Access Token

1. Log in and retrieve you access token

=== "cURL"
```bash
    curl -X GET "https://localhost:8000/api/auth/login \
        -H "Content-Type: application/json" \
        -d '{
            "username": "john_doe",
            "password": "supersecret" 
        }'
```

### Response
```json
{
  "token": "770e8400-e29b-41d4-a716-446655440002",
  "email": "john_doe@test.com",
  "username": "john_doe"
}
```

## Step 2: Make Your First Request

Let's retrieve a list of blocks from your account:

=== "cURL"
```bash
    curl -X GET "https://localhost:8000/api/blocks" \
        -H "Authorization: Token YOUR_TOKEN" \
        -H "Content-Type: application/json" 
```

### Expected Response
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

🎉 **Congratulations!** You've successfully made your first API request.

BlockBuilder API follows REST conventions:

| Method | Purpose | Example |
|--------|---------|---------|
| `GET` | Retrieve resources | `GET /blocks` |
| `POST` | Create resources | `POST /blocks` |
| `PUT` | Update resources | `PUT /blocks/{id}` |
| `DELETE` | Delete resources | `DELETE /blocks/{id}` |

### Common Request Headers

Include these headers in every request:
```http
Authorization: Bearer YOUR_TOKEN
Content-Type: application/json
Accept: application/json
```

### Response Status Codes

| Code | Meaning | Description |
|------|---------|-------------|
| `200` | OK | Request succeeded |
| `201` | Created | Resource created successfully |
| `204` | No Content | Request succeeded (no response body) |
| `400` | Bad Request | Invalid request data |
| `401` | Unauthorized | Invalid or missing API key |
| `403` | Forbidden | Not authorized to access resource |
| `404` | Not Found | Resource doesn't exist |
| `422` | Unprocessable Entity | Validation error |
| `429` | Too Many Requests | Rate limit exceeded |
| `500` | Server Error | Something went wrong on our end |

## Next Steps

Now that you've made your first requests, explore more:

- **[Authentication](authentication.md)** - Learn about API keys and security best practices
- **[API Reference](api-reference/blocks.md)** - Detailed documentation for all endpoints