# Assignment 3 — MERN Stack Implementation Plan

## Project: Water Outage Reporting Board (Project Idea #23)

This document outlines the step-by-step plan to build the MERN stack version (Assignment 3) of the Water Outage Reporting Board, preserving all business rules from Assignment 2 (PHP 8.5, PDO, SQLite, vanilla JS fetch).

---

## Stack Overview

| Layer | Technology |
|-------|------------|
| Runtime | Node.js 20+ |
| Backend | Express 4, Mongoose (MongoDB ODM) |
| Validation | zod |
| Auth | bcryptjs, jsonwebtoken (JWT, 2hr expiry) |
| Security | helmet, cors, express-rate-limit, express-mongo-sanitize |
| Config | dotenv |
| Testing | Jest + Supertest + mongodb-memory-server |
| Frontend | React 18 + Vite, react-router-dom |
| Frontend Testing | Vitest + React Testing Library |

---

## Architecture

```
Browser (React 18 + Vite)
    │  fetch(..., { headers: { 'Authorization': 'Bearer <jwt>' } })
    ▼
Express 4 JSON API (server/)
    │  JWT Auth Middleware + zod Validation
    ▼
Mongoose Models → MongoDB
```

- **Auth**: JWT in React state + sessionStorage, sent via `Authorization: Bearer <token>` header
- **No cookies / no CSRF** (stateless JWT)
- **Constants** in ONE file: `shared/constants.js` (AREAS, ISSUE_TYPES, STATUSES, ALLOWED_TRANSITIONS, thresholds)

---

## Data Models (Mongoose)

### 1. User
```javascript
{
  username: { type: String, unique: true, required: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['resident', 'admin'], required: true },
  displayName: { type: String, required: true },
}
```

### 2. Report (with embedded history array)
```javascript
{
  area: { type: String, required: true, enum: AREAS },
  issueType: { type: String, required: true, enum: ISSUE_TYPES },
  description: { type: String, required: true, minlength: 15, maxlength: 300 },
  contact: { type: String, match: /^\d{11}$/, default: '' },
  timeNoticed: { type: Date, required: true },
  status: { type: String, enum: STATUSES, default: 'reported' },
  verified: { type: Boolean, default: false },
  owner: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  source: { type: String, enum: ['resident', 'utility staff'], required: true },
  reportCount: { type: Number, default: 1 },
  history: [{
    status: { type: String, enum: STATUSES },
    verified: { type: Boolean },
    changedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    changedAt: { type: Date, default: Date.now },
    reason: { type: String },
  }],
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
}
```

### 3. Confirmation (unique compound index)
```javascript
{
  report: { type: Schema.Types.ObjectId, ref: 'Report', required: true },
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  createdAt: { type: Date, default: Date.now },
}
// Unique index: report + user
```

### 4. Notice
```javascript
{
  title: { type: String, required: true, minlength: 3, maxlength: 80 },
  message: { type: String, required: true, minlength: 5, maxlength: 500 },
  author: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  createdAt: { type: Date, default: Date.now },
}
```

---

## Business Rules to Carry Over (from Assignment 2)

### Constants (in `shared/constants.js`)
- **AREAS**: 8 municipal areas
- **ISSUE_TYPES**: no-water, low-pressure, dirty-water, pipe-burst
- **STATUSES**: reported, verified, in-progress, resolved, stale
- **ALLOWED_TRANSITIONS**: same as PHP validate.php
- **STALE_HOURS**: 24
- **VERIFY_THRESHOLD**: 3
- **DUPLICATE_WINDOW_SECONDS**: 7200 (2 hours)
- **JWT_EXPIRY**: 2 hours

### Validation Rules
- Area: must be from AREAS
- Issue type: must be from ISSUE_TYPES
- Description: 15-300 chars
- Contact: empty or exactly 11 digits
- Time noticed: required, not in future
- Status transitions: per ALLOWED_TRANSITIONS
- Notice title: 3-80 chars
- Notice message: 5-500 chars

### Duplicate Detection
- Unresolved report with same `area` + `issue_type` within 2 hours → 409 Conflict with duplicate info
- Client can choose: merge (increment reportCount, auto-verify at 3) or submit as new

### Auto-verification
- When reportCount >= 3 → verified = true, status = 'verified' (if was 'reported')

### Stale Logic
- Report not updated for 24 hours AND status !== 'resolved' → stale = true

### Authorization
- **Resident**: create reports, confirm others' reports ("I'm affected too"), edit/delete own reports while status === 'reported'
- **Admin**: all resident permissions + verify reports, transition statuses, re-confirm stale, delete any report, create/delete notices

### API Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | /api/auth/register | Public | Register new user |
| POST | /api/auth/login | Public | Login → returns JWT |
| GET | /api/auth/me | JWT | Get current user |
| GET | /api/reports | Public (optional JWT) | List with filters |
| POST | /api/reports | JWT | Create report |
| POST | /api/reports/:id/confirm | JWT | Confirm report |
| PUT | /api/reports/:id | JWT (owner/admin) | Update report |
| DELETE | /api/reports/:id | JWT (owner/admin) | Delete report |
| GET | /api/notices | Public | List notices |
| POST | /api/notices | JWT (admin) | Create notice |
| DELETE | /api/notices/:id | JWT (admin) | Delete notice |

---

## Server Folder Structure

