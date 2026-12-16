# PHP (Assignment 2) → MongoDB/MERN (Assignment 3) Mapping

This document maps every major component from the PHP 8.5 / PDO / SQLite implementation (Assignment 2) to the Node.js / Express / Mongoose / React implementation (Assignment 3).

---

## 1. Database Schema Mapping

### 1.1 Tables → Collections

| PHP/SQLite Table | MongoDB Collection | Notes |
|-----------------|-------------------|-------|
| `users` | `users` | Added `passwordHash` field (bcrypt), removed `password` plaintext. Role enum enforced. |
| `reports` | `reports` | **Major change**: Embedded `history` array for audit trail. Added `source` field. Virtual `stale` field. |
| `confirmations` | `confirmations` | Compound unique index on `(report, user)` replaces PRIMARY KEY. |
| `notices` | `notices` | Same structure, `author` references `users._id`. |

### 1.2 Column → Field Mapping

#### Users Table
| SQLite Column | MongoDB Field | Type Change |
|--------------|--------------|-------------|
| `id` (INTEGER PK) | `_id` (ObjectId) | Auto-generated |
| `email` (TEXT UNIQUE) | `email` (String, unique, lowercase, indexed) | Added lowercase transform |
| `password` (TEXT) | `passwordHash` (String, **excluded from JSON**) | bcrypt cost 12 |
| `display_name` (TEXT) | `displayName` (String, 2-50) | camelCase |
| `role` (TEXT CHECK) | `role` (Enum: 'user' \| 'admin', default 'user') | Enum validation |
| `created_at` (TEXT) | `createdAt` (Date) | Native Date |
| — | `updatedAt` (Date) | New: auto via timestamps |

#### Reports Table
| SQLite Column | MongoDB Field | Type Change |
|--------------|--------------|-------------|
| `id` (INTEGER PK) | `_id` (ObjectId) | Auto-generated |
| `area` (TEXT CHECK) | `area` (String, enum: AREAS) | Enum from constants |
| `issue_type` (TEXT CHECK) | `issueType` (String, enum: ISSUE_TYPES) | camelCase + enum |
| `description` (TEXT) | `description` (String, 20-2000) | Same |
| `contact` (TEXT) | `contact` (String, 5-100, hidden from non-owner/admin) | Same + access control |
| `time_noticed` (TEXT) | `timeNoticed` (Date) | Native Date |
| `status` (TEXT CHECK) | `status` (String, enum: STATUSES) | Enum from constants |
| `verified` (INTEGER 0/1) | `verified` (Boolean, virtual from `reportCount`) | Derived field |
| `owner_id` (INTEGER FK) | `owner` (ObjectId, ref: 'User', indexed) | Reference |
| — | `source` (Enum: 'user'\|'admin'\|'import', default 'user') | **New** |
| — | `reportCount` (Number, default 1) | **New**: tracks confirmations + original |
| — | `history` (Array of embedded docs) | **New**: audit trail |
| `created_at` (TEXT) | `createdAt` (Date) | Native Date |
| `updated_at` (TEXT) | `updatedAt` (Date) | Native Date |

**History Embedded Document:**
```javascript
{
  status: String,           // Enum: STATUSES
  verified: Boolean,        // Snapshot at change time
  changedBy: ObjectId,      // Ref: User
  changedAt: Date,          // Native Date
  reason: String            // Max 500 chars
}
```

#### Confirmations Table
| SQLite Column | MongoDB Field | Type Change |
|--------------|--------------|-------------|
| `report_id` (INTEGER FK) | `report` (ObjectId, ref: 'Report', indexed) | Reference |
| `user_id` (INTEGER FK) | `user` (ObjectId, ref: 'User', indexed) | Reference |
| `created_at` (TEXT) | `createdAt` (Date) | Native Date |
| **PK (report_id, user_id)** | **Unique compound index (report, user)** | Enforces one per user per report |

#### Notices Table
| SQLite Column | MongoDB Field | Type Change |
|--------------|--------------|-------------|
| `id` (INTEGER PK) | `_id` (ObjectId) | Auto-generated |
| `title` (TEXT) | `title` (String, 3-80) | Same |
| `message` (TEXT) | `message` (String, 5-500) | Same |
| `author_id` (INTEGER FK) | `author` (ObjectId, ref: 'User') | Reference |
| `created_at` (TEXT) | `createdAt` (Date) | Native Date |

