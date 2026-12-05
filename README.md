# Zhahi Tech Training — TrainMaster ERP

A full-stack **Staff, Student, Intern, and Institute Management System (ERP)** built with **FastAPI**, **React (Vite)**, **Next.js**, and **PostgreSQL**. It provides role-based portals for Administrators/Staff, Students, Interns, and HR, along with an AI-powered institute assistant.

---

## Key Features

### Role-Based Portals (`frontend/`)
- **Admin & Staff ERP**:
  - Dashboard with live institute metrics (students, staff, courses, batches, today's attendance, recent enrollments)
  - Admissions & student registration workflow
  - Student directory, fee management, and leave management
  - Staff directory, profiles, attendance tracking, attendance reports, and task assignments
  - Course catalog, batch management, class schedules/timetables, and daily batch reports
  - Internship management and approvals workflow
  - AI Insights & conversational assistant (`/api/v1/ai`)
- **Student Portal (`/student/*`)**:
  - Dashboard, profile, enrolled courses, batch details, and timetable
  - Attendance tracking, study materials, session recordings, assignments, projects, and assessments
  - Certificates, placements, fee details, payments, leave requests, notifications, and support
- **Intern Portal (`/intern/*`)**:
  - Dashboard, profile, internship details, mentor info, and meetings
  - Tasks, projects, daily & weekly reports, resources, attendance, evaluations, feedback, and certificates
- **HR Portal (`/hr/*`)**:
  - Placement management and session recordings

### Next.js Frontend (`frontend-next/`)
- App Router-based Next.js 16 + TypeScript client covering core ERP modules (dashboard, students, staff, staff attendance & reports, courses, batches, attendance, assignments, fees, leaves, reports, and AI insights).

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Backend** | Python 3.12, FastAPI, SQLAlchemy, Alembic, Pydantic Settings, Uvicorn |
| **Auth & Security** | JWT (`python-jose`), `passlib` + `bcrypt`, role-based permissions |
| **Database** | PostgreSQL 16 (`psycopg`), SQLite (local development) |
| **AI** | Google Generative AI (`google-generativeai`) |
| **Primary Frontend** | React 19, Vite 8, Tailwind CSS v4, Material UI (`@mui/material`), TanStack Query, React Router v7, Axios, Lucide React |
| **Next.js Frontend** | Next.js 16, React 19, TypeScript, Tailwind CSS v4, Axios |
| **Infrastructure** | Docker, Docker Compose, Nginx |
| **Testing & Linting** | `pytest`, `httpx` (backend); `oxlint` (frontend) |

---

## Project Structure

```text
.
├── backend/
│   ├── app/
│   │   ├── api/            # Shared dependencies (auth, DB session)
│   │   ├── core/           # Config, security, exceptions
│   │   ├── db/             # Database setup, portal migrations, demo seeding
│   │   ├── modules/        # Domain modules (auth, students, staff, courses, batches,
│   │   │                   # attendance, admissions, internships, placements,
│   │   │                   # approvals, recordings, notifications, ai)
│   │   └── main.py         # FastAPI application & router registration
│   ├── migrations/         # Alembic migration scripts
│   ├── tests/              # Pytest API test suite
│   ├── uploads/            # Uploaded media (served at /uploads)
│   ├── alembic.ini
│   ├── Dockerfile
│   ├── init_db.py          # Table creation & initial roles/admin bootstrap
│   └── requirements.txt
├── frontend/               # Primary React + Vite SPA
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── layouts/
│   │   ├── pages/          # Admin/Staff ERP & public pages
│   │   ├── portals/        # Student, Intern, and HR portals
│   │   └── services/
│   ├── Dockerfile
│   └── package.json
├── frontend-next/          # Next.js 16 (App Router) frontend
│   ├── app/
│   ├── components/
│   ├── Dockerfile
│   └── package.json
├── docker-compose.yml      # PostgreSQL + Backend + Frontend orchestration
└── PROJECT_ASSESSMENT.md   # Architecture review and roadmap notes
```

---

## Getting Started

### Option 1: Docker Compose (Recommended)

1. Review and update the environment variables in `docker-compose.yml` (especially `POSTGRES_PASSWORD` and `SECRET_KEY`).
2. Start all services:
   ```bash
   docker compose up --build
   ```
3. Access the applications:
   - **Frontend (Vite/Nginx)**: http://localhost:5173
   - **Backend API**: http://localhost:8000
   - **API Docs (Swagger UI)**: http://localhost:8000/docs

---

### Option 2: Local Development Setup

#### 1. Backend (FastAPI)

```bash
cd backend
python -m venv venv
```

Activate the virtual environment:
- **Windows (PowerShell)**:
  ```powershell
  .\venv\Scripts\Activate.ps1
  ```
- **macOS / Linux**:
  ```bash
  source venv/bin/activate
  ```

Install dependencies and configure environment variables:
```bash
pip install -r requirements.txt
cp .env.example .env
```

Update `backend/.env` with your local settings:
```env
SECRET_KEY=replace-with-a-long-random-secret
DATABASE_URL=postgresql+psycopg://username:password@localhost:5432/trainmaster
ENVIRONMENT=development
CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
# Optional
ADMIN_BOOTSTRAP_PASSWORD=change-this-in-production
GEMINI_API_KEY=your-gemini-api-key
```

Run database migrations or initialize the database, then start the server:
```bash
# Run Alembic migrations (if using a fresh PostgreSQL DB)
alembic upgrade head

# Initialize base tables, roles (SuperAdmin, Staff, Student), and admin user
python init_db.py

# (Optional) Seed demo portal data
python -m app.db.seed_demo_portals

# Start FastAPI dev server
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

#### 2. Primary Frontend (React + Vite)

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```
The Vite app runs at http://localhost:5173 and reads `VITE_API_BASE_URL` (defaults to `http://localhost:8000/api/v1`).

#### 3. Next.js Frontend (Optional)

```bash
cd frontend-next
npm install
npm run dev
```
The Next.js app runs at http://localhost:3000.

---

## Testing & Linting

- **Backend Tests**:
  ```bash
  cd backend
  pytest
  ```
- **Frontend Lint**:
  ```bash
  cd frontend
  npm run lint
  ```
- **Frontend Production Build**:
  ```bash
  cd frontend
  npm run build
  ```

---

## API Overview

All API routes are prefixed with `/api/v1` (interactive OpenAPI docs available at `/docs` and `/api/v1/openapi.json`):

- `/api/v1/auth` — Authentication & current user
- `/api/v1/dashboard/stats` — Institute overview statistics
- `/api/v1/students`, `/api/v1/fees`, `/api/v1/leaves`, `/api/v1/student-portal` — Student lifecycle, fees, leaves, and portal
- `/api/v1/staff`, `/api/v1/staff-attendance`, `/api/v1/tasks` — Staff management, attendance, and tasks
- `/api/v1/courses`, `/api/v1/batches`, `/api/v1/schedules`, `/api/v1/attendance` — Academics, timetables, and attendance
- `/api/v1/admissions`, `/api/v1/approvals` — Admissions and approval workflows
- `/api/v1/internships`, `/api/v1/intern-portal` — Internship programs and intern portal
- `/api/v1/placements`, `/api/v1/recordings` — Placements and session recordings
- `/api/v1/notifications`, `/api/v1/ai` — Notifications and AI assistant