```
server/
├── src/
│   ├── config/
│   │   ├── db.js           # Mongoose connection
│   │   └── env.js          # dotenv config validation
│   ├── constants/
│   │   └── index.js        # ALL constants (single source)
│   ├── middleware/
│   │   ├── auth.js         # JWT verification
│   │   ├── validate.js     # zod validation middleware
│   │   ├── rateLimit.js    # express-rate-limit
│   │   └── errorHandler.js # centralized error handling
│   ├── models/
│   │   ├── User.js
│   │   ├── Report.js
│   │   ├── Confirmation.js
│   │   └── Notice.js
│   ├── routes/
│   │   ├── auth.js
│   │   ├── reports.js
│   │   └── notices.js
│   ├── utils/
│   │   ├── jwt.js          # sign/verify tokens
│   │   ├── password.js     # bcrypt helpers
│   │   └── helpers.js      # duplicate detection, stale check, transitions
│   ├── app.js              # Express app setup
│   └── server.js           # Entry point
├── package.json
├── .env.example
└── jest.config.js
```

---

## Client Folder Structure

```
client/
├── src/
│   ├── components/
│   │   ├── common/         # Button, Input, Select, Toast, Modal, etc.
│   │   ├── auth/           # LoginForm, RegisterForm, AuthProvider
│   │   ├── reports/        # ReportCard, ReportList, ReportForm, Filters
│   │   ├── notices/        # NoticeList, NoticeForm
│   │   └── admin/          # AdminDashboard
│   ├── hooks/
│   │   ├── useAuth.js
│   │   ├── useReports.js
│   │   └── useNotices.js
│   ├── services/
│   │   └── api.js          # fetch wrapper with JWT
│   ├── constants/
│   │   └── index.js        # Shared constants (mirror server)
│   ├── context/
│   │   └── AuthContext.jsx
│   ├── pages/
│   │   ├── Home.jsx
│   │   ├── Login.jsx
│   │   └── Register.jsx
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css
├── index.html
├── package.json
├── vite.config.js
└── vitest.config.js
```

---

## Implementation Steps

### Phase 1: Server Foundation
1. Initialize `server/package.json` with dependencies
2. Create `.env.example` and `server/src/config/env.js`
3. Create `server/src/constants/index.js` (single source of truth)
4. Set up Mongoose models (User, Report, Confirmation, Notice)
5. Create Express app with middleware (helmet, cors, rate-limit, mongo-sanitize)
6. Implement JWT utilities (sign, verify, middleware)

### Phase 2: Auth API
1. POST /api/auth/register with validation
2. POST /api/auth/login with bcrypt + JWT
3. GET /api/auth/me with JWT middleware
4. Rate limiting on auth endpoints (5 attempts / 30 seconds)

### Phase 3: Reports API
1. GET /api/reports with filters (area, status, verified, q, sort)
2. POST /api/reports with duplicate detection (409) and merge logic
3. POST /api/reports/:id/confirm with auto-verification at threshold
4. PUT /api/reports/:id with ownership checks, status transitions, history logging
5. DELETE /api/reports/:id with ownership checks
6. Stale computation in GET responses

### Phase 4: Notices API
1. GET /api/notices
2. POST /api/notices (admin only)
3. DELETE /api/notices/:id (admin only)

### Phase 5: Client Foundation
1. Initialize `client/package.json` with Vite, React, Router, Vitest
2. Create shared constants (mirror server)
3. Set up API service with JWT handling (sessionStorage)
4. Create AuthContext with login/register/logout
5. Build responsive layout (mobile-first CSS Grid/Flexbox)

### Phase 6: Client Features
1. Login/Register pages with form validation
2. Reports list with filtering, search, sort, loading/error/empty states
3. Report card with badges, inline edit, confirm button
4. Report form with duplicate prompt (409 handling)
5. Admin dashboard (needs moderation, stale reports, area breakdown)
6. Notices board with admin create/delete

### Phase 7: Testing
1. Server: Jest + Supertest + mongodb-memory-server (integration tests)
2. Client: Vitest + React Testing Library (component tests)
3. Run all tests, verify coverage

### Phase 8: Documentation & Screenshots
1. Write `docs/PHP_TO_MONGODB_MAPPING.md`
2. Take screenshots of all views/states
3. Update root README.md with project stages table
4. Update root .gitignore and .dockerignore

---

## Security Checklist

- [ ] Helmet for security headers
- [ ] CORS configured for client origin
- [ ] express-rate-limit on auth endpoints
- [ ] express-mongo-sanitize on all inputs
- [ ] JWT with 2hr expiry, no refresh tokens (per spec)
- [ ] bcrypt with cost factor ≥ 10
- [ ] zod validation on all inputs
- [ ] No cookies, no CSRF (stateless JWT)
- [ ] Authorization checks on every mutating endpoint
- [ ] Owner/admin checks for report edit/delete
- [ ] Admin-only for notices and status transitions

---

## Deliverables

- `assignment3-mern/server/` — Express + Mongoose API
- `assignment3-mern/client/` — React 18 + Vite frontend
- `assignment3-mern/docs/PHP_TO_MONGODB_MAPPING.md`
- `assignment3-mern/screenshots/` — All required screenshots
- Root `.gitignore` and `.dockerignore` updated
- Root `README.md` with project stages table
- All tests passing

---

## Git Workflow

Current branch: `assignment-3`
- All work committed to this branch
- Tags: `assignment-1-final`, `assignment-2-final` already created
- Final tag `assignment-3-final` to be created at completion