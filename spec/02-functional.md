# Functional Requirements

## Table of Contents

- [Data Model](#data-model)
- [API Surface](#api-surface)
- [Frontend API Layer](#frontend-api-layer)
- [Request / Response Shapes](#request--response-shapes)
- [Form Validation Rules](#form-validation-rules)
- [Validation Errors](#validation-errors)
- [Auth Flow](#auth-flow)
- [Default Preferences](#default-preferences)
- [Frontend State](#frontend-state)
- [UI States Required](#ui-states-required)
- [Frontend Routing](#frontend-routing)
- [Theme](#theme)
- [Tests (minimum bar)](#tests-minimum-bar)

---

## Data Model

### Organization
```ts
{
  _id: ObjectId,
  name: string,
  createdAt: Date
}
```

### User
```ts
{
  _id: ObjectId,
  firstName: string,
  lastName: string,
  email: string,          // globally unique
  passwordHash: string,
  role: 'admin' | 'member',
  organizationId: ObjectId,  // ref → Organization._id
  preferences: {
    theme: 'light' | 'dark',
    tablePreferences: {
      visibleColumns: Array<'firstName' | 'lastName' | 'email' | 'role'>,
      defaultSort: 'firstName' | 'lastName' | 'email'
    },
    savedAt: Date
  },
  createdAt: Date
}
```

Key invariants:
- `email` is indexed as unique globally
- `organizationId` is never trusted from request body — always taken from JWT
- `preferences` is embedded in User (no separate collection)
- `passwordHash` is never returned in any API response

---

## API Surface

All routes are prefixed `/api/v1`. NestJS global prefix: `api/v1`.

| Method | Path | Access | Description |
|---|---|---|---|
| `POST` | `/api/v1/auth/register` | Public | Register user + create org |
| `POST` | `/api/v1/auth/login` | Public | Login, set httpOnly cookie |
| `POST` | `/api/v1/auth/logout` | Protected | Clear cookie |
| `GET` | `/api/v1/auth/me` | Protected | Current user profile |
| `GET` | `/api/v1/users` | Protected | List org members |
| `POST` | `/api/v1/users` | Admin only | Add user to org |
| `GET` | `/api/v1/users/:userId/preferences` | Protected | Get user preferences |
| `PUT` | `/api/v1/users/:userId/preferences` | Protected | Save user preferences |

### Authorization rules
- `organizationId` and `role` come exclusively from JWT payload — never from request body, query params, or URL segments
- Protected routes require a valid JWT cookie (`token`)
- Admin-only routes return `403` if `role !== 'admin'`
- `GET/PUT /users/:userId/preferences` validates that `:userId === JWT sub` — users cannot read or write another user's preferences

---

## Frontend API Layer

### API client (`src/api/client.ts`)

The low-level `request()` helper stays unchanged. The exported `api` object exposes one typed method per endpoint — paths are inlined, no raw `api.get(path)` calls in component or store code.

```ts
export const api = {
  // auth
  register:           (body: RegisterBody)          => request<User>('/auth/register', { method: 'POST', ... }),
  login:              (body: LoginBody)              => request<User>('/auth/login',    { method: 'POST', ... }),
  logout:             ()                             => request<{ ok: true }>('/auth/logout', { method: 'POST' }),
  getMe:              ()                             => request<User>('/auth/me'),

  // users
  getUsers:           ()                             => request<UserListItem[]>('/users'),
  createUser:         (body: CreateUserBody)         => request<UserListItem>('/users', { method: 'POST', ... }),

  // preferences
  getUserPreferences: (userId: string)               => request<Preferences>(`/users/${userId}/preferences`),
  saveUserPreferences:(userId: string, body: PreferencesBody) => request<Preferences>(`/users/${userId}/preferences`, { method: 'PUT', ... }),
};
```

---

## Request / Response Shapes

### POST `/auth/register`
**Request:**
```json
{
  "firstName": "Jane",
  "lastName": "Doe",
  "email": "jane@example.com",
  "password": "minimum8chars",
  "organizationName": "Acme"
}
```
**Response `201`:**
```json
{
  "id": "...",
  "firstName": "Jane",
  "lastName": "Doe",
  "email": "jane@example.com",
  "role": "admin",
  "organizationId": "...",
  "organizationName": "Acme"
}
```
Sets `httpOnly` JWT cookie. Creates Organization, creates User with `role: admin`.

---

### POST `/auth/login`
**Request:**
```json
{ "email": "jane@example.com", "password": "minimum8chars" }
```
**Response `200`:** same shape as register response. Sets JWT cookie.

---

### POST `/auth/logout`
**Response `200`:** `{ "ok": true }`. Clears JWT cookie.

---

### GET `/auth/me`
**Response `200`:** same shape as register response. Used on app load to rehydrate session.

---

### GET `/users`
**Response `200`:**
```json
[
  {
    "id": "...",
    "firstName": "Jane",
    "lastName": "Doe",
    "email": "jane@example.com",
    "role": "admin",
    "organizationId": "..."
  }
]
```
Filtered by `organizationId` from JWT — only returns members of the current user's org.

---

### POST `/users`
**Request:**
```json
{
  "firstName": "John",
  "lastName": "Smith",
  "email": "john@example.com",
  "password": "minimum8chars"
}
```
**Response `201`:** single user object (same shape as list item). New user gets `role: member`, inherits `organizationId` from JWT. User can log in immediately.

---

### GET `/users/:userId/preferences`
**Response `200`:**
```json
{
  "theme": "light",
  "tablePreferences": {
    "visibleColumns": ["firstName", "lastName", "email", "role"],
    "defaultSort": "firstName"
  },
  "savedAt": "2026-05-25T10:00:00.000Z"
}
```

---

### PUT `/users/:userId/preferences`
**Request:** same shape as GET response (without `savedAt`).
**Response `200`:** full preferences object with `savedAt` set server-side from `new Date()`.

Server normalizes on save:
- drops unknown keys from `visibleColumns`
- rejects unknown `defaultSort` value (returns `422`)
- `savedAt` is always set by the server — client value ignored

---

## Form Validation Rules

Rules apply on both frontend (immediate feedback) and backend (authoritative). Server errors override client-side state.

### Register
| Field | Rules |
|---|---|
| `firstName` | Required, non-empty |
| `lastName` | Required, non-empty |
| `email` | Required, valid email format, globally unique (`409` if taken) |
| `organizationName` | Required, non-empty |
| `password` | Required, min 8 characters |

### Login
| Field | Rules |
|---|---|
| `email` | Required, valid email format |
| `password` | Required, non-empty |

Wrong credentials return `401` with a generic message — no field-level errors, no hint about which field is wrong.

### Add User (admin)
| Field | Rules |
|---|---|
| `firstName` | Required, non-empty |
| `lastName` | Required, non-empty |
| `email` | Required, valid email format, globally unique (`409` if taken) |
| `password` | Required, min 8 characters |

`role` defaults to `member` server-side — not in the form.

---

## Validation Errors

All validation errors use HTTP `400` (input invalid) or `422` (semantically invalid) with this shape:

```json
{
  "errors": [
    { "field": "email", "message": "Already in use" },
    { "field": "password", "message": "Must be at least 8 characters" }
  ]
}
```

NestJS `ValidationPipe` with `class-validator` produces this shape natively. Frontend maps each error to the right field via React Hook Form `setError()`.

---

## Auth Flow

### Register
1. Validate body (`firstName`, `lastName`, `email`, `organizationName`, `password` all required; password min 8 chars; email format valid)
2. Check email uniqueness — `409` if taken
3. Hash password with `bcrypt`
4. Create `Organization` document
5. Create `User` with `role: admin`, `organizationId` from new org
6. Sign JWT `{ sub: userId, organizationId, role: 'admin' }`, expiry 1h
7. Set `httpOnly`, `SameSite=lax` cookie
8. Return user profile `201`

### Login
1. Find user by email — `401` if not found
2. Compare password with `bcrypt` — `401` if mismatch
3. Sign JWT, set cookie
4. Return user profile `200`

### Session rehydration (on app load)
- Frontend calls `GET /auth/me` on mount
- If `200` → set user in Zustand, then fetch preferences
- If `401` → set user to `null`, redirect to `/login` on protected routes

---

## Default Preferences

New users (created via `POST /users`) get default preferences:
```ts
{
  theme: 'light',
  tablePreferences: {
    visibleColumns: ['firstName', 'lastName', 'email', 'role'],
    defaultSort: 'firstName'
  },
  savedAt: new Date()  // set at creation time
}
```

---

## Frontend State

### Auth store (Zustand)
```ts
{
  user: User | null,
  loading: boolean,       // true during initial /auth/me check
  setUser: (user) => void,
  setLoading: (loading) => void
}
```

### Preferences store (Zustand)
```ts
{
  preferences: Preferences | null,
  setPreferences: (prefs) => void
}
```

---

## UI States Required

| State | Where |
|---|---|
| Submitting (button disabled, loading indicator) | Register, Login, Add User, Save Preferences |
| Invalid credentials `401` | Login |
| Email already taken `409` | Register |
| Field validation errors from server | Register, Login, Add User, Preferences |
| Protected route redirect → `/login` | All protected pages |
| Role-based UI (add-user form hidden for member) | Members page |
| Loading state | Preferences page, Members page |
| General error (network / 500) | All forms |
| Successful save | Preferences (show `Last saved at`) |
| Dirty state (Save enabled, indicator visible) | Preferences form |
| Save disabled while request in progress | Preferences form |
| Reset (restore to last saved state) | Preferences form |

---

## Frontend Routing

| Path | Component | Access | Notes |
|---|---|---|---|
| `/register` | `RegisterPage` | Public | Redirects to `/members` if already authed |
| `/login` | `LoginPage` | Public | Redirects to `/members` if already authed |
| `/` | redirect | — | → `/members` |
| `/members` | `MembersPage` | Protected | All users see list; admin sees add-user form |
| `/preferences` | `PreferencesPage` | Protected | Full preferences form |

`ProtectedRoute` renders a loading state during the initial `/auth/me` check, then redirects to `/login` if unauthenticated.

---

## Theme

- Saved as `preferences.theme` (`'light'` | `'dark'`)
- Applied via `document.documentElement.classList.toggle('dark', theme === 'dark')`
- Called on app load after preferences are fetched, and on every theme preference change
- CSS variables on `:root` / `html.dark` drive all colors (see `setup.md`)

---

## Tests (minimum bar)

### Backend (Jest)
- Auth controller or service spec: cover `POST /auth/register` happy path + `POST /users` returns `403` for non-admin

### Frontend (Jest + React Testing Library)
- `PreferencesPage`: save flow (submits correct payload, updates form from response) + reset flow (restores last saved state)
