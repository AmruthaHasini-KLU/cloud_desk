# CloudDesk Testing Guide

## 1. Testing Strategy

CloudDesk separates automated verification into two isolated test suites:

1. **Backend API & Database Integration Tests (`backend/tests/`)**
   - **Tools**: Jest + Supertest + `mongodb-memory-server`
   - **Isolation**: Every test run boots an ephemeral in-memory MongoDB instance via `tests/setup.js` and clears collections between tests. Production and local development databases are never touched.
   - **Coverage**:
     - `auth.test.js`: Registration, role privilege escalation protection, duplicate email `409`, valid login, invalid credentials `401`, missing/invalid/expired JWT handling, `ADMIN`-only user route enforcement (`403`), profile updates, password change validation (`400`/`200`), deactivated user `403` enforcement, malformed JSON `400`, and disallowed CORS origin `403`.
     - `incidents.test.js`: Incident creation, role-scoped retrieval (`403` for unauthorized developer), permitted updates, invalid status transition (`Open -> Closed` rejected with `400`), valid lifecycle (`Open -> In Progress -> Resolved -> Closed`), developer restriction enforcement (`assignedTo` on create, priority changes, closed edits/reopens, delete `403`), admin reopen and cascading delete, empty comment validation (`400`), unauthorized comment prevention (`403`), admin-only audit history, invalid MongoDB ObjectId (`400`), and search/filter/sort/pagination (including `assignedTo=unassigned`).
     - `dashboardUsers.test.js`: MongoDB aggregation stats/analytics, 14-day trends, recent activity, developer-scoped dashboard isolation, `/api/health`, admin user listing/updating, self-demotion/self-deletion protection (`400`), user deletion unassigning incidents, and incident assignment/unassignment.

2. **Frontend Component & Route Tests (`frontend/src/tests/`)**
   - **Tools**: Vitest + React Testing Library + `@testing-library/jest-dom` + `jsdom`
   - **Coverage**:
     - `AuthContext.test.jsx`: Transient server error token preservation, `clouddesk:unauthorized` session clearing, session retry, `403` deactivated-account clearing, and clearing stale `sessionError` on login.
     - `LoginPage.test.jsx`: Empty form validation, invalid email format validation, valid form submission.
     - `IncidentForm.test.jsx`: Required field and length validation, valid payload submission, non-admin disabled priority in edit mode, and `resolutionNotes` error association.
     - `DashboardPage.test.jsx`: KPI card rendering, Recharts chart container rendering, recent incidents and activity feed rendering.
     - `ProtectedRoute.test.jsx`: Redirecting unauthenticated users to `/login`, restricting `DEVELOPER` from `/users`, allowing `ADMIN` on `/users`, and retry/sign-out actions on `sessionError`.
     - `Topbar.test.jsx`: Bell button opening Recent Activity popover, error state rendering, and Retry refetching without closing the popover.
     - `States.test.jsx`: `ErrorAlert` retry handler, `EmptyState` rendering, and `IncidentListPage` empty/error state rendering.
     - `PagesWorkflow.test.jsx`: `ProfilePage` profile & password flows, `RegisterPage` validation & submission, `IncidentDetailsPage` status/comment/delete flows, and `UserManagementPage` edit modal & `AuthContext` self-sync.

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
