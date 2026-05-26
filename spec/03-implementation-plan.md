# Implementation Plan

## Table of Contents

- [Phase 1 — Project Wiring](#phase-1--project-wiring)
- [Phase 2 — Auth (Register + Login + Logout + Me)](#phase-2--auth-register--login--logout--me)
- [Phase 3 — Members (User List + Add User)](#phase-3--members-user-list--add-user)
- [Phase 4 — Preferences](#phase-4--preferences)
- [Phase 5 — Styling + Theme](#phase-5--styling--theme)
- [Phase 6 — Tests](#phase-6--tests)
- [Phase 7 — README](#phase-7--readme)
- [Dependency Map](#dependency-map)

---

Approach: feature-by-feature — each phase delivers a working vertical slice (BE + FE) before moving to the next.

> **HTML/CSS rule:** Phases 1–4 deliver correct semantic HTML only — no CSS Modules, no visual polish. Styling is addressed in Phase 5.

---

## Phase 1 — Project Wiring

Get the full stack running end-to-end before any feature work.

### Backend
- [ ] Wire `AuthModule`, `UsersModule`, `OrganizationsModule` into `AppModule`
- [ ] Add `app.setGlobalPrefix('api/v1')` to `main.ts`
- [ ] Define Mongoose schemas: `Organization`, `User` (with embedded `preferences`)

### Frontend
- [ ] Update `API_BASE` in `constants.ts` to `'/api/v1'`
- [ ] Remove `rewrite` from Vite proxy (keep `/api` → `http://backend:3000` passthrough)

### Done when
`docker compose up --build` starts cleanly and all three containers are running.

---

## Phase 2 — Auth (Register + Login + Logout + Me)

### Backend
- [ ] `POST /api/v1/auth/register` — validate body, check email uniqueness, hash password, create Org + User, sign JWT, set cookie
- [ ] `POST /api/v1/auth/login` — find user, compare password, sign JWT, set cookie
- [ ] `POST /api/v1/auth/logout` — clear cookie
- [ ] `GET /api/v1/auth/me` — return current user from JWT
- [ ] JWT guard — reads `req.cookies.token`, attaches `{ sub, organizationId, role }` to request
- [ ] Global `ValidationPipe` with `class-validator` — produces `{ errors: [{ field, message }] }` shape
- [ ] Default preferences set on User creation

### Frontend
- [ ] `RegisterPage` — form (firstName, lastName, email, organizationName, password), submitting state, server field errors, redirect to `/members` on success
- [ ] `LoginPage` — form (email, password), submitting state, invalid credentials error, redirect to `/members` on success
- [ ] `ProtectedRoute` — shows loading spinner during initial `/auth/me` check, redirects to `/login` if unauthenticated
- [ ] `PublicRoute` — redirects to `/members` if already authenticated
- [ ] Auth store — populate `user` from `/auth/me` response on app load
- [ ] Logout button in `DashboardLayout` — calls `/auth/logout`, clears store, redirects to `/login`
- [ ] User indicator in `DashboardLayout` — show name, role, organization name

### Done when
A user can register, be redirected to the app, reload and stay logged in, and log out.

---

## Phase 3 — Members (User List + Add User)

Depends on: Phase 2

### Backend
- [ ] `GET /api/v1/users` — return all users in JWT's `organizationId`
- [ ] `POST /api/v1/users` — admin only (`403` if member), create user with `role: member` + default preferences, org from JWT
- [ ] `GET /api/v1/users/:userId` — return single user (must belong to same org)

### Frontend
- [ ] `MembersPage` — fetch and display org members list
- [ ] Table respects `tablePreferences` (visible columns + default sort) from preferences store
- [ ] Active sort column header shows `▲` indicator
- [ ] Loading state while fetching
- [ ] General error state (network / 500)
- [ ] Add-user form (admin only) — conditional render based on `user.role`
- [ ] Add-user form fields: firstName, lastName, email, password
- [ ] Submitting state, server field errors
- [ ] On success — append new user to list without page reload

### Done when
Admin sees the member list + add-user form. Member sees only the list. New user appears immediately after add. Non-admin cannot call `POST /users` even manually.

### Stretch goal
- Toast / inline notification on successful user add
- Toast / inline notification on failed user add (network error, 409 duplicate email)

---

## Phase 4 — Preferences

Depends on: Phase 2

### Backend
- [ ] `GET /api/v1/users/:userId/preferences` — return embedded preferences, validate `:userId === JWT sub`
- [ ] `PUT /api/v1/users/:userId/preferences` — validate body, normalize (`visibleColumns` drop unknowns, `defaultSort` must be valid enum), set `savedAt = new Date()` server-side, return full preferences object
- [ ] Server-side validation errors in `{ errors: [{ field, message }] }` shape

### Frontend
- [ ] `PreferencesPage` — load preferences on mount, show loading state
- [ ] Theme control (`light` / `dark` toggle)
- [ ] `visibleColumns` checkboxes
- [ ] `defaultSort` select
- [ ] Dirty state — Save button enabled only when form differs from last saved state, visible indicator
- [ ] Save button disabled while request in progress
- [ ] On save — update form and store from server response (server is source of truth)
- [ ] `Last saved at` — derived from server response, never client clock
- [ ] Reset button — restore form to last saved state
- [ ] Server field errors mapped to right inputs via `setError()`
- [ ] General error state

### Done when
User can edit and save preferences. Form resets correctly. `Last saved at` updates from server. Theme toggle applies the `dark` class to `<html>` (visual effect follows in Phase 5 when CSS variables are added).

### Stretch goal
- Toast / inline notification on successful preferences save
- Toast / inline notification on failed save (network error, 422 validation)

---

## Phase 5 — Styling + Theme

Depends on: Phases 2–4

### Styling (CSS Modules)
- [ ] Global layout: `DashboardLayout` — sidebar/nav, content area
- [ ] `RegisterPage` + `LoginPage` — centered form, input styles, button states
- [ ] `MembersPage` — table layout, add-user form placement, loading/error states
- [ ] `PreferencesPage` — form layout, dirty indicator, `Last saved at`, Save/Reset buttons
- [ ] Shared components: buttons, inputs, form field errors, loading spinner
- [ ] Stretch goal: toast / notification component (used in Phases 3 + 4 stretch goals)

### Theme Wiring
- [ ] `document.documentElement.classList.toggle('dark', theme === 'dark')` fires on app load (after preferences fetch) and on every theme change in the preferences form
- [ ] Verify dark mode CSS variables apply across all pages

### Done when
App is visually complete. All pages styled with CSS Modules. Dark/light theme applies correctly across the full app.

---

## Phase 6 — Tests

Depends on: Phases 2–4

### Backend (Jest)
- [ ] `POST /api/v1/auth/register` — happy path: creates user + org, returns `201` with correct shape
- [ ] `POST /api/v1/users` — returns `403` when called with a member JWT

### Frontend (Vitest + React Testing Library)
- [ ] `PreferencesPage` — save flow: submits correct payload, updates form fields from server response
- [ ] `PreferencesPage` — reset flow: restores form to last saved state after edits

### E2E (Playwright — `e2e/`)
Single flow covering the full happy path against the live stack:
1. Register a new admin user with a timestamp-unique email
2. Verify the admin appears in the members table with role `admin`
3. Add a new `member` via the add-user form; verify they appear immediately without a page reload
4. Navigate to Preferences — switch theme to dark, change default sort to last name, uncheck the Role column — then save
5. Verify `Last saved at` is displayed and `html` carries the `.dark` class
6. Navigate back to Members — assert Role column is absent and the table is sorted by last name (Adams before Zimmer)

---

## Phase 7 — README

- [ ] One-command setup (`docker compose up --build`)
- [ ] Frontend URL (`http://localhost:5173`)
- [ ] Auth strategy (httpOnly cookie, why chosen)
- [ ] Registration and login flow end-to-end
- [ ] Role list and capabilities
- [ ] API surface summary
- [ ] Data model summary
- [ ] Public vs protected routes
- [ ] How to run tests
- [ ] Shortcuts / known gaps / what would improve with more time

---

## Dependency Map

```
Phase 1 (Wiring)
    └── Phase 2 (Auth)
            ├── Phase 3 (Members)
            ├── Phase 4 (Preferences)
            └── Phase 5 (Styling + Theme) ← needs 2+3+4
Phase 6 (Tests) ← needs 2+3+4
Phase 7 (README) ← last, after everything
```