---

## 2. Constants Mapping (Single Source of Truth)

**PHP File:** `validate.php` → **JS Files:** `server/src/constants/index.js` + `client/src/constants.js`

| PHP Constant | JS Export | Notes |
|-------------|-----------|-------|
| `AREAS` | `AREAS` | Identical array |
| `ISSUE_TYPES` | `ISSUE_TYPES` | Identical array |
| `STATUSES` | `STATUSES` | Identical array |
| `SOURCE_TYPES` | `SOURCE_TYPES` | **New** in Assignment 3 |
| `ALLOWED_TRANSITIONS` | `ALLOWED_TRANSITIONS` | Identical object |
| `STALE_HOURS` (24) | `STALE_HOURS` | Identical |
| `VERIFY_THRESHOLD` (3→2) | `VERIFY_THRESHOLD` | Lowered to 2 for easier testing |
| `DUPLICATE_WINDOW_SECONDS` (7200→3600) | `DUPLICATE_WINDOW_SECONDS` | 2h → 1h for testing |
| — | `JWT_EXPIRY` | **New**: '2h' |
| — | `BCRYPT_COST` | **New**: 12 |

---

## 3. Validation Mapping

### PHP (`validate.php`) → Zod Schemas (`server/src/middleware/validate.js`)

| PHP Function | Zod Schema | Location |
|-------------|------------|----------|
| `validateRegister()` | `registerSchema` | `validate.js` |
| `validateLogin()` | `loginSchema` | `validate.js` |
| `validateReport()` | `createReportSchema` / `updateReportSchema` | `validate.js` |
| `validateConfirm()` | `confirmSchema` | `validate.js` |
| `validateNotice()` | `createNoticeSchema` / `updateNoticeSchema` | `validate.js` |
| `validateId()` | `idParamSchema` | `validate.js` |
| `validateQuery()` | `listReportsQuerySchema` | `validate.js` |

**Key Differences:**
- PHP: Custom validation functions returning error arrays
- Zod: Declarative schemas with `.safeParse()`, automatic error formatting
- Both enforce: length, enum, format (email), required fields
- Zod adds: `.transform()` for trimming/lowercasing

---

## 4. Authentication Mapping

| Aspect | Assignment 2 (PHP) | Assignment 3 (MERN) |
|--------|-------------------|---------------------|
| **Mechanism** | Session + `session_start()` | JWT (HS256) |
| **Token Storage** | Cookie (HttpOnly) | React state + `sessionStorage` |
| **CSRF** | Double-submit cookie + header | **Not needed** (stateless JWT) |
| **Login Endpoint** | `POST /api/auth/login.php` | `POST /api/auth/login` |
| **Register Endpoint** | `POST /api/auth/register.php` | `POST /api/auth/register` |
| **Current User** | `GET /api/auth/me.php` | `GET /api/auth/me` |
| **Logout** | `POST /api/auth/logout.php` (destroy session) | Client-side: clear state + sessionStorage |
| **Password Hash** | `password_hash()` (bcrypt default) | `bcryptjs.hash()` cost 12 |
| **Password Verify** | `password_verify()` | `bcryptjs.compare()` |
| **Token Expiry** | Session timeout (config) | 2 hours (JWT `exp` claim) |
| **Issuer/Audience** | N/A | Validated in JWT (`iss: water-outage-api`, `aud: water-outage-client`) |

**JWT Payload:**
```javascript
{
  sub: user._id.toString(),
  email: user.email,
  role: user.role,
  iat: timestamp,
  exp: timestamp + 2h,
  iss: 'water-outage-api',
  aud: 'water-outage-client'
}
```

---

## 5. API Endpoint Mapping

