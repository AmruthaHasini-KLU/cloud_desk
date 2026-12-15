# Code0 Activity 1: CloudDesk Architecture Review

## Review scope

This review covers the current CloudDesk application source: the React frontend, Express API, frontend-backend integration, Mongoose models, authentication and authorization, middleware, and project separation of concerns. Findings below are limited to issues verified in the source.

## Architecture overview

CloudDesk is a MERN monorepo with a Vite/React single-page application in `frontend/` and an Express/Mongoose REST API in `backend/`.

- **React frontend:** `frontend/src/App.jsx` defines routes; `frontend/src/pages/` contains page-level workflows; `frontend/src/components/` contains shared, layout, dashboard, and incident UI; `frontend/src/context/` manages authentication and toast state; and `frontend/src/hooks/` exposes context hooks. Axios configuration and resource-specific API calls are under `frontend/src/services/`.
- **Express backend:** `backend/src/app.js` composes middleware and mounts API routers. Routes in `backend/src/routes/` apply authentication, role authorization, and validation, then call controllers in `backend/src/controllers/`. Controllers delegate application behavior to `backend/src/services/`; services use the Mongoose models in `backend/src/models/`.
- **API communication:** The Axios client in `frontend/src/services/api.js` uses `/api` by default or `VITE_API_URL`, and attaches a bearer token. Frontend service methods correspond to the backend routes and response envelopes. No general endpoint-path mismatch was identified.
- **MongoDB and schemas:** `User`, `Incident`, `Comment`, and `AuditLog` schemas define fields, references, validation constraints, and indexes. Incident list queries are paginated; user, comment, and per-incident audit lists are not.
- **Authentication and authorization:** `backend/src/services/authService.js` signs JWTs, and `backend/src/middleware/authMiddleware.js` verifies tokens and loads the current user. Role checks use `authorize`; incident services scope developer access to incidents they reported or are assigned. The frontend stores its token in `localStorage` and applies route guards for authenticated and admin-only screens.
- **Separation of concerns:** The backend's route/controller/service/model layers are distinct, and the frontend separates page orchestration, reusable UI, state contexts, and API services. Some shared domain rules are duplicated between frontend and backend, and incident access policy is exported from the incident service for use by other services.

## Verified findings

### Medium severity

1. **Assignment requests can silently unassign an incident**
   - **Affected files:** `backend/src/validators/incidentValidator.js`; `backend/src/controllers/incidentController.js`; `backend/src/services/incidentService.js`
   - **Evidence:** The assignment validator allows `assignedTo` to be omitted. The controller converts an omitted value to `null`, and the service treats `null` as an instruction to clear the assignee.
   - **Recommended remediation:** Require `assignedTo` in assignment requests while still permitting an explicit `null` value to request unassignment.

2. **The resolved-over-time chart does not represent daily resolutions**
   - **Affected files:** `backend/src/services/dashboardService.js`; `frontend/src/components/dashboard/AnalyticsCharts.jsx`
   - **Evidence:** The trend aggregation filters and groups by incident `createdAt`, then counts incidents whose current status is `Resolved` or `Closed`. The chart labels that value “Resolved / Closed volume over time.”
   - **Recommended remediation:** Calculate resolution counts from resolution events or resolution timestamps. Alternatively, change the chart's label and definition to match the current-status-by-creation-date calculation.

3. **Unhandled server errors can expose internal messages in production**
   - **Affected file:** `backend/src/middleware/errorMiddleware.js`
   - **Evidence:** The response message is initialized from `err.message`; production suppresses stack traces, but does not replace messages for unhandled 5xx errors.
   - **Recommended remediation:** Return a generic message for unhandled 5xx errors and expose messages only for known, safe operational errors.

4. **Incident writes and audit writes are not atomic**
   - **Affected file:** `backend/src/services/incidentService.js`
   - **Evidence:** Incident creation, updates, status changes, and assignment are saved separately from their audit records. Incident deletion runs comment deletion, audit deletion, and incident deletion as separate concurrent operations.
   - **Recommended remediation:** Use a transaction or another explicit consistency mechanism for domain changes and related audit/cascade writes.

