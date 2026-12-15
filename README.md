# CloudDesk

**From Incident to Resolution.**

CloudDesk is a full-stack MERN (MongoDB, Express.js, React.js, Node.js) cloud operations and incident management platform built for engineering and IT operations teams to report, triage, assign, monitor, discuss, and resolve technical incidents through a centralized dashboard.

---

## Problem Statement

Internal engineering and SRE teams often lose critical response time when incident reports, status transitions, assignee ownership, technical discussions, and compliance audit trails are scattered across chat threads and spreadsheets. Without role-based workflow enforcement or real-time operational analytics, high-severity incidents risk being overlooked or prematurely closed without verified resolution.

## Solution

CloudDesk centralizes the entire incident lifecycle in a single role-aware operations console:
- Enforces strict **workflow transitions** (`Open` → `In Progress` → `Resolved` → `Closed`) on the backend so unresolved incidents cannot be closed prematurely.
- Separates **ADMIN** (full triage, assignment, priority control, closure, user management, audit history) and **DEVELOPER** (incident reporting, assigned incident execution, progress updates, collaboration comments) responsibilities using JWT authentication and backend RBAC middleware.
- Calculates live **operational KPIs and analytics** directly from MongoDB aggregation pipelines.
- Records an immutable **audit log** for every incident creation, assignment, priority change, status change, resolution, and closure.

---

## Key Features

- **Authentication & RBAC**: Registration, login, bcrypt password hashing, JWT session persistence, expired/invalid token handling, rate-limited auth endpoints, and role-based route protection.
- **Incident Lifecycle Management**: Create, inspect, edit, assign, prioritize, transition statuses, resolve with resolution notes, and close incidents.
- **Search, Filtering, Sorting & Pagination**: Filter by status, priority, category, and assignee; search across title, description, service, and incident code (`INC-XXXX`); sort by creation date or severity weight.
- **Comments & Immutable Audit Trail**: Chronological incident discussion threads (restricted to authorized participants) and admin-visible audit logs tracking previous and new values.
- **Operational Dashboard & Analytics**: Live KPI cards and 4 Recharts visualizations (by priority, by status, by category, and 14-day reported vs. resolved trends) backed by MongoDB aggregations.
- **User Management (Admin Only)**: Search/filter team members, update roles/departments/active status, and safely remove accounts.
- **Profile Management**: Update user profile metadata and change password.

---

## Technology Stack

- **Frontend**: React 18, Vite, JavaScript (ES6+), React Router DOM, Axios, Tailwind CSS, Recharts, Lucide React
- **Backend**: Node.js, Express.js, Mongoose ODM, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, `express-validator`, `helmet`, `cors`, `express-rate-limit`
- **Database**: MongoDB (Local MongoDB or MongoDB Atlas compatible)
- **Testing & Quality**: Jest, Supertest, `mongodb-memory-server`, Vitest, React Testing Library, ESLint

---

## Architecture & Folder Structure

Detailed design notes are available in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

```text
clouddesk/
├── backend/
│   ├── src/
│   │   ├── config/          # Environment loading & MongoDB connection
│   │   ├── controllers/     # HTTP request/response handlers
│   │   ├── middleware/      # Auth, RBAC, validation, rate limit, error handling
│   │   ├── models/          # Mongoose schemas (User, Incident, Comment, AuditLog)
│   │   ├── routes/          # Express REST route definitions
│   │   ├── services/        # Business logic, aggregations, audit recording
│   │   ├── utils/           # ApiError, response helper, status transitions, seed.js
│   │   ├── validators/      # express-validator schemas
│   │   ├── app.js           # Express app composition
│   │   └── server.js        # Server bootstrap & graceful shutdown
│   ├── tests/               # Jest + Supertest + mongodb-memory-server tests
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/      # common/, layout/, dashboard/, incidents/
│   │   ├── context/         # AuthContext, ToastContext
│   │   ├── hooks/           # Context hooks
│   │   ├── pages/           # Login, Register, Dashboard, Incidents, Users, Profile, 404
│   │   ├── services/        # Axios client & API modules
│   │   ├── tests/           # Vitest + React Testing Library specs
│   │   ├── utils/           # Constants, badge styles, date helpers
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   └── package.json
├── docs/
│   ├── API_DOCUMENTATION.md
│   ├── ARCHITECTURE.md
│   ├── CODE0_ACTIVITY_1.md
│   ├── CODE0_ACTIVITY_2.md
│   ├── CODE0_ACTIVITY_3.md
│   ├── CODE0_ACTIVITY_4.md
│   ├── CODE0_ACTIVITY_5.md
│   ├── CODE0_USAGE.md
│   └── TESTING.md
├── screenshots/             # Local UI screenshots (add after running locally)
├── docker-compose.yml       # Optional local MongoDB 7 container
├── .gitignore
├── package.json             # Root scripts with concurrently
└── README.md
```