| PHP File/Route | Express Route | Method | Auth | Notes |
|---------------|--------------|--------|------|-------|
| `api/auth/register.php` | `/api/auth/register` | POST | Public | Returns JWT + user |
| `api/auth/login.php` | `/api/auth/login` | POST | Public | Returns JWT + user |
| `api/auth/me.php` | `/api/auth/me` | GET | Required | Returns user (no passwordHash) |
| `api/auth/logout.php` | — | — | — | Client-only in MERN |
| `api/reports.php` (GET) | `/api/reports` | GET | Optional | Query params: page, limit, sort, filters |
| `api/reports.php` (GET + id) | `/api/reports/:id` | GET | Optional | Returns full report + history |
| `api/reports.php` (POST) | `/api/reports` | POST | Required | Duplicate detection, returns `{ report, duplicate }` |
| `api/reports.php` (PATCH) | `/api/reports/:id` | PATCH | Admin | Status update + history entry |
| `api/reports.php` (DELETE) | `/api/reports/:id` | DELETE | Owner/Admin | Soft delete not implemented |
| `api/reports.php` (POST confirm) | `/api/reports/:id/confirm` | POST | Required | Toggle confirm, auto-verify logic |
| `api/reports.php` (DELETE confirm) | `/api/reports/:id/confirm` | DELETE | Required | Remove confirmation |
| `api/notices.php` (GET) | `/api/notices` | GET | Public | List with pagination |
| `api/notices.php` (GET + id) | `/api/notices/:id` | GET | Public | Single notice |
| `api/notices.php` (POST) | `/api/notices` | POST | Admin | Create notice |
| `api/notices.php` (PATCH) | `/api/notices/:id` | PATCH | Admin | Update notice |
| `api/notices.php` (DELETE) | `/api/notices/:id` | DELETE | Admin | Delete notice |
| — | `/api/reports/summary` | GET | Optional | **New**: Board-wide counts |

**Request/Response Format:**
- PHP: `{ success: true, data: ..., error: ... }` or raw arrays
- MERN: Consistent `{ data: ..., meta: ... }` on success; `{ error: { message, code, details } }` on error

---

## 6. Business Logic Mapping

### 6.1 Duplicate Detection
**PHP (`reports.php`):**
```php
// 2-hour window, same area+issue_type, not resolved
// Merge: increment report_count, return existing
```

**MERN (`server/src/utils/helpers.js` → `routes/reports.js`):**
```javascript
// 1-hour window (DUPLICATE_WINDOW_SECONDS = 3600)
// Same area + issueType + status !== 'resolved'
// Returns existing report with duplicate: true, reportCount incremented
```

### 6.2 Auto-Verification
**PHP:** When `report_count >= 3` → `verified = 1`, `status = 'verified'`
**MERN:** When `reportCount >= VERIFY_THRESHOLD (2)` → `verified = true`, status transition to 'verified' (if allowed)

### 6.3 Stale Detection
**PHP:** `updated_at < NOW() - 24 hours` AND `status !== 'resolved'`
**MERN:** Virtual field `stale` on Report schema:
```javascript
reportSchema.virtual('stale').get(function() {
  if (this.status === 'resolved') return false;
  const diffHours = (Date.now() - this.updatedAt.getTime()) / (1000 * 60 * 60);
  return diffHours > STALE_HOURS; // 24
});
```

### 6.4 Status Transitions
**PHP (`validate.php`):** `ALLOWED_TRANSITIONS` array enforced in `validateReport()`
**MERN (`constants/index.js` + `helpers.js`):** Same `ALLOWED_TRANSITIONS` object, enforced in:
- `helpers.canTransition(from, to)`
- `routes/reports.js` PATCH handler
- Client-side `ReportDetail` component dropdown filtering

### 6.5 Confirmation Logic
**PHP:** INSERT IGNORE into confirmations; on duplicate key → DELETE (toggle)
**MERN:** `Confirmation.findOneAndDelete` or `create` with unique index; `reportCount` incremented/decremented atomically

### 6.6 Audit Trail / History (NEW in Assignment 3)
**PHP:** Not implemented
**MERN:** Every status change pushes to `report.history`:
```javascript
report.history.push({
  status: newStatus,
  verified: report.verified,
  changedBy: userId,
  changedAt: new Date(),
  reason: reason || ''
});
await report.save();
```
Returned in `GET /api/reports/:id` and displayed in `ReportDetail` page.

---

## 7. Middleware Mapping

