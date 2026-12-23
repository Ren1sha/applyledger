# ApplyLedger — Job Application Pipeline Tracker

**ApplyLedger** is a full-stack **MERN** (MongoDB, Express.js, React.js, Node.js) application that helps job seekers and students organize their job search in one structured workspace—replacing scattered spreadsheets, browser tabs, and missed follow-ups.

---

## Problem Statement

Active job searches often involve dozens of applications across multiple job boards, referrals, and interview stages. Without a dedicated tracker, candidates lose track of:

- Which stage each application is in (`Wishlist`, `Applied`, `Interviewing`, `Offer`, `Rejected`, `Withdrawn`)
- Upcoming interview rounds, interviewers, formats, and outcomes
- Overdue recruiter follow-ups
- Real conversion metrics (interview rate, offer rate, and weekly application consistency)

**ApplyLedger** solves this with a clean dual-view pipeline (Kanban board + sortable table), nested interview round management, an automatic activity timeline, live MongoDB aggregation analytics, CSV export, and authenticated per-user workspaces.

---

## Features & Functionality

### Core User Workflows
1. **Authentication & Personal Workspaces**
   - Register, sign in, and sign out using `bcryptjs` password hashing and JWT sessions stored in `httpOnly` cookies (also accepts `Authorization: Bearer <token>` headers for REST clients).
   - One-click **Explore Demo Workspace** button pre-seeds a sample account (`demo@applyledger.dev` / `DemoPass123!`) with 10 realistic applications, interview rounds, and timeline events—idempotently so repeated clicks never duplicate records.
   - Strict user-scoped data isolation on every database query (`userId` ownership check).

2. **Application Pipeline Management (CRUD)**
   - Create, view, edit, and delete applications with company, role, location, work mode (`Remote` / `Hybrid` / `Onsite`), status, priority (`Low` / `Medium` / `High`), compensation range + currency, job URL, source, recruiter contact, applied date, follow-up date, tags, and notes.
   - **Kanban Board View**: drag-and-drop cards across pipeline stages with optimistic UI updates and rollback on API errors.
   - **Table View**: compact tabular overview with inline status dropdowns, overdue indicators, and server-side pagination.
   - **Search & Multi-Facet Filtering**: debounced regex-escaped search across company, role, location, source, and tags; filter by status, active pipeline, work mode, priority, or overdue follow-ups.

3. **Detail Drawer: Interview Rounds & Activity Timeline**
   - Slide-over drawer for each application displaying compensation, contacts, tags, and notes.
   - Embedded **Interview Rounds** subdocuments (`roundName`, `scheduledAt`, `format`, `interviewer`, `outcome`, `notes`) with full add/update/delete support. Adding an interview automatically advances `Wishlist`/`Applied` roles to `Interviewing`.
   - Automatic **Activity Timeline** logging creation, status transitions, interview changes, and custom user notes.

4. **Live Analytics Dashboard**
   - Powered by a single MongoDB `$facet` aggregation pipeline (`GET /api/applications/stats`):
     - Active pipeline count, submitted count, interview rate (%), offer rate (%), and overdue follow-up count
     - Pipeline breakdown bar chart (`recharts`)
     - 6-week rolling application activity area chart (`recharts`)
     - Editable weekly application goal with progress bar
     - Work mode distribution & upcoming/overdue follow-up queue

5. **Safe CSV Export**
   - Download filtered applications as CSV (`GET /api/applications/export`) with formula-injection neutralization (CWE-1236) for spreadsheet safety.

6. **Validation, Security & Error Handling**
   - `zod` validation on all request bodies, params, and query strings—including cross-field validation (`salaryMax >= salaryMin`), URL protocol checks (`http:`/`https:`), email format, and MongoDB ObjectId checks.
   - Centralized Express error handler producing consistent `{ error: { code, message, details } }` JSON responses.
   - `helmet`, explicit `cors` origin allow-list, `express-rate-limit` on authentication routes, and regex-escaped search queries to prevent ReDoS/injection.

---

## Technologies Used

