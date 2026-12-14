# CloudDesk System Architecture

## 1. High-Level Overview

CloudDesk (**From Incident to Resolution**) is a monorepo MERN (MongoDB, Express.js, React.js, Node.js) cloud operations and incident management platform. It separates concerns cleanly into an Express REST API (`backend/`) and a Vite + React single-page application (`frontend/`).

```
┌──────────────────────────────────┐       HTTPS / JSON (Bearer JWT)       ┌──────────────────────────────────┐
│        React + Vite SPA          │ ────────────────────────────────────▶ │       Express.js REST API        │
│   (frontend/src, port 5173)      │ ◀──────────────────────────────────── │    (backend/src, port 5000)      │
└──────────────────────────────────┘                                       └──────────────────────────────────┘
   - React Router DOM v7                                                      - Helmet, CORS, Rate Limiter
   - Axios + Interceptors                                                     - express-validator
   - Tailwind CSS + Lucide Icons                                              - JWT + bcryptjs RBAC
   - Recharts Analytics                                                       - Service + Controller Layers
                                                                                              │
                                                                                              ▼
                                                                           ┌──────────────────────────────────┐
                                                                           │     MongoDB / Mongoose ODM       │
                                                                           │  Users, Incidents, Comments,     │
                                                                           │  AuditLogs (Indexes & Aggreg.)   │
                                                                           └──────────────────────────────────┘
```

## 2. Monorepo Layout

- `backend/` — Express application, Mongoose models, validators, services, controllers, routes, seed script, and Jest/Supertest integration tests.
- `frontend/` — React SPA with context providers (`AuthContext`, `ToastContext`), Axios service modules, reusable UI components, pages, and Vitest + React Testing Library tests.
- `docs/` — Architectural, API, testing, and Code0 activity documentation.
- `screenshots/` — Directory reserved for local application screenshots.

## 3. Backend Layered Architecture

1. **Routes (`src/routes/`)**: Define REST endpoints and compose authentication (`protect`), authorization (`authorize`), rate limiting (`authRateLimiter`), and request validation (`express-validator` + `validateRequest`).
2. **Controllers (`src/controllers/`)**: Parse validated request parameters/bodies, invoke service functions, and format uniform responses using `sendSuccess`.
3. **Services (`src/services/`)**: Encapsulate domain logic, RBAC scoping (`buildIncidentScopeFilter`, `assertCanAccessIncident`), status workflow transitions (`isValidStatusTransition`), MongoDB aggregation pipelines, and audit log generation (`recordAudit`).
4. **Models (`src/models/`)**: Mongoose schemas enforcing data integrity, password hashing (`bcryptjs`), field constraints, and query indexes.
5. **Middleware (`src/middleware/`)**: Centralized error handling (`errorHandler`), 404 handling, JWT verification, and validation error normalization.

### Key Architectural Decisions

- **Numeric `priorityWeight` Field**: MongoDB sorts strings alphabetically (`Critical`, `High`, `Low`, `Medium` is not severity order). Storing a synchronized `priorityWeight` (`4=Critical`, `3=High`, `2=Medium`, `1=Low`) in a pre-save hook allows accurate, index-backed sorting by severity.
- **Explicit Workflow State Machine (`src/utils/statusTransitions.js`)**: Prevents invalid lifecycle transitions (such as closing an `Open` or `In Progress` incident without resolving it first) and restricts `Closed` transitions to `ADMIN` users.
- **Immutable Audit Trail**: Every creation, update, assignment, priority change, resolution, and closure writes an `AuditLog` document via `auditService.recordAudit`. No update or delete endpoint is exposed for audit logs.
- **Public Registration Role Hardcoding**: `POST /api/auth/register` always assigns `DEVELOPER` regardless of request payload to prevent mass-assignment privilege escalation.
- **Isolated In-Memory Test Database**: Backend tests use `mongodb-memory-server` so API and Mongoose behavior are verified end-to-end without mutating local or production databases.

## 4. Database Schema Relationships

- `User` (1) ──▶ (N) `Incident` (`reportedBy`, `assignedTo`)
- `Incident` (1) ──▶ (N) `Comment` (`incidentId`)
- `User` (1) ──▶ (N) `Comment` (`userId`)
- `Incident` (1) ──▶ (N) `AuditLog` (`incidentId`)
- `User` (1) ──▶ (N) `AuditLog` (`performedBy`)

## 5. Security Controls

- **Password Security**: `bcryptjs` (salt rounds: 12), `select: false` on `password` field, and `toJSON` transform stripping `password` and `__v`.
- **Token Lifecycle**: Signed JWTs with configurable expiration (`JWT_EXPIRES_IN`), verified by `protect` middleware; expired/invalid tokens return `401`, and the frontend clears stale tokens on `401`.
- **HTTP Hardening**: `helmet()` security headers, allowlisted `CORS_ORIGIN`, JSON body size cap (`1mb`), and rate limiting on `/api/auth/register` and `/api/auth/login`.
- **Error Hygiene**: Stack traces are omitted outside `development` mode; Mongoose `CastError` and duplicate-key (`11000`) errors map cleanly to `400` and `409`.
