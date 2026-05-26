# Backend — NestJS API

TypeScript · NestJS 11 · MongoDB (Mongoose) · JWT (httpOnly cookie)

Runs on **port 3000**. All routes are prefixed `/api/v1`.

## Stack

| Concern | Library |
|---|---|
| Framework | NestJS |
| Database | MongoDB via Mongoose |
| Auth | passport-jwt, cookie-parser |
| Validation | class-validator + class-transformer |
| Password hashing | bcrypt |
| Tests | Jest |

## Local dev

Requires MongoDB at `mongodb://localhost:27017/app` (or set `MONGO_URI`).

```bash
npm install
npm run start:dev   # watch mode, restarts on change
```

## Environment variables

| Variable | Default | Description |
|---|---|---|
| `MONGO_URI` | `mongodb://localhost:27017/app` | MongoDB connection string |
| `JWT_SECRET` | `dev-secret` | JWT signing secret |
| `CORS_ORIGIN` | `http://localhost:5173` | Allowed CORS origin |
| `PORT` | `3000` | HTTP port |

## API routes

All routes prefixed `/api/v1`.

| Method | Path | Auth | Description |
|---|---|---|---|
| `POST` | `/auth/register` | Public | Create org + admin user, set cookie |
| `POST` | `/auth/login` | Public | Validate credentials, set cookie |
| `POST` | `/auth/logout` | JWT | Clear cookie |
| `GET` | `/auth/me` | JWT | Current user profile |
| `GET` | `/users` | JWT | List members of caller's org |
| `POST` | `/users` | JWT + admin | Add user to org |
| `GET` | `/users/:userId/preferences` | JWT + owner | Get own preferences |
| `PUT` | `/users/:userId/preferences` | JWT + owner | Save own preferences |

## Auth

JWT stored in an `httpOnly, SameSite=lax` cookie (`token`). Payload: `{ sub, organizationId, role }`. Expiry: 24 h. `organizationId` and `role` are sourced exclusively from the token — never from the request body.

## Validation errors shape

```json
{ "errors": [{ "field": "email", "message": "Already in use" }] }
```

## Tests

```bash
npm test           # unit tests (Jest)
npm run test:e2e   # e2e tests
npm run test:cov   # coverage report
```

Tests live in `src/**/*.spec.ts`. Key specs:
- `auth/auth.controller.spec.ts` — register happy path
- `users/users.controller.spec.ts` — role guard (member → 403)