| Layer | Technology | Purpose |
| --- | --- | --- |
| **Database** | MongoDB + Mongoose 8 | Document storage, compound indexes, subdocuments, `$facet` aggregation |
| **Backend** | Node.js (ESM) + Express 4 | RESTful API server, middleware pipeline, centralized error handling |
| **Validation** | Zod | Strict input parsing, coercion, and structured field errors |
| **Auth & Security** | JWT, bcryptjs, cookie-parser, helmet, cors, express-rate-limit | Secure sessions, password hashing, HTTP headers, rate limiting |
| **Frontend** | React 18 + Vite 6 + React Router 7 | SPA routing, state management, dev proxy, optimized production build |
| **Charts & Icons** | Recharts + Lucide React | Interactive analytics charts and clean iconography |
| **Testing** | Node Test Runner (`node:test`) + Supertest + `mongodb-memory-server` | Real MongoDB API integration tests |

---

## Application Architecture

```mermaid
flowchart LR
  subgraph Client["React + Vite Client (localhost:5173)"]
    UI["Pages & Components\n(Dashboard, Kanban, Table, Drawer)"]
    CTX["AuthContext & ToastProvider"]
    API["API Client (fetch + credentials)"]
  end

  subgraph Server["Node.js + Express API (localhost:5000)"]
    MW["Middleware\n(helmet, cors, auth, zod validate, rate-limit)"]
    RT["Routes\n(/api/auth, /api/applications)"]
    CTRL["Controllers\n(auth, applications, stats, csv)"]
    ERR["Centralized Error Handler"]
  end

  subgraph DB["MongoDB (Mongoose)"]
    U["users collection"]
    A["applications collection\n(embedded interviews & timeline)"]
  end

  UI --> CTX --> API
  API -- "HTTP JSON / Cookie" --> MW --> RT --> CTRL
  CTRL --> U
  CTRL --> A
  CTRL --> ERR
```

### Repository Structure

```text
applyledger/
├── package.json                  # Root orchestration scripts (dev, build, start, seed, test)
├── .gitignore
├── docs/
│   └── screenshots/              # UI screenshots captured from the running app
├── server/
│   ├── .env.example
│   ├── package.json
│   ├── src/
│   │   ├── app.js                # Express app configuration
│   │   ├── server.js             # Entry point & graceful shutdown
│   │   ├── config/               # Env config & MongoDB connection (Atlas/local/in-memory)
│   │   ├── models/               # Mongoose schemas (User, Application)
│   │   ├── validators/           # Zod schemas
│   │   ├── middleware/           # Auth, validation, error handler
│   │   ├── controllers/          # Business logic & MongoDB aggregations
│   │   ├── routes/               # Express routers
│   │   ├── utils/                # Regex escaping & CSV formula neutralization
│   │   └── scripts/seed.js       # Idempotent demo account seeder
│   └── tests/api.test.js         # Integration test suite (10 passing tests)
└── client/
    ├── .env.example
    ├── index.html
    ├── vite.config.js            # Proxies /api to http://localhost:5000
    └── src/
        ├── api/client.js         # Typed fetch wrapper with ApiError
        ├── context/AuthContext.jsx
        ├── components/           # Layout, Modal, Drawer, Kanban, Table, Charts, Toast, Dialog
        ├── pages/                # AuthPage, DashboardPage, ApplicationsPage
        ├── utils/format.js
        ├── index.css             # Responsive design system (CSS variables)
        └── App.jsx
```

---

