# Code0 Activity 3: CloudDesk Full-Stack Testing, Bug Fixes, and Verification Report

## 1. Testing Scope and Environment

- **Project**: CloudDesk MERN stack (`backend/` Express + Mongoose REST API, `frontend/` React + Vite + Tailwind + Recharts SPA)
- **Runtime**: Node.js `v26.2.0`, npm `11.16.0` on Windows
- **Database Availability**: Local MongoDB (`127.0.0.1:27017`) and backend port `5000` were not running as background services on the host during this session. Backend tests and the live HTTP API integration check ran against ephemeral `mongodb-memory-server` instances.

### Testing Performed

1. **Backend Integration Test Suite (`npm run test:backend` / `jest --runInBand`)**
   - Baseline run: 3 suites, 10 tests passed.
   - Final run (after fixes and test additions): 3 suites, 15 tests passed (`tests/auth.test.js`, `tests/incidents.test.js`, `tests/dashboardUsers.test.js`).
2. **Frontend Component & Workflow Test Suite (`npm run test:frontend` / `vitest run`)**
   - Baseline run: 6 test files, 16 tests passed.
   - Final run (after fixes and test additions): 8 test files, 26 tests passed (`AuthContext.test.jsx`, `IncidentForm.test.jsx`, `ProtectedRoute.test.jsx`, `Topbar.test.jsx`, `States.test.jsx`, `LoginPage.test.jsx`, `PagesWorkflow.test.jsx`, `DashboardPage.test.jsx`).
3. **Full Root Test Run (`npm test`)**
   - Executed both backend and frontend suites sequentially after all edits (`15` backend tests + `26` frontend tests passed).
4. **Linting (`npm run lint`)**
   - Ran `eslint src tests` in `backend/` and `eslint src` in `frontend/` both before and after edits.
5. **Production Build (`npm run build`)**
   - Ran `vite build` in `frontend/` both before and after edits.
6. **Live HTTP API Integration Check**
   - Booted `backend/src/app.js` on an ephemeral `127.0.0.1` TCP port backed by `MongoMemoryServer`, then exercised real HTTP `fetch` requests with `Origin: http://localhost:5173` across `/api/health`, `/api/auth/register`, `/api/auth/login`, `/api/auth/me`, `/api/users`, `/api/incidents` (create, list, status update, comments, audit logs), `/api/dashboard/stats`, `/api/dashboard/analytics`, and `/api/dashboard/recent-activity`, verifying status codes, CORS headers, and response envelopes expected by `frontend/src/services/*.js`.

---

## 2. Bugs Found and Fixes Made

### Frontend Bugs

1. **Swapped Notification Bell and Retry Handlers (`frontend/src/components/layout/Topbar.jsx`)**
   - **Bug**: The notification bell button (`aria-label="Recent activity notifications"`) called `loadRecentActivity` instead of `handleToggleNotifications`, so clicking the bell fetched recent activity in the background without ever opening the popover (`activityOpen` remained `false`). Inside the error state of the popover, the `Retry` button called `handleToggleNotifications` instead of `loadRecentActivity`, which would close the popover instead of retrying the fetch.
   - **Fix**: Assigned `onClick={handleToggleNotifications}` (along with `aria-expanded={activityOpen}` and `aria-haspopup="true"`) to the bell button and `onClick={loadRecentActivity}` to the `Retry` button.

2. **Misplaced Resolution Notes Validation Error (`frontend/src/components/incidents/IncidentForm.jsx`)**
   - **Bug**: The `errors.resolutionNotes` alert (`<p id="incident-resolution-error" role="alert">`) was rendered directly under the Incident Title input instead of under the Resolution Notes `<textarea>` (where `aria-describedby` references `incident-resolution-error`).
   - **Fix**: Moved the `errors.resolutionNotes` alert block underneath the Resolution Notes `<textarea>` inside the `isEditing` section.

