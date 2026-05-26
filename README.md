# ts-app

Multi-tenant user management app. React + NestJS + MongoDB.

## Quick start

```bash
docker compose up --build   # first run — builds images, starts all three containers
docker compose up           # subsequent runs
```

- **Frontend:** http://localhost:5173
- **API:** http://localhost:3000/api/v1

No manual seeding needed. Register the first user to create an organization.

---

## Local dev (without Docker)

Requires a local MongoDB instance at `mongodb://localhost:27017/app`.

**Backend**
```bash
cd backend
npm install
npm run start:dev           # watch mode, port 3000
```

**Frontend**
```bash
cd frontend
npm install
npm run dev                 # Vite dev server, port 5173
```

---

## Auth strategy

JWT stored in an **httpOnly, SameSite=lax cookie** (`token`).

- Chosen over localStorage to prevent XSS token theft.
- Cookie is set on register and login, cleared on logout.
- Every request sends the cookie automatically — no `Authorization` header needed.
- NestJS reads `req.cookies.token` via `cookie-parser` and validates it with `passport-jwt`.
- JWT payload: `{ sub: userId, organizationId, role }` — these three fields are the authoritative source for all access decisions. They are never read from the request body or URL params.
- Expiry: 24 hours.

### Session rehydration

On every app load, the frontend calls `GET /auth/me`. If the cookie is valid the user is hydrated into the Zustand store and their preferences are fetched. If the cookie is missing or expired the user is redirected to `/login`.

---

## Registration and login

**Register**
1. Submit first name, last name, email, organization name, password (min 8 chars).
2. Server validates input and checks email uniqueness (409 if taken).
3. A new `Organization` document is created.
4. A new `User` is created with `role: admin` linked to that organization.
5. JWT cookie is set; user is redirected to `/members`.

**Login**
1. Submit email + password.
2. Server looks up the user by email, compares password with bcrypt.
3. Wrong credentials → 401 with a generic message (no field hint).
4. On success, JWT cookie is set; user is redirected to `/members`.

---

## Roles

| Role | Capabilities |
|---|---|
| `admin` | View org members, add users to the org (with optional role selection), edit own preferences |
| `member` | View org members, edit own preferences |

- Every user created via registration becomes the `admin` of a new organization.
- Users added by an admin default to `member`. The admin can optionally set the role to `admin` at creation time.
- Role is sourced exclusively from the JWT — it cannot be elevated via the request body.

---

## API surface

All routes are prefixed `/api/v1`.

| Method | Path | Access | Description |
|---|---|---|---|
| `POST` | `/auth/register` | Public | Create org + admin user, set cookie |
| `POST` | `/auth/login` | Public | Validate credentials, set cookie |
| `POST` | `/auth/logout` | Protected | Clear cookie |
| `GET` | `/auth/me` | Protected | Current user profile |
| `GET` | `/users` | Protected | List members of caller's org |
| `POST` | `/users` | Admin only | Add user to org |
| `GET` | `/users/:userId/preferences` | Owner only | Get preferences |
| `PUT` | `/users/:userId/preferences` | Owner only | Save preferences |

**Validation errors** use this shape across all endpoints:
```json
{ "errors": [{ "field": "email", "message": "Already in use" }] }
```

**Authorization rules**
- `organizationId` and `role` come exclusively from the JWT — never from the request body.
- `GET/PUT /users/:userId/preferences` enforces `userId === JWT sub` (403 otherwise).
- `POST /users` returns 403 if `role !== 'admin'`.

**Preferences normalization on `PUT`**
- Unknown keys in `visibleColumns` are silently dropped.
- Unknown `defaultSort` value returns 422.
- `savedAt` is always set server-side from `new Date()` — any client-supplied value is ignored.

---

## Data model

### Organization
```
_id         ObjectId
name        string
createdAt   Date
```

### User
```
_id             ObjectId
firstName       string
lastName        string
email           string          (unique index)
passwordHash    string          (never returned in any API response)
role            'admin' | 'member'
organizationId  ObjectId        (ref → Organization)
preferences: {
  theme             'light' | 'dark'
  tablePreferences: {
    visibleColumns  string[]    (subset of firstName/lastName/email/role)
    defaultSort     string      (firstName | lastName | email)
  }
  savedAt           Date
}
createdAt       Date
```

- `preferences` is embedded in `User` — no separate collection.
- `email` is globally unique across all organizations.
- Passwords are hashed with bcrypt (10 rounds).

---

## Routes

| Path | Access | Notes |
|---|---|---|
| `/register` | Public | Redirects to `/members` if already authenticated |
| `/login` | Public | Redirects to `/members` if already authenticated |
| `/` | — | Redirects to `/members` |
| `/members` | Protected | All users see member list; admins also see add-user form |
| `/preferences` | Protected | Full preferences form |

`ProtectedRoute` shows a loading state during the initial `/auth/me` check, then redirects to `/login` if unauthenticated.