## REST API Overview

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Service & database health check |
| `POST` | `/api/auth/register` | Public | Create user account and issue session cookie/token |
| `POST` | `/api/auth/login` | Public | Authenticate user |
| `POST` | `/api/auth/demo` | Public | Sign in to idempotently seeded demo account |
| `POST` | `/api/auth/logout` | Public | Clear auth cookie |
| `GET` | `/api/auth/me` | Required | Fetch current authenticated user |
| `PATCH` | `/api/auth/profile` | Required | Update name, target role, or weekly goal |
| `GET` | `/api/applications` | Required | List applications (search, filters, sort, pagination) |
| `POST` | `/api/applications` | Required | Create application |
| `GET` | `/api/applications/stats` | Required | MongoDB `$facet` analytics summary |
| `GET` | `/api/applications/export` | Required | Download filtered applications as CSV |
| `GET` | `/api/applications/:id` | Required | Fetch single application |
| `PATCH` | `/api/applications/:id` | Required | Update application details |
| `PATCH` | `/api/applications/:id/status` | Required | Move application status & append timeline event |
| `DELETE` | `/api/applications/:id` | Required | Delete application |
| `POST` | `/api/applications/:id/interviews` | Required | Add interview round (auto-moves to `Interviewing`) |
| `PATCH` | `/api/applications/:id/interviews/:interviewId` | Required | Update interview round or outcome |
| `DELETE` | `/api/applications/:id/interviews/:interviewId` | Required | Remove interview round |
| `POST` | `/api/applications/:id/notes` | Required | Append manual note to activity timeline |

---

## Setup & Installation

### Prerequisites
- **Node.js** `>= 18.0.0` (tested on `v22.14.0`)
- **npm** `>= 9`
- **MongoDB** (optional for local evaluation):
  - Either a **local MongoDB** installation / **MongoDB Atlas** cluster URI, **OR**
  - Leave `MONGODB_URI` blank with `USE_IN_MEMORY_DB=true` to use the embedded `mongodb-memory-server` automatically (great for instant demos and tests).

### 1. Clone and install dependencies

```bash
git clone <your-repo-url>
cd applyledger
npm install
npm run install:all
```

### 2. Configure environment variables

Copy the example env file for the backend:

```bash
cp server/.env.example server/.env
```

Edit `server/.env`:

```env
PORT=5000
NODE_ENV=development
# For persistent storage, supply your local MongoDB or MongoDB Atlas URI:
MONGODB_URI=mongodb://127.0.0.1:27017/applyledger
# Or leave MONGODB_URI blank and keep USE_IN_MEMORY_DB=true for zero-setup local evaluation:
USE_IN_MEMORY_DB=true
SEED_DEMO_ON_START=true
JWT_SECRET=replace-with-a-strong-random-secret-at-least-32-chars
JWT_EXPIRES_IN=7d
CLIENT_ORIGIN=http://localhost:5173
```

---

## Running the Application

### Development (API + React concurrently)
```bash
npm run dev
```
- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5000/api/health`

Click **Explore Demo Workspace** on the login page (or sign in with `demo@applyledger.dev` / `DemoPass123!`) to explore pre-seeded data immediately.

### Seed Demo Data (when using external MongoDB)
```bash
npm run seed
```

### Production Build
```bash
npm run build
```

---

## Testing & Quality Verification

Run the automated backend integration test suite (uses `node:test`, `supertest`, and an isolated `mongodb-memory-server` database):

```bash
npm test
```

Verified test cases (`10/10 passing`):
1. Health endpoint reports `status: "ok"` and `database: "connected"`
2. Unauthenticated requests return `401 UNAUTHORIZED`
3. Registration, duplicate email rejection (`409`), and wrong password rejection (`401`)
4. Multi-user registration for tenant isolation verification
5. Zod validation errors return structured `400 VALIDATION_ERROR` details (empty company, `salaryMin > salaryMax`, non-HTTP `javascript:` URL)
6. Application CRUD, regex-special search query escaping (`Acme (Labs)`), overdue filter, and invalid ObjectId (`400`)
7. Strict cross-user isolation (user B cannot read or delete user A's application → `404`)
8. Nested interview round CRUD (including automatic `Applied → Interviewing` status transition) and timeline notes
9. MongoDB `$facet` analytics accuracy and CSV formula-injection neutralization (`=Formula Role` → `'=Formula Role`)
10. Profile update, idempotent demo seeding (`10` records after repeated calls), and deletion

---

## Screenshots

### Sign-In & Demo Workspace
![ApplyLedger Sign-In](docs/screenshots/auth.png)

### Overview Analytics Dashboard
![ApplyLedger Dashboard](docs/screenshots/dashboard.png)

