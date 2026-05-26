# Project Plan

## Table of Contents

- [Overview](#overview)
- [Stack](#stack)
- [Data Model](#data-model)
- [API Surface](#api-surface)
- [Implementation Phases](#implementation-phases)
  - [Phase 1 — Project Wiring](#phase-1--project-wiring)
  - [Phase 2 — Auth](#phase-2--auth)
  - [Phase 3 — Members](#phase-3--members-depends-on-phase-2)
  - [Phase 4 — Preferences](#phase-4--preferences-depends-on-phase-2)
  - [Phase 5 — Theme](#phase-5--theme-depends-on-phase-4)
  - [Phase 6 — Tests](#phase-6--tests-depends-on-phases-24)
  - [Phase 7 — README](#phase-7--readme)
- [Dependency Map](#dependency-map)
- [Spec Files](#spec-files)

---

## Overview

A multi-tenant SaaS-style web app where a user registers, an organization is created for them, and they become its admin. Admins can add users to their org. Every logged-in user can edit personal preferences.

---

## Stack

| Concern | Choice |
|---|---|
| Frontend | React + TypeScript, Vite dev server |
| Backend | NestJS + TypeScript |
| Database | MongoDB + Mongoose |
| Auth | JWT in httpOnly cookie (1h expiry) |
| Styling | CSS Modules + CSS variables (theme via class toggle) |
| State | Zustand |
| Forms | React Hook Form |
| Tests | Jest (FE + BE) |
| Structure | Flat `/frontend` + `/backend` |
| Docker | 3 containers: vite (5173), nestjs (3000), mongo (27017) |

Full detail: [01-setup.md](01-setup.md)

---

## Data Model

### Organization
```ts
{ _id, name, createdAt }
```

### User
```ts
{
  _id, firstName, lastName, email, passwordHash,
  role: 'admin' | 'member',
  organizationId,   // ref → Organization._id
  preferences: {
    theme: 'light' | 'dark',
    tablePreferences: {
      visibleColumns: Array<'firstName' | 'lastName' | 'email' | 'role'>,
      defaultSort: 'firstName' | 'lastName' | 'email'
    },
    savedAt: Date
  },
  createdAt
}
```

- `email` globally unique
- `preferences` embedded in User
- `organizationId` + `role` come from JWT only — never from request body

---

## API Surface

Prefix: `api/v1` (NestJS global prefix). Vite proxy: `/api` → `http://backend:3000`.

| Method | Path | Access | Description |
|---|---|---|---|
| `POST` | `/api/v1/auth/register` | Public | Register user + create org |
| `POST` | `/api/v1/auth/login` | Public | Login, set httpOnly cookie |
| `POST` | `/api/v1/auth/logout` | Protected | Clear cookie |
| `GET` | `/api/v1/auth/me` | Protected | Current user profile |
| `GET` | `/api/v1/users` | Protected | List org members |
| `POST` | `/api/v1/users` | Admin only | Add user to org |
| `GET` | `/api/v1/users/:userId` | Protected | Get single user |
| `GET` | `/api/v1/users/:userId/preferences` | Protected | Get preferences |
| `PUT` | `/api/v1/users/:userId/preferences` | Protected | Save preferences |

Validation errors shape: `{ errors: [{ field: string, message: string }] }`

Full detail: [02-functional.md](02-functional.md)

---

## Implementation Phases

Approach: feature-by-feature — each phase delivers a working vertical slice (BE + FE).

### Phase 1 — Project Wiring
- Wire all NestJS modules into `AppModule`
- Set global prefix `api/v1`
- Define Mongoose schemas
- Fix Vite proxy (remove rewrite), update `API_BASE`

**Done when:** `docker compose up --build` starts cleanly, all three containers healthy.

---

### Phase 2 — Auth
**Backend:** register, login, logout, me, JWT guard, ValidationPipe, default preferences on user creation

**Frontend:** RegisterPage, LoginPage, ProtectedRoute, PublicRoute, auth store hydration on load, logout, user indicator in layout

**Done when:** user can register, reload and stay logged in, log out.

---

### Phase 3 — Members _(depends on Phase 2)_
**Backend:** `GET /users`, `POST /users` (admin only, 403 for member), `GET /users/:userId`

**Frontend:** MembersPage with list + loading/error states, add-user form (admin only, conditional render), new user appended to list on success without reload, table respects `tablePreferences`

**Done when:** admin sees list + form, member sees list only, add user appears immediately.

---

### Phase 4 — Preferences _(depends on Phase 2)_
**Backend:** `GET/PUT /users/:userId/preferences`, server-side normalization, `savedAt` set server-side

**Frontend:** PreferencesPage with theme control, visibleColumns checkboxes, defaultSort select, dirty state, Save/Reset buttons, `Last saved at` from server response, server field errors mapped to inputs

**Done when:** preferences save/reset correctly, server is source of truth, `Last saved at` updates from response.

---

### Phase 5 — Theme _(depends on Phase 4)_
- Wire `document.documentElement.classList.toggle` on app load and on theme change
- Verify dark mode applies across all pages

**Done when:** saved theme visually applies on load across the full app.

---

### Phase 6 — Tests _(depends on Phases 2–4)_
**Backend (Jest):**
- `POST /auth/register` happy path
- `POST /users` returns `403` for member role

**Frontend (Jest + RTL):**
- `PreferencesPage` save flow
- `PreferencesPage` reset flow

---

### Phase 7 — README
One-command setup, frontend URL, auth strategy, role list, API summary, data model, route protection, how to run tests, known gaps.

Full detail: [03-implementation-plan.md](03-implementation-plan.md)

---

## Dependency Map

```
Phase 1 (Wiring)
    └── Phase 2 (Auth)
            ├── Phase 3 (Members)
            ├── Phase 4 (Preferences)
            │       └── Phase 5 (Theme)
            └── Phase 6 (Tests)
Phase 7 (README) ← last
```

---

## Spec Files

| File | Contents |
|---|---|
| [01-setup.md](01-setup.md) | Stack decisions, project structure, Docker, auth strategy, theme strategy, routing, backend modules |
| [02-functional.md](02-functional.md) | Data model, API surface, request/response shapes, auth flow, validation errors, UI states |
| [03-implementation-plan.md](03-implementation-plan.md) | Per-phase task checklists with done-when conditions |