---

## Theme

Saved as `preferences.theme` (`'light'` | `'dark'`).

Applied via `document.documentElement.classList.toggle('dark', theme === 'dark')`:
- On app load after preferences are fetched.
- Immediately as the user changes the theme radio on the preferences page (live preview).
- Reverted to the last saved value when navigating away without saving.

CSS variables on `:root` / `html.dark` drive all colors — zero runtime JS for the actual rendering.

---

## Tests

Unit and integration tests require Node 18+ (the Docker containers use Node 20). Run via Docker to avoid Node version issues on the host:

```bash
# via Docker (works on any host Node version)
docker compose --profile test run --rm backend-test
docker compose --profile test run --rm frontend-test

# directly with Node 18+
cd backend && npm test
cd frontend && npm test
```

**Backend (Jest)**
- `auth/auth.controller.spec.ts` — `POST /auth/register` happy path: verifies the controller returns the correct user profile shape and sets the auth cookie.
- `users/users.controller.spec.ts` — `POST /users` returns `ForbiddenException` when the caller's JWT role is `member`.

**Frontend (Vitest + React Testing Library)**
- `PreferencesPage.test.tsx` — save flow: asserts the correct payload is submitted and `setPreferences` is called with the server response.
- `PreferencesPage.test.tsx` — reset flow: changes a field, clicks Reset, asserts the form restores to the last saved state.

**E2E (Playwright)**

Requires the full stack to be running (`docker compose up` or local dev servers).

```bash
cd e2e
npm install
npx playwright install chromium   # first run only
npm test
```

Single spec (`tests/members-and-preferences.spec.ts`) covers the full happy path:

1. Register a new admin user (timestamp-unique email to avoid conflicts between runs)
2. Verify the admin appears in the members table with role `admin`
3. Add a new `member` via the add-user form; confirm they appear without a page reload
4. Navigate to Preferences — switch to dark theme, change default sort to last name, uncheck the Role column — then save
5. Assert `Last saved at` is visible and `<html>` carries the `.dark` class
6. Navigate back to Members — assert Role column is absent and the table is sorted by last name

---

## Known gaps and shortcuts

- **No email verification or password reset** — out of scope per spec.
- **No pagination or virtualization on member list** — out of scope per spec; for large orgs both would be needed to keep the table usable.
- **No Swagger / OpenAPI docs** — the API surface is documented in this README instead. Would add as a follow-up for any consumer integrating against the API.
- **Unit tests are minimal scaffolding** — the existing specs cover one happy path and one auth guard check. There are no real unit tests for service logic, validation, or edge cases.
- **No functional/component tests** — the single Playwright scenario covers most of the app's critical path end-to-end, but there is no component-level or integration test coverage for individual UI states (loading, error, dirty form, etc.).
- **No optimistic UI on preferences save** — the save button blocks until the server responds. A follow-up would apply changes immediately, then roll back the store and restore the form to the last-known-good state on error.
- **No toast / notification component** — success and error feedback on add-user and preferences save is currently inline form state only (field errors, disabled button). A shared toast component would give clearer, non-blocking feedback across both flows.
- **Single httpOnly cookie, no refresh token** — 24-hour expiry is a pragmatic choice for this scope; a production app would use short-lived access tokens + refresh token rotation.
- **Organization names are not unique** — two orgs can share a name; email uniqueness is the meaningful global constraint.
- **Logout requires a valid token** — `POST /auth/logout` is guarded by `JwtAuthGuard`, so a request with an expired token gets a 401 instead of clearing the cookie. A follow-up would let logout succeed unconditionally.
- **Preferences endpoint exposes `:userId` in the URL** — `GET/PUT /users/:userId/preferences` accepts a user ID as a path param and then checks it matches the caller's JWT `sub`. Since the ID is already in the token, the parameter is redundant; the simpler and safer design would be `/users/me/preferences` with no param at all.
- **Single-stage Dockerfile** — dev dependencies are included in the final image, making it larger than necessary. A two-stage build (compile in one stage, copy only `dist/` and prod deps into a fresh image) would be the right follow-up for any production deployment.
- **JWT_SECRET falls back to a hardcoded value** — `constants.ts` defaults to `'dev-secret'` when `JWT_SECRET` is not set. In production the env var must be explicitly set.
- **Auth cookie has no `secure` flag** — `COOKIE_OPTIONS` does not set `secure: true`. Tokens will be transmitted over plain HTTP as well as HTTPS. Production deployment requires adding `secure: process.env.NODE_ENV === 'production'`.
- **Frontend runs the Vite dev server in Docker** — `CMD ["npm", "run", "dev"]` in the frontend Dockerfile uses the Vite dev server, which is not suitable for production (no compression, no caching, HMR overhead). A production setup would run `npm run build` and serve `dist/` via nginx or `npm run preview`.