### Kanban Pipeline Board (5-Column View)
![ApplyLedger Kanban Board](docs/screenshots/board.png)

### Sortable Table View & Overdue Filters
![ApplyLedger Table View](docs/screenshots/table.png)

### Application Detail Drawer (Interview Rounds & Activity Timeline)
![ApplyLedger Detail Drawer](docs/screenshots/drawer.png)

---

## AI Development Experience — Code0 VS Code Extension

This assignment requires documenting 3–5 specific development activities performed with the [Code0 (CodeZero) VS Code extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0) (`frigga.code0`).

> **Note before submission:** Replace the template entries below with your **actual** Code0 sessions after opening this repository in VS Code, installing `frigga.code0`, and running each task. Do not submit unverified placeholders.

### How to run Code0 on this project
1. Install in VS Code: `code --install-extension frigga.code0`
2. Open the `applyledger/` folder and let CodeZero index the codebase (`server/` and `client/`).
3. Perform 3–5 real activities below, inspect the suggestions critically, verify with `npm test` / browser testing, and record the true outcomes.

### Suggested Activities to Document (Fill In With Real Notes)

| # | Development Activity | Files / Area | How Code0 Helped | What You Independently Verified | Final Outcome |
| --- | --- | --- | --- | --- | --- |
| 1 | *Codebase mapping & architecture review* | `server/src/` & `client/src/` | *(e.g. how Code0 traced `/api/applications/stats` from React to MongoDB `$facet`)* | *(e.g. checked aggregation stages against Mongoose schema)* | *(actual result)* |
| 2 | *API validation & error-handling review* | `server/src/validators/applicationValidators.js`, `middleware/errorHandler.js` | *(actual prompt & assistance received)* | *(e.g. ran `npm test` and tested `salaryMin > salaryMax` + malformed JSON)* | *(actual result)* |
| 3 | *Component refactoring or UX enhancement* | `client/src/components/KanbanBoard.jsx` or `ApplicationDrawer.jsx` | *(actual prompt & assistance received)* | *(e.g. tested drag-and-drop & rollback on network error in browser)* | *(actual result)* |
| 4 | *Debugging or edge-case fix* | *(specific file/bug found)* | *(actual prompt & assistance received)* | *(how you reproduced and verified the fix)* | *(actual result)* |
| 5 | *Adding a new test case or feature* | `server/tests/api.test.js` | *(actual prompt & assistance received)* | *(ran `npm test` and verified assertions)* | *(actual result)* |

---

## Known Limitations

- **Embedded DB ephemerality:** When running with `USE_IN_MEMORY_DB=true` (no `MONGODB_URI`), all data resets when the server restarts. Use local MongoDB or MongoDB Atlas for persistent data.
- **Single-currency analytics:** Individual applications store their own currency (`USD`, `EUR`, `GBP`, `INR`, `CAD`, `AUD`), so the dashboard reports pipeline counts and conversion rates rather than normalized cross-currency salary averages.
- **No email/push reminders:** Follow-up alerts are displayed inside the dashboard and pipeline views rather than dispatched via email or calendar invites.
- **No file attachments:** Resumes and cover letters are referenced via URLs/notes rather than binary file storage (e.g., S3/GridFS).
- **CSV export relies on cookie auth in direct `<a>` links:** When using Bearer-token-only API clients, pass the `Authorization` header directly to `/api/applications/export`.
- **Single-column Kanban overflow:** The 5-column Kanban board scrolls horizontally on smaller screens, and `Withdrawn` applications are intentionally hidden from the board (visible in Table view) to keep active columns uncluttered.

---

## Submission Checklist

- [ ] Run Code0 (`frigga.code0`) in VS Code and replace the placeholder table with your 3–5 real activities
- [ ] Verify screenshots in `docs/screenshots/` and embed them in this README
- [ ] Create a **public** GitHub repository and push this code
- [ ] Double-check `.env` is **not** committed (covered by `.gitignore`)
- [ ] Share the GitHub repository link (and optional deployed demo URL)
