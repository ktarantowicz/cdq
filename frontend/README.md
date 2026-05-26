# Frontend — React SPA

TypeScript · React 19 · Vite · Zustand · react-hook-form · CSS Modules

Runs on **port 5173**. API calls are proxied to `http://localhost:3000` via Vite's dev-server proxy (no CORS headers needed in dev).

## Stack

| Concern | Library |
|---|---|
| Framework | React 19 |
| Routing | react-router-dom v7 |
| Forms | react-hook-form |
| State | Zustand |
| Styling | CSS Modules |
| Build | Vite |
| Tests | Vitest + React Testing Library |

## Local dev

```bash
npm install
npm run dev     # Vite dev server with HMR, port 5173
```

## Environment variables

| Variable | Default | Description |
|---|---|---|
| `VITE_API_HOST` | `http://localhost:3000` | Backend URL (used by Vite proxy) |

## Routes

| Path | Access | Component |
|---|---|---|
| `/register` | Public | `RegisterPage` — create account |
| `/login` | Public | `LoginPage` — sign in |
| `/members` | Protected | `MembersPage` — org member list; add-user form (admin only) |
| `/preferences` | Protected | `PreferencesPage` — theme, visible columns, default sort |

`/` redirects to `/members`. Public routes redirect to `/members` if already authenticated.

## State

- **`authStore`** (Zustand) — current user, loading flag. Hydrated from `GET /auth/me` on every app load.
- **`preferencesStore`** (Zustand) — current user's preferences. Fetched after auth resolves.

## Key behaviours

- **Theme** — dark/light toggled via `html.dark` class; live preview while editing preferences, reverted on navigate-away without save.
- **Dirty state** — Save button enabled only when the form differs from the last saved server state.
- **Server is source of truth** — after save the form and store are reset from the server response, not from local form values.
- **Field errors** — structured `{ field, message }` errors from the API are mapped directly to the right form inputs via `setError()`.

## Tests

```bash
npm test    # Vitest (runs once)
npm run lint
```

Specs live in `src/**/*.test.tsx`. Key specs:
- `pages/Preferences/PreferencesPage.test.tsx` — save flow, reset flow
