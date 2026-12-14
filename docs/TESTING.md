# CloudDesk Testing Guide

## 1. Testing Strategy

CloudDesk separates automated verification into two isolated test suites:

1. **Backend API & Database Integration Tests (`backend/tests/`)**
   - **Tools**: Jest + Supertest + `mongodb-memory-server`
   - **Isolation**: Every test run boots an ephemeral in-memory MongoDB instance via `tests/setup.js` and clears collections between tests. Production and local development databases are never touched.
   - **Coverage**:
     - `auth.test.js`: Registration, role privilege escalation protection, duplicate email `409`, valid login, invalid credentials `401`, missing/invalid/expired JWT handling, and `ADMIN`-only user route enforcement (`403`).
     - `incidents.test.js`: Incident creation, role-scoped retrieval (`403` for unauthorized developer), permitted updates, invalid status transition (`Open -> Closed` rejected with `400`), valid lifecycle (`Open -> In Progress -> Resolved -> Closed`), developer close restriction (`403`), empty comment validation (`400`), unauthorized comment prevention (`403`), admin-only audit history, invalid MongoDB ObjectId (`400`), and search/filter/sort/pagination.
     - `dashboardUsers.test.js`: MongoDB aggregation stats/analytics, 14-day trends, recent activity, `/api/health`, admin user listing/updating, and incident assignment/unassignment.

2. **Frontend Component & Route Tests (`frontend/src/tests/`)**
   - **Tools**: Vitest + React Testing Library + `@testing-library/jest-dom` + `jsdom`
   - **Coverage**:
     - `LoginPage.test.jsx`: Empty form validation, invalid email format validation, valid form submission.
     - `IncidentForm.test.jsx`: Required field and length validation, valid payload submission.
     - `DashboardPage.test.jsx`: KPI card rendering, Recharts chart container rendering, recent incidents and activity feed rendering.
     - `ProtectedRoute.test.jsx`: Redirecting unauthenticated users to `/login`, restricting `DEVELOPER` from `/users`, allowing `ADMIN` on `/users`.
     - `States.test.jsx`: `ErrorAlert` retry handler, `EmptyState` rendering, and `IncidentListPage` empty/error state rendering.

## 2. Running Tests & Checks

From the repository root:

```cmd
npm run test:backend
npm run test:frontend
npm run lint
npm run build
```

Or run both test suites sequentially:

```cmd
npm test
```