5. **JWT storage and revocation weaken session security**
   - **Affected files:** `frontend/src/context/AuthContext.jsx`; `frontend/src/services/api.js`; `backend/src/services/authService.js`; `backend/src/config/env.js`
   - **Evidence:** The frontend stores bearer tokens in `localStorage`. Password changes update the password hash without invalidating existing JWTs; JWT lifetime defaults to seven days.
   - **Recommended remediation:** Use an XSS-conscious session design, such as HttpOnly cookies where appropriate, and provide token/session revocation after password changes.

6. **User deletion leaves historical references dangling**
   - **Affected files:** `backend/src/services/userService.js`; `backend/src/models/Incident.js`; `backend/src/models/Comment.js`; `backend/src/models/AuditLog.js`
   - **Evidence:** User deletion clears `Incident.assignedTo` and deletes the user, but does not handle `Incident.reportedBy`, `Comment.userId`, or `AuditLog.performedBy` references.
   - **Recommended remediation:** Prefer deactivation/soft deletion or define and implement a deliberate retention and reference policy for historical records.

7. **Seed execution deletes all data in the connected non-production database**
   - **Affected file:** `backend/src/utils/seed.js`
   - **Evidence:** The seed script blocks production mode, then deletes every audit log, comment, incident, and user before inserting demo data. The database URI is configurable.
   - **Recommended remediation:** Require explicit destructive confirmation, target a dedicated seed database, or make seeding non-destructive.

8. **Several list and search paths have no server-side bounds**
   - **Affected files:** `backend/src/services/userService.js`; `backend/src/services/commentService.js`; `backend/src/services/auditService.js`; `backend/src/services/incidentService.js`; `backend/src/models/Incident.js`
   - **Evidence:** User listing, incident comments, and per-incident audit history return all matching documents. Incident search uses unbounded, case-insensitive regular expressions across multiple fields; the incident schema also defines a text index.
   - **Recommended remediation:** Add pagination or limits to growing collections, bound search input, and select an index/search strategy that matches the required search behavior.

### Low severity

9. **Any session-refresh failure logs the user out**
   - **Affected file:** `frontend/src/context/AuthContext.jsx`
   - **Evidence:** `refreshUser` logs out on every rejected `getMe()` request, not only authentication failures.
   - **Recommended remediation:** Distinguish invalid/expired credentials from transient network or server failures, preserving a valid session during temporary outages.

10. **Audit immutability documentation conflicts with deletion behavior**
    - **Affected files:** `README.md`; `docs/ARCHITECTURE.md`; `docs/API_DOCUMENTATION.md`; `backend/src/services/incidentService.js`
    - **Evidence:** The README and architecture document describe an immutable audit trail, while deleting an incident deletes its associated audit records. The API documentation describes this deletion behavior.
    - **Recommended remediation:** Decide whether audit retention must survive incident deletion, then align implementation and documentation.

11. **Frontend and backend domain constants/workflow rules are duplicated**
    - **Affected files:** `frontend/src/utils/constants.js`; `backend/src/models/Incident.js`; `backend/src/models/User.js`; `backend/src/utils/statusTransitions.js`
    - **Evidence:** Categories, priorities, statuses, environments, roles, and allowed transitions are represented in both frontend and backend source.
    - **Recommended remediation:** Use a shared contract where feasible or add contract-level checks to prevent the copies from drifting.

12. **Password policy permits a six-character minimum**
    - **Affected files:** `backend/src/validators/authValidator.js`; `backend/src/models/User.js`; `frontend/src/pages/RegisterPage.jsx`; `frontend/src/pages/ProfilePage.jsx`
    - **Evidence:** Registration and password-change validation, the user schema, and frontend checks permit passwords of six characters.
    - **Recommended remediation:** Consider a stronger minimum and additional credential protections appropriate to the application's threat model.

## Source modification status

No source files were modified as part of the architecture review.