| PHP Pattern | Express Middleware | File |
|------------|-------------------|------|
| `requireAuth()` (session check) | `requireAuth` (JWT verify) | `middleware/auth.js` |
| `requireAdmin()` (role check) | `requireAdmin` | `middleware/auth.js` |
| `requireOwnership()` (owner_id === user_id) | `requireOwnership('owner')` | `middleware/auth.js` |
| `validateX()` functions | `validate(schema)` (Zod) | `middleware/validate.js` |
| Manual rate limiting (login attempts) | `express-rate-limit` configs | `middleware/rateLimit.js` |
| `header('X-Content-Type-Options: nosniff')` etc. | `helmet()` | `app.js` |
| `mysqli_real_escape_string` / PDO params | `express-mongo-sanitize` | `app.js` |
| CORS headers | `cors({ origin: CORS_ORIGIN, credentials: true })` | `app.js` |

---

## 8. Frontend Mapping

### 8.1 Pages/Components

| PHP/JS File | React Component | Notes |
|------------|----------------|-------|
| `index.html` + `app.js` | `src/main.jsx` + `src/App.jsx` | Vite entry, Router setup |
| `login.html` | `src/pages/Login.jsx` | Form + validation |
| `register.html` | `src/pages/Register.jsx` | Form + validation |
| `board.html` + `board.js` | `src/pages/Board.jsx` | List, filters, pagination |
| `report-form.html` + `report-form.js` | `src/pages/ReportForm.jsx` | Create + edit |
| `report-detail.html` + `report-detail.js` | `src/pages/ReportDetail.jsx` | Full view + history + actions |
| `admin-notices.html` + `admin-notices.js` | `src/pages/AdminNotices.jsx` | Admin CRUD |
| `header.html` + `header.js` | `src/components/Header.jsx` | Nav, summary, user menu |
| — | `src/components/ProtectedRoute.jsx` | Redirect if not authenticated |
| — | `src/components/AdminRoute.jsx` | Redirect if not admin |

### 8.2 State Management

| PHP/JS Pattern | React Pattern |
|---------------|--------------|
| Global `window.auth` object | `AuthContext` (React Context) |
| `sessionStorage` for token | `sessionStorage` + React state (hydrated on mount) |
| `fetch()` with credentials | `apiFetch()` helper adds `Authorization: Bearer` |
| Manual DOM updates | React state → re-render |
| Event delegation | `onClick`, `onChange`, `onSubmit` handlers |

### 8.3 API Client

**PHP/JS (`api.js`):**
```javascript
async function apiFetch(url, options = {}) {
  const res = await fetch(API_BASE + url, {
    ...options,
    credentials: 'include', // cookies
    headers: { 'Content-Type': 'application/json', ...options.headers }
  });
  return res.json();
}
```

**MERN (`BoardContext.jsx`):**
```javascript
async function apiFetch(path, options = {}) {
  const token = authState.token; // from AuthContext
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers
    }
  });
  // Handles 401 → logout, error parsing
  return res.json();
}
```

---

## 9. Security Mapping

| Concern | Assignment 2 (PHP) | Assignment 3 (MERN) |
|---------|-------------------|---------------------|
| **SQL Injection** | PDO prepared statements | Mongoose parameterized queries |
| **Mongo Injection** | N/A | `express-mongo-sanitize` (removes `$`, `.` from req.body/query/params) |
| **XSS (Server)** | `htmlspecialchars()` on output | React auto-escapes JSX; Helmet CSP |
| **XSS (Client)** | `textContent` / `innerText` | React auto-escapes; DOMPurify if needed |
| **CSRF** | Double-submit cookie | Not applicable (JWT in header) |
| **Auth Token Theft** | HttpOnly cookie | `sessionStorage` (XSS accessible but no cookie theft) |
| **Password Storage** | `password_hash()` (bcrypt) | `bcryptjs` cost 12 |
| **Rate Limiting** | Login: 5/30s in DB | `express-rate-limit` per endpoint type |
| **Headers** | Manual `header()` calls | `helmet()` (HSTS, CSP, X-Frame, etc.) |
| **CORS** | Manual headers | `cors()` middleware |
| **Input Validation** | Custom PHP functions | Zod schemas (server + client) |

