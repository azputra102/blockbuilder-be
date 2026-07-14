# BlockBuilder API Documentation

Welcome to the BlockBuilder API documentation. BlockBuilder provides a comprehensive private REST API for managing longwall mining operations including blocks, pillars, tasks, crews, monorail installation and longwall progress.

## Getting Started

New to BlockBuilder API? Start here:

1. **[Getting Started Guide](getting-started.md)** - Make you first API call in minutes
2. **[Authentication](authentication.md)** - Learn how to authenticate your requests
3. **[API Reference](api-reference/blocks.md)** - Explore all available endpoints

## Base URL
```
https://localhost:8000
```

All API requests should be make to this base URL with HTTPS.

## Current Version

**Version:** 1.0.9
**Released:** December 2025
**Status:** Stable


## Quick Example

Here's a quick example to get you started:
```bash
curl -X GET "https://localhost:8000/api/blocks \
    -H "Authorization: Bearer YOUR_API_KEY" \
    -H "Content-Type: application/json"
```

## Core Resources

BlockBuilder organises data into the following main resources:

### [Blocks](api-reference/blocks.md)
The primary organisational untis representing physical longwall blocks of coal.
```http
GET /api/blocks
POST /api/blocks
GET /api/blocks/{id}
PUT /api/blocks/{id}
DELETE /api/blocks/{id}
```

### [Pillars](api-reference/pillars.md)
Support sections, providing access ways between them associated with blocks.
```http
GET /api/blocks/{block_id}/pillars
POST /api/blocks/{block_id}/pillars
GET /api/blocks/{block_id}/pillars/{id}
PUT /api/blocks/{block_id}/pillars/{id}
DELETE /api/blocks/{block_id}/pillars/{id}
```

### [Longwall Chainages](api-reference/longwall-chainages.md)
Mined sections of the block, measured in metres and attributed to a crew.
GET /api/blocks/{block_id}/chainages
POST /api/blocks/{block_id}/chainages
GET /api/blocks/{block_id}/chainages/{id}
PUT /api/blocks/{block_id}/chainages/{id}
DELETE /api/blocks/{block_id}/chainages/{id}

### [Monorail Chainages](api-reference/monorail-chainages.md)
Installed sections of service monorail associated with blocks, measured in metres, and attributed to a crew.
```http
GET /api/blocks/{block_id}/monorail
POST /api/blocks/{block_id}/monorail
GET /api/blocks/{block_id}/monorail/{id}
PUT /api/blocks/{block_id}/monorail/{id}
DELETE /api/blocks/{block_id}/monorail/{id}
```

### [Tasks](api-reference/tasks.md)
Work items, activities and positional markers associated with blocks.
```http
GET /api/blocks/{block_id}/tasks
POST /api/blocks/{block_id}/tasks
GET /api/blocks/{block_id}/tasks/{id}
PUT /api/blocks/{block_id}/tasks/{id}
DELETE /api/blocks/{block_id}/tasks/{id}
```

### [Crews](api-reference/crews.md)
Teams and personnel assigned to perform work.
```http
GET /api/crews
POST /api/crews
GET /api/crews/{id}
PUT /api/crews/{id}
DELETE /api/crews/{id}
```

### [Task Templates](api-reference/task-templates.md)
Reusable templates for commonly performed tasks
```http
GET /api/task_templates
POST /api/task_templates
GET /api/task_templates/{id}
PUT /api/task_templates/{id}
DELETE /api/task_templates/{id}
```

## Key Features

### RESTful Design
Standard HTTP methods (GET, POST, PUT, DELETE).

## JSON Format
All requests and responses ause JSON format for easy integration.