---

## Database Models

1. **User (`backend/src/models/User.js`)**: `name`, `email` (unique), `password` (bcrypt hashed, excluded from queries/JSON), `role` (`ADMIN` | `DEVELOPER`), `department`, `isActive`, timestamps.
2. **Incident (`backend/src/models/Incident.js`)**: `incidentCode` (unique), `title`, `description`, `category`, `priority`, `priorityWeight`, `status`, `affectedService`, `environment`, `resolutionNotes`, `reportedBy` (ref `User`), `assignedTo` (ref `User`), `resolvedAt`, `closedAt`, timestamps, compound & text indexes.
3. **Comment (`backend/src/models/Comment.js`)**: `incidentId` (ref `Incident`), `userId` (ref `User`), `message`, timestamps.
4. **AuditLog (`backend/src/models/AuditLog.js`)**: `action`, `performedBy` (ref `User`), `incidentId` (ref `Incident`), `previousValue`, `newValue`, `summary`, `timestamp`.

---

## API Documentation

Full endpoint specifications, validation rules, status transition rules, and response schemas are documented in [docs/API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md).

---

## Prerequisites (Windows)

- **Node.js** (v18+ LTS or newer) and **npm**
- **MongoDB**: either a local MongoDB Community Server installation, **Docker Desktop** (via included `docker-compose.yml`), or a **MongoDB Atlas** cluster URI
- **Git**

---

## Installation & Environment Setup

1. **Install all workspace dependencies** (from `clouddesk/` in Windows Command Prompt):
   ```cmd
   npm run install:all
   ```

2. **Configure environment variables**:
   - Copy `backend\.env.example` to `backend\.env`:
     ```cmd
     copy backend\.env.example backend\.env
     ```
   - Update `backend\.env` with your MongoDB connection string and a strong `JWT_SECRET` (at least 32 characters):
     ```env
     NODE_ENV=development
     PORT=5000
     MONGODB_URI=mongodb://127.0.0.1:27017/clouddesk
     JWT_SECRET=your_strong_random_secret_here
     JWT_EXPIRES_IN=7d
     CORS_ORIGIN=http://localhost:5173
     ```
   - Optional: copy `frontend\.env.example` to `frontend\.env` (defaults to Vite proxy `/api` or `http://localhost:5000/api`):
     ```cmd
     copy frontend\.env.example frontend\.env
     ```

---

## How to Start MongoDB

Choose one of the following options:

