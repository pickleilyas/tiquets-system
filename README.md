# HelpDeskPro

> Full-stack support ticket management system — PERN Stack (PostgreSQL, Express, React, Node.js)

![Node.js](https://img.shields.io/badge/Node.js-18-339933?logo=nodedotjs&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15-4169E1?logo=postgresql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)
![JWT](https://img.shields.io/badge/Auth-JWT-000000?logo=jsonwebtokens&logoColor=white)
![Swagger](https://img.shields.io/badge/API-Swagger-85EA2D?logo=swagger&logoColor=black)

---

## Table of Contents

1. [Overview](#overview)
2. [Features](#features)
3. [Tech Stack](#tech-stack)
4. [Architecture](#architecture)
5. [Database Schema (ERD)](#database-schema-erd)
6. [Quick Start — Docker](#quick-start--docker)
7. [Manual Setup](#manual-setup-without-docker)
8. [Environment Variables](#environment-variables)
9. [API Reference](#api-reference)
10. [Swagger Documentation](#swagger-documentation)
11. [Business Rules](#business-rules)
12. [Test Credentials](#test-credentials)
13. [Project Structure](#project-structure)
14. [Useful Commands](#useful-commands)
15. [Troubleshooting](#troubleshooting)

---

## Overview

HelpDeskPro is a production-ready support ticket management system. It allows organizations to track, prioritize, and resolve support tickets through a clean and responsive interface. The system enforces strict ticket lifecycle rules, supports role-based access control, and provides real-time statistics through a dashboard.

**Key capabilities:**
- Ticket lifecycle management with enforced state transitions
- Role-based access: `admin` manages assignments, `agent` handles tickets
- Full-text search and multi-criteria filtering on ticket lists
- Paginated ticket listing (8 per page)
- Per-ticket comment threads with business rule enforcement
- Live dashboard: ticket counts + top agents by resolved tickets
- Interactive API documentation via Swagger UI
- Fully containerized with Docker Compose (one command to run everything)

---

## Features

### Authentication & Security
- JWT-based stateless authentication (24h token expiry)
- bcrypt password hashing (cost factor 10)
- Role-based middleware (`admin` / `agent`) on protected routes
- Zod schema validation on all inputs with descriptive error messages
- Centralized error handler returning consistent `{ error }` JSON responses

### Ticket Management
- Create, read, update tickets with full validation
- Priority levels: `low` / `medium` / `high`
- Status lifecycle: `open` → `in_progress` → `resolved` → `closed`
- Assign tickets to agents (admin only)
- Filter by status, priority, assigned agent, or free-text search
- Pagination with page/total metadata

### Comments
- Threaded comments per ticket ordered chronologically
- Author name resolved via JOIN on every response
- Hard block on commenting on closed tickets (HTTP 400)

### Dashboard
- Total ticket count
- Open ticket count
- In-progress ticket count
- Top 5 agents ranked by resolved ticket count

### Infrastructure
- Docker Compose with health-checked PostgreSQL
- Auto-applied DB schema on first container start
- One-shot seed container (runs once, then exits)
- Hot-reload on both backend and frontend via volume mounts
- Swagger UI at `/api-docs` with persistent JWT authorization

---

## Tech Stack

| Layer      | Technology                        | Purpose                              |
|------------|-----------------------------------|--------------------------------------|
| Frontend   | React 18 + Vite                   | UI framework + dev server            |
| Styling    | Tailwind CSS                      | Utility-first CSS                    |
| Routing    | React Router v6                   | Client-side navigation               |
| HTTP       | Axios                             | API requests with JWT interceptor    |
| Backend    | Node.js + Express                 | REST API server                      |
| Auth       | jsonwebtoken + bcrypt             | JWT signing + password hashing       |
| Validation | Zod                               | Request body schema validation       |
| Database   | PostgreSQL 15                     | Relational data store                |
| ORM/Driver | node-postgres (pg)                | PostgreSQL connection pool           |
| API Docs   | Swagger UI + swagger-jsdoc        | Interactive API documentation        |
| Container  | Docker + Docker Compose           | Local development environment        |

---

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                     Browser                             │
│              React 18 + Vite (port 5173)                │
│   Login │ Dashboard │ TicketList │ TicketDetail │ Create │
└──────────────────────┬──────────────────────────────────┘
                       │ HTTP/JSON (axios + JWT header)
                       ▼
┌─────────────────────────────────────────────────────────┐
│              Express API Server (port 5000)             │
│                                                         │
│  /api/auth      → authController                        │
│  /api/tickets   → ticketsController + commentsController│
│  /api/dashboard → dashboardController                   │
│  /api/users     → inline handler                        │
│  /api-docs      → Swagger UI                            │
│                                                         │
│  Middleware: authenticate → requireRole → controller    │
│  Validation: Zod schemas on all POST/PUT/PATCH bodies   │
└──────────────────────┬──────────────────────────────────┘
                       │ SQL queries (pg Pool)
                       ▼
┌─────────────────────────────────────────────────────────┐
│              PostgreSQL 15 (port 5432)                  │
│                                                         │
│  tables:  users │ tickets │ ticket_comments             │
│  indexes: status │ priority │ assigned_to │ created_at  │
└─────────────────────────────────────────────────────────┘
```

---

## Database Schema (ERD)

```mermaid
erDiagram
    USERS {
        UUID id PK
        VARCHAR(100) name
        VARCHAR(150) email UK
        TEXT password_hash
        VARCHAR(10) role
        TIMESTAMPTZ created_at
    }

    TICKETS {
        UUID id PK
        VARCHAR(255) title
        TEXT description
        VARCHAR(10) priority
        VARCHAR(15) status
        UUID created_by FK
        UUID assigned_to FK
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    TICKET_COMMENTS {
        UUID id PK
        UUID ticket_id FK
        UUID author_id FK
        TEXT message
        TIMESTAMPTZ created_at
    }

    USERS ||--o{ TICKETS : "creates (created_by)"
    USERS ||--o{ TICKETS : "assigned to (assigned_to)"
    USERS ||--o{ TICKET_COMMENTS : "writes (author_id)"
    TICKETS ||--o{ TICKET_COMMENTS : "has (ticket_id)"
```

### Constraints & Indexes

| Table | Constraint / Index | Detail |
|---|---|---|
| `users` | PRIMARY KEY | `id` UUID |
| `users` | UNIQUE | `email` |
| `users` | CHECK | `role IN ('admin', 'agent')` |
| `tickets` | PRIMARY KEY | `id` UUID |
| `tickets` | FOREIGN KEY | `created_by → users.id` |
| `tickets` | FOREIGN KEY | `assigned_to → users.id` (nullable) |
| `tickets` | CHECK | `priority IN ('low', 'medium', 'high')` |
| `tickets` | CHECK | `status IN ('open', 'in_progress', 'resolved', 'closed')` |
| `tickets` | INDEX | `idx_tickets_status` |
| `tickets` | INDEX | `idx_tickets_priority` |
| `tickets` | INDEX | `idx_tickets_assigned_to` |
| `tickets` | INDEX | `idx_tickets_created_at` |
| `ticket_comments` | PRIMARY KEY | `id` UUID |
| `ticket_comments` | FOREIGN KEY | `ticket_id → tickets.id ON DELETE CASCADE` |
| `ticket_comments` | FOREIGN KEY | `author_id → users.id` |
| `ticket_comments` | INDEX | `idx_comments_ticket_id` |

---

## Quick Start — Docker

### Prerequisites
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) installed and running
- A free [Docker Hub account](https://hub.docker.com/signup) (required to pull images)

### Step 1 — Log in to Docker Hub

```bash
docker login
```

### Step 2 — Clone & configure

```bash
git clone <repo-url>
cd helpdeskpro

cp .env.example .env
```

Edit `.env`:

```env
DB_USER=postgres
DB_PASSWORD=yourpassword
JWT_SECRET=your_super_secret_key
```

> Generate a strong JWT secret:
> ```bash
> node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
> ```

### Step 3 — Start everything

```bash
docker compose up --build
```

What happens on first run:
1. PostgreSQL 15 starts and applies `migrations/init.sql`
2. Seed container runs once — creates 3 users, 21 tickets, 20 comments — then exits
3. Express backend starts on port **5000**
4. Vite frontend starts on port **5173**

> First build takes ~3 minutes (image downloads + npm installs)

### Step 4 — Open the app

| Service | URL |
|---|---|
| Frontend App | http://localhost:5173 |
| Backend API | http://localhost:5000 |
| Swagger UI | http://localhost:5000/api-docs |

---

## Manual Setup (without Docker)

### Prerequisites
- Node.js 18+
- PostgreSQL 15+

### Backend

```bash
cd backend
cp .env.example .env
# fill in DB credentials and JWT_SECRET

npm install
psql -U postgres -d helpdeskpro -f migrations/init.sql
node seed.js
npm start
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

---

## Environment Variables

### Root `.env` (Docker Compose)

| Variable | Description | Example |
|---|---|---|
| `DB_USER` | PostgreSQL username | `postgres` |
| `DB_PASSWORD` | PostgreSQL password | `strongpassword` |
| `JWT_SECRET` | JWT signing secret (keep this long and random) | `a3f9c2e1b7...` |

### `backend/.env` (manual setup only)

| Variable | Description | Default |
|---|---|---|
| `PORT` | Express server port | `5000` |
| `DB_HOST` | PostgreSQL host | `localhost` |
| `DB_PORT` | PostgreSQL port | `5432` |
| `DB_NAME` | Database name | `helpdeskpro` |
| `DB_USER` | PostgreSQL user | `postgres` |
| `DB_PASSWORD` | PostgreSQL password | — |
| `JWT_SECRET` | JWT signing secret | — |

---

## API Reference

All endpoints except `POST /api/auth/login` require:
```
Authorization: Bearer <token>
```

### Auth

| Method | Endpoint | Description | Auth |
|---|---|---|---|
| POST | `/api/auth/login` | Login — returns JWT + user | Public |
| GET | `/api/auth/me` | Get current authenticated user | Required |

**Login request:**
```json
{ "email": "admin@helpdesk.com", "password": "password123" }
```

**Login response:**
```json
{
  "token": "eyJhbGciOiJIUzI1NiJ9...",
  "user": { "id": "...", "name": "Admin User", "email": "admin@helpdesk.com", "role": "admin" }
}
```

---

### Tickets

| Method | Endpoint | Description | Role |
|---|---|---|---|
| GET | `/api/tickets` | List tickets (paginated + filtered) | Any |
| POST | `/api/tickets` | Create a ticket | Any |
| GET | `/api/tickets/:id` | Get a single ticket | Any |
| PUT | `/api/tickets/:id` | Update title / description / priority | Any |
| PATCH | `/api/tickets/:id/status` | Update ticket status | Any |
| PATCH | `/api/tickets/:id/assign` | Assign ticket to agent | Admin only |

**Query parameters for `GET /api/tickets`:**

| Param | Type | Description |
|---|---|---|
| `status` | string | Filter: `open`, `in_progress`, `resolved`, `closed` |
| `priority` | string | Filter: `low`, `medium`, `high` |
| `assignedTo` | UUID | Filter by agent ID |
| `search` | string | Full-text search on title and description (ILIKE) |
| `page` | integer | Page number (default: 1) |
| `limit` | integer | Items per page (default: 8, max: 50) |

**Paginated response:**
```json
{
  "data": [ ...tickets ],
  "total": 21,
  "page": 1,
  "totalPages": 3,
  "limit": 8
}
```

---

### Comments

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/tickets/:id/comments` | List comments (ordered by `created_at ASC`) |
| POST | `/api/tickets/:id/comments` | Add a comment |

---

### Dashboard

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/dashboard` | Ticket stats + top 5 agents by resolved count |

**Response:**
```json
{
  "totalTickets": 21,
  "openTickets": 8,
  "inProgressTickets": 5,
  "topAgents": [
    { "agentId": "...", "name": "Agent One", "resolvedCount": 4 }
  ]
}
```

---

### Users

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/users?role=agent` | List users, optionally filtered by role |

---

## Swagger Documentation

Interactive API documentation is available at:

**http://localhost:5000/api-docs**

### How to use it

1. Open the Swagger UI in your browser
2. Click **Authorize** (top right)
3. Call `POST /api/auth/login` with the demo credentials below
4. Copy the `token` value from the response
5. Paste it in the Authorize dialog: `Bearer <your_token>`
6. All authenticated endpoints are now unlocked — click **Try it out** on any endpoint

The Swagger UI documents:
- All request bodies with field types and examples
- All response schemas
- Business rule descriptions inline on relevant endpoints
- Required vs optional fields
- HTTP status codes with example error bodies

---

## Business Rules

These rules are enforced on the **backend** and return HTTP 400 if violated:

### Rule 1 — Ticket closure requires resolution

```
A ticket can only transition to `closed` if its current status is `resolved`.
```

Any attempt to set status to `closed` from `open` or `in_progress` returns:
```json
{ "error": "Ticket can only be closed if its current status is resolved" }
```

### Rule 2 — No comments on closed tickets

```
Comments cannot be added to a ticket with status `closed`.
```

Returns:
```json
{ "error": "Cannot add comments to a closed ticket" }
```

### Rule 3 — Assignment is admin-only

```
Only users with role `admin` can call PATCH /api/tickets/:id/assign.
```

Returns HTTP 403 for agent users:
```json
{ "error": "Insufficient permissions" }
```

---

## Test Credentials

| Role | Email | Password |
|---|---|---|
| Admin | admin@helpdesk.com | password123 |
| Agent 1 | agent1@helpdesk.com | password123 |
| Agent 2 | agent2@helpdesk.com | password123 |

> **Admin** can assign tickets to agents and see all management controls.
> **Agent** can view, update, and comment on tickets.

---

## Project Structure

```
helpdeskpro/
├── docker-compose.yml          # Orchestrates all 4 services
├── .env.example                # Root env template
├── README.md
│
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   ├── db.js           # pg Pool connection
│   │   │   └── swagger.js      # OpenAPI spec definition
│   │   ├── middleware/
│   │   │   ├── auth.js         # authenticate + requireRole
│   │   │   └── errorHandler.js # Central error handler
│   │   ├── routes/
│   │   │   ├── auth.js         # POST /login, GET /me
│   │   │   ├── tickets.js      # Full CRUD + status + assign + comments
│   │   │   ├── dashboard.js    # GET /dashboard
│   │   │   └── users.js        # GET /users
│   │   ├── controllers/
│   │   │   ├── authController.js
│   │   │   ├── ticketsController.js
│   │   │   ├── commentsController.js
│   │   │   └── dashboardController.js
│   │   ├── validators/
│   │   │   ├── authValidator.js
│   │   │   └── ticketValidator.js
│   │   └── index.js            # Express entry point + Swagger UI
│   ├── migrations/
│   │   └── init.sql            # Full DB schema (auto-applied by Docker)
│   ├── seed.js                 # Seeds 3 users + 21 tickets + 20 comments
│   ├── Dockerfile
│   ├── .env.example
│   └── package.json
│
└── frontend/
    ├── src/
    │   ├── api/
    │   │   ├── axiosInstance.js # Base URL + JWT interceptor
    │   │   ├── auth.js
    │   │   ├── tickets.js
    │   │   ├── dashboard.js
    │   │   └── users.js
    │   ├── context/
    │   │   └── AuthContext.jsx  # JWT + user state (localStorage)
    │   ├── pages/
    │   │   ├── Login.jsx
    │   │   ├── Dashboard.jsx
    │   │   ├── TicketList.jsx   # Filters + pagination
    │   │   ├── TicketDetail.jsx # Comments + status/assign controls
    │   │   └── CreateTicket.jsx
    │   ├── components/
    │   │   ├── Navbar.jsx       # Active link highlight + avatar
    │   │   ├── StatusBadge.jsx  # Color-coded status pill
    │   │   ├── PriorityBadge.jsx
    │   │   └── ProtectedRoute.jsx
    │   └── App.jsx              # React Router v6 routes
    ├── index.html
    ├── vite.config.js
    ├── tailwind.config.js
    ├── Dockerfile
    └── package.json
```

---

## Useful Commands

```bash
# Start everything
docker compose up --build

# Stop containers (keep database)
docker compose down

# Full reset — wipe DB and re-seed on next start
docker compose down -v
docker compose up --build

# View logs
docker compose logs backend
docker compose logs frontend
docker compose logs db

# Restart a single service
docker compose restart backend

# Connect to the database directly
docker exec -it helpdesk_db psql -U postgres -d helpdeskpro

# Useful SQL queries
\dt                                          # list all tables
\d tickets                                   # describe table structure
SELECT id, title, status, priority FROM tickets ORDER BY created_at DESC;
SELECT status, COUNT(*) FROM tickets GROUP BY status;
```

---

## Troubleshooting

### "open //./pipe/dockerDesktopLinuxEngine" error
Docker Desktop is not running. Open it from the Start menu and wait for **"Engine running"** before retrying.

### "You have reached your unauthenticated pull rate limit"
Run `docker login` or sign in via Docker Desktop UI, then retry.

### "tickets.map is not a function" in browser
Hard-refresh the browser with **Ctrl + Shift + R** after restarting the frontend container.

### No data showing / seed didn't run
```bash
docker compose down -v   # wipe the DB volume
docker compose up --build
```

### Port already in use
```bash
# Windows
netstat -ano | findstr :5000
netstat -ano | findstr :5173
```
Stop the conflicting process or change port mappings in `docker-compose.yml`.

### Frontend changes not hot-reloading
The `vite.config.js` uses `usePolling: true` to handle Windows + Docker volume limitations. If changes still don't appear:
```bash
docker compose restart frontend
```
