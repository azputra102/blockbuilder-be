# Authentication

The BlockBuilder API uses JSON Web Tokens (JWT) to authenticate requests. All API requests must include your JWT in the `Authorization` header.

## JSON Web Tokens

### Obtaining a JWT

!!! warning "Security First"
    - Never share your JWT publicly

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

### Token Format

JWT follow this format:
```
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c
```

- header.payload.signature

## Making Authenticated Requests

Include your JWT in the `Authorization` header using the `Bearer` scheme:
```http
Authorization: Bearer YOUR_TOKEN
```

### Example Requests

=== "cURL"
```bash
    curl -X GET "https://localhost:8000/api/blocks" \
      -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c" \
      -H "Content-Type: application/json"
```

## Authentication Errors

### 401 Unauthorized

Missing or invalid API key:

**Request:**
```bash
curl -X GET "https://localhost:800/api/blocks" \
  -H "Authorization: Bearer invalid_key"
```

**Response:**
```json
{
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Invalid or missing authorization header"
  }
}
```

**Solutions:**
- Verify your token is correct
- Check that you're including the `Bearer` prefix
- Ensure the key hasn't been revoked or expired