- **Option A — Docker Desktop (recommended if MongoDB isn't installed natively)**:
  ```cmd
  docker compose up -d
  ```
- **Option B — Local MongoDB Community Service on Windows**:
  ```cmd
  net start MongoDB
  ```
- **Option C — MongoDB Atlas**:
  Set `MONGODB_URI` in `backend\.env` to your Atlas `mongodb+srv://...` connection string.

---

## Seed Demo Data

Populate realistic demo users, incidents, comments, and audit history (refuses to run when `NODE_ENV=production`):

```cmd
npm run seed
```

### Seeded Demo Accounts (created only when you run `npm run seed`)

| Role | Email | Password |
| :--- | :--- | :--- |
| `ADMIN` | `admin@clouddesk.dev` | `Password123!` |
| `DEVELOPER` | `priya@clouddesk.dev` | `Password123!` |
| `DEVELOPER` | `rohan@clouddesk.dev` | `Password123!` |
| `DEVELOPER` | `elena@clouddesk.dev` | `Password123!` |

---

## Running the Application

- **Run both backend and frontend concurrently**:
  ```cmd
  npm run dev
  ```
  - Frontend URL: `http://localhost:5173`
  - Backend API URL: `http://localhost:5000/api`
  - Health Check: `http://localhost:5000/api/health`

- **Run individually**:
  ```cmd
  npm run dev:backend
  npm run dev:frontend
  ```

- **Build frontend for production**:
  ```cmd
  npm run build
  ```

---

## Running Tests & Linting

See [docs/TESTING.md](docs/TESTING.md) for full test coverage details.

```cmd
npm run test:backend
npm run test:frontend
npm test
npm run lint
```

---

## Screenshots

The following screenshots showcase the major features and workflows of CloudDesk, including incident reporting, response management, operational monitoring, and user dashboards.

- `screenshots/admin_dashboard.png` — Admin Dashboard displaying the administrative overview and incident management information.
- `screenshots/incident_raising.png` — Incident Raising page for submitting new incidents.
- `screenshots/live_response.png` — Live Response interface showing incident response activities.
- `screenshots/marking_response.png` — Marking Response interface for recording incident responses.
- `screenshots/progress_check.png` — Progress Check page for monitoring incident resolution progress.
- `screenshots/report_incident.png` — Report Incident page for creating and submitting incident reports.
- `screenshots/search_incidents.png` — Search Incidents interface for finding and reviewing reported incidents.
- `screenshots/user_dashboard.png` — User Dashboard displaying the user-facing incident overview.
- `screenshots/user-dashboard.png` — Additional User Dashboard view showing another part of the user experience.
- `screenshots/view_request.png` — View Request page for reviewing submitted incident requests.

### Admin Dashboard
![Admin Dashboard](screenshots/admin_dashboard.png)

### Incident Reporting
![Incident Raising](screenshots/incident_raising.png)

![Report Incident](screenshots/report_incident.png)

### Incident Response and Tracking
![Live Response](screenshots/live_response.png)

![Marking Response](screenshots/marking_response.png)

![Progress Check](screenshots/progress_check.png)

### Incident Search and Review
![Search Incidents](screenshots/search_incidents.png)

![View Request](screenshots/view_request.png)

### User Dashboard
![User Dashboard](screenshots/user_dashboard.png)

![Additional User Dashboard View](screenshots/user-dashboard.png)

---

## AI Development Experience (Code0)

Documented development activities and review logs are maintained in [docs/CODE0_USAGE.md](docs/CODE0_USAGE.md) alongside individual activity reports:

1. **Activity 1 — Architecture Review** ([docs/CODE0_ACTIVITY_1.md](docs/CODE0_ACTIVITY_1.md)): Reviewed separation of concerns across `backend/src/` and `frontend/src/`, RBAC boundaries, Mongoose schemas, and architectural risks.
2. **Activity 2 — Frontend Review & Improvement** ([docs/CODE0_ACTIVITY_2.md](docs/CODE0_ACTIVITY_2.md)): Improved session recovery, safe API error handling, Topbar activity error feedback, form accessibility/limits, and dashboard chart wording.
3. **Activity 3 — Full-Stack Testing & Bug Fixes** ([docs/CODE0_ACTIVITY_3.md](docs/CODE0_ACTIVITY_3.md)): Fixed swapped Topbar notification/retry handlers, misplaced `IncidentForm` resolution error, `ProfilePage` password validation, `AuthContext`/`ProtectedRoute` recovery, `UserManagementPage` self-sync, and backend JSON/CORS error codes; expanded backend and frontend test suites and verified live HTTP API integration.
4. **Activity 4 — Final Assessment Review** ([docs/CODE0_ACTIVITY_4.md](docs/CODE0_ACTIVITY_4.md)): Audited all features, security controls, test/lint/build gates, environment configuration, and GitHub readiness.
5. **Activity 5 — Final Documentation & Submission Preparation** ([docs/CODE0_ACTIVITY_5.md](docs/CODE0_ACTIVITY_5.md)): Updated `README.md`, organized documentation and `CODE0_USAGE.md`, verified `.gitignore` and repository hygiene, and documented remaining pre-push tasks.

---

## Known Limitations & Future Enhancements

- **Known Limitations**:
  - Real-time notifications in the top bar load on demand when opened rather than streaming over WebSockets.
  - Incident attachments/file uploads are not included in the initial scope.
- **Future Enhancements**:
  - WebSocket / Server-Sent Events (SSE) live incident feed updates.
  - SLA timer tracking and automated escalation alerts.
  - Email/Slack webhook integrations on Critical (`P1`) incident creation.
  - CSV/PDF operational report exports.

---

## GitHub Repository Information

- **Repository**: [https://github.com/AmruthaHasini-KLU/cloud_desk](https://github.com/AmruthaHasini-KLU/cloud_desk) (`origin`: `https://github.com/AmruthaHasini-KLU/cloud_desk.git`)
- **Assessment**: Frigga Cloud Labs — Software Developer Intern Technical Assessment
