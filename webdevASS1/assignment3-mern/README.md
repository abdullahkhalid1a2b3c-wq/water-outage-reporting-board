# 💧 Water Outage Reporting Board — Assignment 3 (Full-Stack MERN)

**Course:** CS-344 Web Engineering — Assignment 3  
**Assigned Project Idea:** #23, Water Outage Reporting Board  
**Git Branch:** `assignment-3` (`assignment-1-final` and `assignment-2-final` tags preserved)

## Live Deployment
- **Frontend (React + Vite on Vercel):** https://water-outage-board-mern.vercel.app
- **Backend API (Express on Vercel):** https://water-outage-board-api.vercel.app
- **Health Check:** https://water-outage-board-api.vercel.app/api/health
- **GitHub Repository:** https://github.com/abdullahkhalid1a2b3c-wq/water-outage-reporting-board

> **Deployed URLs (fill after cloud deploy):**  
> - **Frontend (Vercel):** `https://<your-vercel-app>.vercel.app` (pending cloud deploy)  
> - **Backend API (Render):** `https://<your-render-api>.onrender.com` (pending cloud deploy)

---

## 1. Three-Stage Git Map

| Stage | Branch / Tag | Location | Stack |
|---|---|---|---|
| **Assignment 1** | Tag `assignment-1-final` | Historical commit | Client-only HTML5, CSS3, Vanilla JS |
| **Assignment 2** | Branch `assignment-2`, Tag `assignment-2-final` | Root (`public/`, `src/`, `database/`) | PHP 8.5, PDO/SQLite, Fetch API |
| **Assignment 3** | Branch `assignment-3` | `assignment3-mern/` (`server/`, `client/`) | MongoDB, Express, React 18, Node.js |

---

## 2. Architecture & New Assignment 3 Feature

```
React 18 + Vite SPA (client/)
   │  fetch('/api/...', { headers: { Authorization: 'Bearer <JWT>' } })
   ▼
Express REST API (server/src/app.js)
   │  Helmet + CORS + Rate Limit + MongoSanitize + JWT Auth + Zod (422)
   ▼
Mongoose ODM (User, Report + embedded history[], Confirmation, Notice)
   ▼
MongoDB (Atlas in production / mongodb-memory-server for demo & Jest)
```

**New Feature Beyond Assignment 2:** Per-report **Status & Audit History Trail** (`Report.history` subdocument array + `HistoryTimeline` component on `/report/:id`), recording every creation, owner edit, duplicate merge, confirmation, admin verification, status transition, and stale re-confirmation with actor, verified state, timestamp, and reason.

---

## 3. Local Setup & Running

### Option A — Instant Demo Mode (Zero External MongoDB Required)
1. **Start Demo API (seeds 3 users, 8 reports, 4 confirmations, 3 notices in-memory):**
   ```powershell
   cd assignment3-mern/server
   npm install
   npm run demo
   ```
2. **Start React + Vite Client (in a second terminal):**
   ```powershell
   cd assignment3-mern/client
   npm install
   npm run dev
   ```
3. Open [http://localhost:5173](http://localhost:5173).

### Option B — Local or Atlas MongoDB
1. Copy `server/.env.example` to `server/.env` and set `MONGODB_URI` and `JWT_SECRET`.
2. Run `npm run seed` in `assignment3-mern/server`, then `npm run dev`.

---

## 4. Demo Accounts

| Email | Password | Role | Display Name |
|---|---|---|---|
| `admin@waterboard.local` | `Admin#2026` | `admin` | Municipal Admin |
| `resident1@waterboard.local` | `Resident#2026` | `resident` | Ayesha Khan |
| `resident2@waterboard.local` | `Resident#2027` | `resident` | Bilal Ahmed |

---

## 5. API & Security Summary

See [`docs/API.md`](docs/API.md) for the full endpoint reference and [`docs/PHP_TO_MONGODB_MAPPING.md`](docs/PHP_TO_MONGODB_MAPPING.md) for the Assignment 2 → Assignment 3 migration map.

| Security Layer | Implementation |
|---|---|
| **Authentication** | Stateless JWT (`Authorization: Bearer <token>`), `bcryptjs` password hashing (cost 12) |
| **Authorization** | `requireAuth`, `requireAdmin`, and `owner` checks; `contact` hidden from non-owners/non-admins |
| **Validation** | Zod schemas returning `422` field-level errors (`fields`) |
| **Hardening** | `helmet`, `cors` allow-list, `express-mongo-sanitize`, `express-rate-limit` |
| **XSS** | React JSX escaping; zero `dangerouslySetInnerHTML` |

---

## 6. Running Tests

### Server (Jest + Supertest + `mongodb-memory-server`)
```powershell
cd assignment3-mern/server
npm test
```
Latest verified run: **2 suites passed, 13 tests passed** — saved in [`server/tests/last_run.txt`](server/tests/last_run.txt).

### Client (Vitest + React Testing Library)
```powershell
cd assignment3-mern/client
npm test
npm run build
```
Latest verified run: **1 file passed, 6 tests passed**, Vite production build succeeded — saved in [`client/tests-last-run.txt`](client/tests-last-run.txt).

---

## 7. Screenshots

| View / State | Screenshot |
|---|---|
| Login | ![Login](screenshots/login.png) |
| Register | ![Register](screenshots/register.png) |
| Board (Resident) | ![Board Resident](screenshots/board-resident.png) |
| Board (Admin) | ![Board Admin](screenshots/board-admin.png) |
| Filters & Search | ![Filters & Search](screenshots/filters-search.png) |
| Loading State | ![Loading State](screenshots/loading-state.png) |
| Empty State | ![Empty State](screenshots/empty-state.png) |
| Error State + Retry | ![Error State](screenshots/error-state.png) |
| Validation Errors (422) | ![Validation Errors](screenshots/validation-errors.png) |
| Duplicate Dialog (409) | ![Duplicate Dialog](screenshots/duplicate-dialog.png) |
| Report Detail & History | ![Report Detail History](screenshots/report-detail-history.png) |
| Summary View | ![Summary View](screenshots/summary-view.png) |
| Admin Dashboard | ![Admin Dashboard](screenshots/admin-dashboard.png) |
| Official Notices | ![Notices](screenshots/notices.png) |
| Mobile (375px) | ![Mobile 375px](screenshots/mobile-375.png) |
| Tablet (768px) | ![Tablet 768px](screenshots/tablet-768.png) |
| Server Jest Output | ![Server Tests](screenshots/server-tests-output.png) |
| Client Vitest Output | ![Client Tests](screenshots/client-tests-output.png) |

---

## 8. Documentation & Deployment
- [`docs/API.md`](docs/API.md) — REST API reference
- [`docs/PHP_TO_MONGODB_MAPPING.md`](docs/PHP_TO_MONGODB_MAPPING.md) — PHP/SQLite to Express/MongoDB mapping
- [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) — MongoDB Atlas + Render + Vercel setup
- [`docs/LIVE_CHANGES.md`](docs/LIVE_CHANGES.md) — Examiner live-change cheat sheet

---

## 9. AI-Assistance Disclosure
Portions of this project's code, tests, and documentation were developed with the assistance of AI-based tools. All code was reviewed, tested, and verified by the author.
