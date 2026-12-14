# CloudDesk API Documentation

Base URL (local development): `http://localhost:5000/api`

All authenticated endpoints require the header:
```
Authorization: Bearer <jwt_token>
```

## Standard Response Envelope

Success:
```json
{
  "success": true,
  "message": "Descriptive message",
  "data": {}
}
```

Error:
```json
{
  "success": false,
  "message": "Error summary",
  "errors": [
    { "field": "email", "message": "Please provide a valid email address" }
  ]
}
```

---

## Health Check

### `GET /api/health`
Returns API and MongoDB connection status (`200` when connected, `503` if disconnected).

---

## Authentication (`/api/auth`)

### `POST /api/auth/register`
Registers a new `DEVELOPER` account (rate-limited).
- **Body**: `{ "name": "Alex Rivera", "email": "alex@clouddesk.dev", "password": "Password123!", "department": "Platform" }`
- **Responses**: `201 Created`, `400 Validation failed`, `409 Email already exists`

### `POST /api/auth/login`
Authenticates an active user and returns a JWT (rate-limited).
- **Body**: `{ "email": "admin@clouddesk.dev", "password": "Password123!" }`
- **Responses**: `200 OK`, `401 Invalid credentials`, `403 Deactivated account`

### `GET /api/auth/me`
Returns the authenticated user profile (`protect`).

### `PUT /api/auth/profile`
Updates the authenticated user's `name` or `department` (`protect`).

### `PUT /api/auth/password`
Changes the authenticated user's password (`protect`).
- **Body**: `{ "currentPassword": "...", "newPassword": "..." }`

---

## User Management (`/api/users`) — `ADMIN` Only

### `GET /api/users`
Lists users. Supports query params: `role`, `search`, `isActive`.

### `GET /api/users/:id`
Fetches a single user by MongoDB ID (`400` on invalid ID, `404` if missing).

### `PUT /api/users/:id`
Updates `name`, `role` (`ADMIN` | `DEVELOPER`), `department`, or `isActive`. Prevents an admin from demoting or deactivating themselves.

### `DELETE /api/users/:id`
Deletes a user and clears `assignedTo` on their incidents. Prevents self-deletion.

---

## Incidents (`/api/incidents`) — Authenticated

**Role Scoping**:
- `ADMIN`: Full access to all incidents.
- `DEVELOPER`: Access scoped to incidents assigned to them or reported by them.

### `POST /api/incidents`
Creates an incident (`Open` status). Only `ADMIN` may pass `assignedTo` during creation.
- **Body**: `{ "title", "description", "category", "priority", "affectedService", "environment", "assignedTo?" }`

### `GET /api/incidents`
Lists paginated incidents with filters and sorting.
- **Query Params**: `page` (default `1`), `limit` (default `10`, max `100`), `search`, `status`, `priority`, `category`, `assignedTo` (user ID or `unassigned`), `sortBy` (`createdAt` | `priority`), `sortOrder` (`asc` | `desc`).

### `GET /api/incidents/:id`
Retrieves full incident details (`403` if developer lacks access).

### `PUT /api/incidents/:id`
Updates incident fields (`title`, `description`, `category`, `affectedService`, `environment`, `resolutionNotes`). Only `ADMIN` can change `priority` or edit `Closed` incidents.

### `PATCH /api/incidents/:id/status`
Transitions incident status according to workflow rules:
- `Open` → `In Progress`
- `In Progress` → `Open`, `Resolved` (sets `resolvedAt`)
- `Resolved` → `In Progress`, `Closed` (**ADMIN only**, sets `closedAt`)
- `Closed` → `In Progress` (**ADMIN only**)
- **Body**: `{ "status": "Resolved", "resolutionNotes": "Optional summary" }`
- Invalid transitions (e.g. `Open` → `Closed`) return `400 Bad Request`.

### `PATCH /api/incidents/:id/assign` — `ADMIN` Only
Assigns or unassigns an incident (`{ "assignedTo": "<userId>" | null }`).

### `DELETE /api/incidents/:id` — `ADMIN` Only
Deletes an incident along with its comments and audit history.

---

## Comments & Audit (`/api/incidents/:id/*`)

### `GET /api/incidents/:id/comments`
Returns chronological comments for an accessible incident.

### `POST /api/incidents/:id/comments`
Adds a comment (`{ "message": "..." }`). Validates non-empty message and verifies incident access (`403` if unauthorized).

### `GET /api/incidents/:id/audit` — `ADMIN` Only
Returns chronological audit logs (`INCIDENT_CREATED`, `INCIDENT_UPDATED`, `INCIDENT_ASSIGNED`, `PRIORITY_CHANGED`, `STATUS_CHANGED`, `INCIDENT_RESOLVED`, `INCIDENT_CLOSED`).

---

## Dashboard & Analytics (`/api/dashboard`) — Authenticated

### `GET /api/dashboard/stats`
Aggregates `totalIncidents`, `openIncidents`, `inProgressIncidents`, `resolvedIncidents`, `closedIncidents`, `criticalIncidents`, `assignedToMe`, and `recentIncidents` from MongoDB.

### `GET /api/dashboard/analytics`
Runs MongoDB aggregation pipelines returning `byPriority`, `byStatus`, `byCategory`, and 14-day `trends`.

### `GET /api/dashboard/recent-activity`
Returns recent `AuditLog` entries (platform-wide for `ADMIN`, own actions for `DEVELOPER`).