---

## 10. Testing Mapping

| Assignment 2 | Assignment 3 |
|-------------|--------------|
| 12 cURL integration tests (`test_api.sh`) | Jest + Supertest (server), Vitest + RTL (client) |
| Manual browser testing | Automated unit + integration tests |
| SQLite file for test DB | `mongodb-memory-server` (ephemeral) |
| — | Test coverage reporting (`npm run test:coverage`) |

**Server Test Structure:**
```
server/src/__tests__/
  ├── auth.test.js       # Register, login, me
  ├── reports.test.js    # CRUD, confirm, duplicate, transitions
  ├── notices.test.js    # CRUD, admin-only
  └── helpers.test.js    # Duplicate, stale, transitions
```

**Client Test Structure:**
```
client/src/test/
  ├── components/        # Header, ProtectedRoute, etc.
  ├── pages/             # Board, Login, ReportForm, etc.
  ├── context/           # AuthContext, BoardContext
  └── setup.js           # Vitest config, mocks
```

---

## 11. Configuration Mapping

| PHP File | MERN File | Content |
|----------|-----------|---------|
| `config.php` (DB path, constants) | `server/src/config/env.js` | Zod-validated env vars |
| `db.php` (PDO connection) | `server/src/config/db.js` | Mongoose connection + events |
| `validate.php` (constants + validation) | `server/src/constants/index.js` | Single source of truth |
| `.htaccess` / Apache config | `server/src/app.js` | Express middleware stack |
| — | `server/.env.example` | Template for environment |
| — | `client/vite.config.js` | Dev proxy, build config |
| — | `client/.env.example` | Vite env template |

---

## 12. Deployment Mapping

| Aspect | Assignment 2 | Assignment 3 |
|--------|-------------|--------------|
| **Server** | PHP-FPM + Nginx/Apache | Node.js (PM2) or Docker |
| **Database** | SQLite file | MongoDB (local/Atlas) |
| **Client** | Static files served by PHP | Vite build → `dist/` → Nginx/Express static |
| **Process Manager** | PHP-FPM | PM2 or Docker |
| **Environment** | `.env` not used (config.php) | `.env` files (gitignored) |
| **Docker** | Not provided | `docker-compose.yml` (root) |

---

## 13. Summary of New Features in Assignment 3

| Feature | Description |
|---------|-------------|
| **JWT Authentication** | Stateless, 2h expiry, `sessionStorage` + Bearer header |
| **Audit Trail / History** | Embedded array in Report, tracks every status change with user, timestamp, reason |
| **Zod Validation** | Declarative, shared constants, TypeScript-like inference |
| **Rate Limiting** | Per-endpoint-type (auth, reports, confirm, admin, general) |
| **Security Headers** | Helmet (CSP, HSTS, X-Frame, etc.) |
| **Mongo Sanitization** | `express-mongo-sanitize` prevents operator injection |
| **Modern React** | Hooks, Context, React Router v6, Vite HMR |
| **Automated Testing** | Jest/Supertest (server), Vitest/RTL (client) |
| **Virtual Fields** | `stale` computed on Report schema |
| **Compound Indexes** | Unique (report, user) for confirmations |
| **Single Constants File** | Shared between server and client |

---

## 14. Files Preserved from Assignment 2

The following Assignment 2 files are preserved (referenced in root `.gitignore`):

```
webdevASS1/
├── api/
│   ├── auth/
│   │   ├── login.php
│   │   ├── register.php
│   │   ├── me.php
│   │   └── logout.php
│   ├── reports.php
│   └── notices.php
├── config.php
├── db.php
├── validate.php
├── schema.sql
├── test_api.sh
├── index.html
├── login.html
├── register.html
├── board.html
├── report-form.html
├── report-detail.html
├── admin-notices.html
├── css/
│   └── style.css
├── js/
│   ├── app.js
│   ├── api.js
│   ├── auth.js
│   ├── board.js
│   ├── report-form.js
│   ├── report-detail.js
│   └── admin-notices.js
└── database.sqlite (gitignored)
```

---

*Generated for Web Engineering Assignment 3 — Water Outage Reporting Board (MERN Stack)*