# Assignment 3 — REST API Reference

Base URL: `/api` (proxied to `http://localhost:5000` in development).

## Authentication
Protected endpoints require `Authorization: Bearer <token>`.

| Method | Path | Auth | Description | Responses |
|---|---|---|---|---|
| `GET` | `/api/health` | Public | Health check | `200` |
| `POST` | `/api/auth/register` | Public | Register a `resident` account | `201`, `409` (email exists), `422` |
| `POST` | `/api/auth/login` | Public | Authenticate with `email` & `password`, returns JWT | `200`, `401`, `422` |
| `GET` | `/api/auth/me` | Bearer JWT | Return current authenticated user | `200`, `401` |

## Reports & Audit History

| Method | Path | Auth | Description | Responses |
|---|---|---|---|---|
| `GET` | `/api/reports` | Optional | List reports (`area`, `issue_type`, `status`, `verified`, `q`, `sort`, `page`, `limit`) | `200`, `422` |
| `GET` | `/api/reports/summary` | Public | Board-wide counts (`total`, `confirmed`, `unverified`, `resolved`, `stale`) | `200` |
| `GET` | `/api/reports/:id` | Optional | Single report with `history` audit trail (`contact` only for owner/admin) | `200`, `404`, `422` |
| `POST` | `/api/reports` | Bearer JWT | Create report; `409` duplicate prompt unless `onDuplicate: "merge" \| "new"` | `201`, `200` (merge), `401`, `409`, `422` |
| `PATCH` / `PUT` | `/api/reports/:id` | Owner (`reported`) or Admin | Edit fields (owner while `reported`) or verify/transition/reconfirm (admin) | `200`, `401`, `403`, `404`, `409`, `422` |
| `DELETE` | `/api/reports/:id` | Owner (`reported`) or Admin | Delete report and its confirmations | `204`, `401`, `403`, `404` |
| `POST` | `/api/reports/:id/confirm` | Bearer JWT | Confirm active report (1 per user; auto-verifies at 3) | `200`, `400`, `401`, `404`, `409` |
| `DELETE` | `/api/reports/:id/confirm` | Bearer JWT | Remove user's confirmation | `200`, `401`, `404` |

## Notices

| Method | Path | Auth | Description | Responses |
|---|---|---|---|---|
| `GET` | `/api/notices` | Public | List paginated official notices (`{ notices, pagination }`) | `200` |
| `GET` | `/api/notices/:id` | Public | Get single notice | `200`, `404` |
| `POST` | `/api/notices` | Admin JWT | Publish a new notice | `201`, `401`, `403`, `422` |
| `PATCH` | `/api/notices/:id` | Admin JWT | Update notice | `200`, `401`, `403`, `404`, `422` |
| `DELETE` | `/api/notices/:id` | Admin JWT | Delete notice | `204`, `401`, `403`, `404` |