3. **Incorrect Current-Password Validation Message (`frontend/src/pages/ProfilePage.jsx`)**
   - **Bug**: `handlePasswordSubmit` checked `if (!passwords.currentPassword || passwords.newPassword.length < 6)` in a single condition and always toasted `'New password must be at least 6 characters.'`, even when `currentPassword` was empty and `newPassword` was valid.
   - **Fix**: Split the check so missing `currentPassword` displays `'Current password is required.'` before validating `newPassword.length < 6`.

4. **Stale `sessionError` and Deactivated Account Handling (`frontend/src/context/AuthContext.jsx`, `frontend/src/components/layout/ProtectedRoute.jsx`)**
   - **Bug**: `AuthContext.login` and `AuthContext.register` did not clear `sessionError`, leaving a prior session-verification error blocking `ProtectedRoute` (`if (token && sessionError)`) if the user re-authenticated. Additionally, if `/api/auth/me` returned `403` (deactivated account), `refreshUser` treated it as a transient connection error and preserved the token, trapping the user on `ProtectedRoute`'s error screen with no sign-out action.
   - **Fix**: Cleared `sessionError` inside `login` and `register`, updated `refreshUser` to call `logout()` when `/api/auth/me` returns `403`, and added a `Sign out` button alongside `Retry session verification` in `ProtectedRoute.jsx`.

5. **Self-Edit Sync and Trimmed Payload in User Management (`frontend/src/pages/UserManagementPage.jsx`)**
   - **Bug**: When an admin edited their own name or department in `UserManagementPage`, `AuthContext.user` (displayed in `Sidebar` and `Topbar`) was not updated, and `name`/`department` were sent untrimmed.
   - **Fix**: Trimmed `name` and `department` in the `userService.update` payload and called `setUser(updated)` from `useAuth()` when `updated._id === currentUser?._id`.

### Backend Bugs

6. **Malformed JSON and CORS Rejection Returning `500` (`backend/src/middleware/errorMiddleware.js`, `backend/src/app.js`)**
   - **Bug**: `errorHandler` read `err.statusCode || 500` and ignored Express/body-parser's `err.status` (`400`) and `err.type === 'entity.parse.failed'`, causing malformed JSON request bodies to return `500 Internal server error` instead of `400 Bad Request`. Separately, `app.js` passed a plain `Error` (no `statusCode`) when rejecting disallowed CORS origins, returning `500` instead of `403`.
   - **Fix**: Updated `errorHandler` to check `err.statusCode || err.status || 500` and explicitly map `entity.parse.failed` to `400` (`'Invalid JSON payload'`), and updated `app.js` CORS rejection to pass `new ApiError(403, 'Origin not allowed by CORS policy')`.

---

## 3. Tests Added

### Backend (`backend/tests/`)

- **`backend/tests/auth.test.js`** (+3 tests):
  - `PUT /api/auth/profile` updates and `PUT /api/auth/password` validation (`400` on wrong current password, `200` on valid update, login with new password).
  - Deactivated user `403` enforcement on `/api/auth/login` and `/api/auth/me`.
  - Malformed JSON payload returning `400` and disallowed CORS `Origin` returning `403`.
- **`backend/tests/incidents.test.js`** (+1 test, expanded filtering check):
  - `assignedTo=unassigned` query filtering.
  - Role boundaries: developer blocked from assigning on create (`403`), changing priority (`403`), editing `Closed` incidents (`403`), reopening `Closed` incidents (`403`), and deleting incidents (`403`); admin reopening `Closed -> In Progress` and performing cascading delete (`200`, verified `404` afterwards).
- **`backend/tests/dashboardUsers.test.js`** (+1 test):
  - Developer-scoped `GET /api/dashboard/stats` isolation, admin self-demotion (`400`) and self-deletion (`400`) guards, and `DELETE /api/users/:id` unassigning the deleted user's incidents.

### Frontend (`frontend/src/tests/`)

- **`frontend/src/tests/Topbar.test.jsx`** (new, 2 tests):
  - Clicking the bell button opens the Recent Activity popover and renders items; error state Retry button re-fetches activity without closing the popover.
