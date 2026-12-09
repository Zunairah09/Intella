# INTELLA — Personalized Learning & Assessment Platform

> *"AI helps teachers teach better and helps students learn — not do the learning for them."*

INTELLA is a full-stack educational SaaS platform built with **React + TypeScript + Vite + Tailwind CSS**, **Node.js + Express + TypeScript**, **Prisma ORM**, and **PostgreSQL**. Every student receives personalized questions aligned to the exact same learning objectives, faculty-approved study materials, and difficulty level, while faculty retain full authority over question approval, evaluation, and final marks.

---

## Project Structure

```text
intella/
├── backend/
│   ├── prisma/
│   │   ├── migrations/
│   │   │   ├── 0001_init/migration.sql
│   │   │   └── migration_lock.toml
│   │   ├── schema.prisma
│   │   └── seed.ts
│   ├── src/
│   │   ├── config/          # Env, Prisma client, Multer upload, Swagger OpenAPI
│   │   ├── controllers/     # Route handlers for all modules
│   │   ├── middleware/      # Auth, RBAC, Zod validation, Rate limiting, Audit log, Errors
│   │   ├── routes/          # Versioned /api/v1 REST routes
│   │   ├── services/        # AI provider, Question Gen, AI Hints, AI Eval, AI Flags, Analytics, Progress
│   │   ├── utils/           # JWT, bcrypt, errors, response helpers
│   │   ├── validators/      # Zod request schemas
│   │   ├── app.ts
│   │   └── server.ts
│   ├── tests/
│   │   ├── setup.ts
│   │   └── intella.api.test.ts
│   ├── package.json
│   └── tsconfig.json
├── frontend/
│   ├── src/
│   │   ├── components/      # Logo, reusable UI primitives, state indicators
│   │   ├── contexts/        # AuthContext
│   │   ├── layouts/         # Responsive Faculty & Student DashboardLayout
│   │   ├── pages/
│   │   │   ├── faculty/     # Dashboard, Students, Subjects, Materials, Assignment Creation, Review, Grading, Analytics
│   │   │   ├── student/     # Dashboard, My Learning, Materials, Assignments, Workspace, AI Assistant, Progress
│   │   │   └── shared/      # Notifications, Profile & Settings
│   │   ├── routes/          # AppRoutes & ProtectedRoute
│   │   ├── services/        # Typed Axios client & API modules
│   │   ├── types/
│   │   └── utils/
│   ├── package.json
│   └── vite.config.ts
├── .env.example
├── docker-compose.yml
├── package.json
└── README.md
```

---

## Prerequisites

- **Node.js** >= 20
- **PostgreSQL** >= 15 (local installation or Docker Desktop)

---

## Local Setup & Running Instructions

### 1. Install Dependencies

```bash
cd backend
npm install

cd ../frontend
npm install
```

### 2. Configure PostgreSQL

Option A — Using Docker Compose:

```bash
docker compose up -d
```

Option B — Using a local PostgreSQL instance: create a database named `intella_db` and user `intella` (or update `DATABASE_URL` accordingly).

### 3. Configure Environment Variables

Copy `.env.example` to `.env` at the project root (and optionally `backend/.env`):

```bash
cp .env.example .env
```

Key environment variables:
- `DATABASE_URL`: PostgreSQL connection string (`postgresql://intella:intella_password@localhost:5432/intella_db?schema=public`)
- `JWT_SECRET`: Secret key used to sign JWT access tokens
- `AI_PROVIDER`: `none` (default), `openai`, `gemini`, or `anthropic`
- `AI_API_KEY`: Server-side API key for the selected AI provider (never exposed to the frontend)
- `AI_MODEL`: Model identifier (e.g., `gpt-4o-mini`, `gemini-2.0-flash`, `claude-3-5-sonnet-latest`)

### 4. Run Prisma Migrations

```bash
cd backend
npx prisma generate
npx prisma migrate deploy
```

### 5. Seed the Database

```bash
cd backend
npm run prisma:seed
```

### 6. Start the Backend Server

```bash
cd backend
npm run dev
```

Backend API runs at `http://localhost:4000` (API prefix `/api/v1`).

### 7. Start the Frontend Development Server

```bash
cd frontend
npm run dev
```

Frontend runs at `http://localhost:5173`.

### 8. Access Swagger / OpenAPI Documentation

Open `http://localhost:4000/api/docs` in your browser (or `http://localhost:4000/api/docs.json` for raw OpenAPI JSON).

### 9. Run Tests

```bash
cd backend
npm test
```

*(By default `npm test` runs the full Express + Supertest API test suite against an in-memory relational Prisma test double so tests execute deterministically without a live database. Set `RUN_INTEGRATION_PG=true` with a test `DATABASE_URL` to run directly against PostgreSQL.)*

---

## Demo Login Credentials (Local Development Only)

- **Faculty Account:** `faculty@intella.edu` / `Faculty@123`
- **Second Faculty Account:** `faculty2@intella.edu` / `Faculty@123`
- **Student Accounts:**
  - `student@intella.edu` / `Student@123` (Aarav Patel)
  - `maya@intella.edu` / `Student@123` (Maya Lin)
  - `liam@intella.edu` / `Student@123` (Liam O'Connor)
  - `sofia@intella.edu` / `Student@123` (Sofia Rodriguez)

---

## External Services Requiring Configuration

1. **PostgreSQL Instance (`DATABASE_URL`)**: Required for persistence, migrations, seeding, and production runtime.
2. **External AI Provider (`AI_PROVIDER` + `AI_API_KEY`)**:
   - When `AI_PROVIDER="none"` (default), personalized question generation uses a clearly labelled **`DEV_FALLBACK`** generator (`generationSource: "DEV_FALLBACK"`), and the student AI Learning Assistant / AI Evaluation Suggestion honestly returns `503 AI_PROVIDER_UNAVAILABLE` rather than pretending to be live AI.
   - Set `AI_PROVIDER` (`openai`, `gemini`, or `anthropic`) and `AI_API_KEY` in `.env` to enable live LLM question generation, guided student hints, and faculty evaluation suggestions.
