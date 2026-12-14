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
│   ├── ARCHITECTURE.md
│   ├── API_DOCUMENTATION.md
│   ├── TESTING.md
│   └── CODE0_USAGE.md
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

Screenshots will be captured and stored in the `screenshots/` directory after local verification:

- `screenshots/01-login.png` *(Pending local capture)*
- `screenshots/02-dashboard.png` *(Pending local capture)*
- `screenshots/03-incidents-list.png` *(Pending local capture)*
- `screenshots/04-incident-details.png` *(Pending local capture)*
- `screenshots/05-user-management.png` *(Pending local capture)*

---

## AI Development Experience (Code0)

This assessment requires documenting genuine interactions with the **Code0 VS Code Extension** (`frigga.code0`). Full structured templates for 5 development activities are maintained in [docs/CODE0_USAGE.md](docs/CODE0_USAGE.md) and are currently **pending real Code0 VS Code sessions** (not fabricated):

1. **Architecture Review**: Reviewing separation of concerns across `backend/src/` routes, controllers, services, and `frontend/src/` state/API modules.
2. **React Component Development & Review**: Inspecting and refining UI/UX flows in `IncidentDetailsPage.jsx` and `AnalyticsCharts.jsx`.
3. **Express REST API & RBAC Review**: Auditing request validators, JWT auth middleware, and status transition rules in `incidentRoutes.js` and `incidentService.js`.
4. **MongoDB / Mongoose Integration & Aggregation Debugging**: Verifying schema indexes, aggregation pipelines in `dashboardService.js`, and seed data in `seed.js`.
5. **Refactoring & Test Coverage Assistance**: Reviewing and expanding Jest/Supertest and Vitest/React Testing Library specs.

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

- **Repository**: _Add your GitHub repository URL prior to submission_
- **Assessment**: Frigga Cloud Labs — Software Developer Intern Technical Assessment