- **`frontend/src/tests/IncidentForm.test.jsx`** (+1 test):
  - Editing mode non-admin disabled priority field and `resolutionNotes` length error rendered with `aria-describedby` linked to the `Resolution Notes` textarea.
- **`frontend/src/tests/AuthContext.test.jsx`** (+2 tests):
  - `getMe` `403` response clears token/session; successful `login()` clears stale `sessionError`.
- **`frontend/src/tests/ProtectedRoute.test.jsx`** (+1 test):
  - `sessionError` view renders both `Retry session verification` and `Sign out` buttons and invokes `refreshUser` and `logout`.
- **`frontend/src/tests/PagesWorkflow.test.jsx`** (new, 4 tests):
  - `ProfilePage` profile save and current-password validation + password change.
  - `RegisterPage` password mismatch validation and trimmed submission redirect to `/dashboard`.
  - `IncidentDetailsPage` status transition, comment posting, and admin delete confirmation modal flow.
  - `UserManagementPage` self-edit modal saving trimmed payload and syncing `AuthContext` via `setUser`.

---

## 4. Exact Test, Lint, Build, and Integration Results

All commands below were executed from `c:\Users\Asus\Desktop\clouddesk` after the final code and test edits:

| Check | Command | Result | Details |
| --- | --- | --- | --- |
| Full Test Script (Backend + Frontend) | `npm test` | **PASS** (exit `0`) | Ran `jest --runInBand` then `vitest run` |
| Backend Tests | `npm run test:backend` | **PASS** (exit `0`) | `3` test suites passed, `15` tests passed, `0` failed (`30.947 s` in `npm test`; `32.305 s` standalone) |
| Frontend Tests | `npm run test:frontend` | **PASS** (exit `0`) | `8` test files passed, `26` tests passed, `0` failed (`34.24 s` in `npm test`; `36.03 s` standalone) |
| Linting (Backend + Frontend) | `npm run lint` | **PASS** (exit `0`) | ESLint completed with `0` errors and `0` warnings across `backend/src`, `backend/tests`, and `frontend/src` |
| Frontend Production Build | `npm run build` | **PASS** (exit `0`) | `vite build` transformed `2110` modules in `11.52 s`; output: `dist/index.html` (`0.47 kB`), `dist/assets/index-Lxmwyj58.css` (`25.28 kB`), `dist/assets/index-D5WzPFlz.js` (`770.70 kB`, gzip `220.70 kB`) |
| Live HTTP API Integration Check | `node ".../scratch/api_integration_check.js"` | **PASS** (exit `0`) | `LIVE_API_INTEGRATION_OK` against `backend/src/app.js` + `MongoMemoryServer` over TCP `127.0.0.1` |

---

## 5. Remaining Issues and Limitations

1. **Bundle Size Warning in Production Build**: `vite build` still warns that `dist/assets/index-D5WzPFlz.js` (`770.70 kB`) exceeds Vite's default `500 kB` chunk-size threshold (primarily due to `recharts` and page routes bundled into a single chunk). Route-level `React.lazy` code-splitting or Rollup `manualChunks` was not introduced to keep the build configuration minimal.
2. **No Live Browser E2E or Persistent MongoDB Run**: Neither a local MongoDB daemon (`27017`) nor a running Vite dev server + browser E2E suite (Playwright/Cypress) was executed against persistent storage; frontend UI tests run in `jsdom` with mocked service modules, while API integration was verified via Supertest and a live HTTP/TCP `MongoMemoryServer` harness.
3. **Production `.env` Requirement**: `backend/src/config/env.js` intentionally throws at startup in `NODE_ENV=production` unless `JWT_SECRET` is set to at least 32 characters; a real deployment requires valid `.env` / environment variables and a reachable MongoDB instance.
4. **Pre-existing Uncommitted Workspace Changes**: `git status` shows prior uncommitted changes from earlier activities (such as `docs/CODE0_ACTIVITY_2.md` and `docs/CODE0_USAGE.md`) alongside this activity's changes; per instructions, nothing was committed or pushed.
