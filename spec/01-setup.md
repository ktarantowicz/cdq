# Setup Plan

## Table of Contents

- [Stack Decisions](#stack-decisions)
- [Project Structure](#project-structure)
- [Docker Compose](#docker-compose)
- [Auth Strategy](#auth-strategy)
- [Theme Strategy](#theme-strategy)
- [Frontend Routing](#frontend-routing)
- [Backend Modules](#backend-modules)
- [Environment Variables](#environment-variables)
- [Swagger](#swagger)
- [Setup Steps (Implementation Order)](#setup-steps-implementation-order)

---

## Stack Decisions

| Concern | Choice | Rationale |
|---|---|---|
| Frontend | React + TypeScript, Vite dev server | HMR, fast iteration, standard for React |
| Backend | NestJS + TypeScript | Structured, decorators, DI — good fit for this scope |
| Database | MongoDB + Mongoose | Mongoose is mature, NestJS has `@nestjs/mongoose` integration |
| Auth | JWT in httpOnly cookie | XSS-safe, slightly more setup than localStorage but correct choice for a senior exercise |
| Styling | CSS Modules + CSS variables | Scoped styles, zero runtime, theme via class toggle on `<html>` |
| State | Zustand | Minimal boilerplate, right size for this app |
| Forms | React Hook Form | Dirty state, `setError()` for server-side field errors, minimal re-renders |
| Tests | Jest (FE + BE) | One framework across both sides, NestJS scaffolds it by default |
| Structure | Flat `/frontend` + `/backend` | Simple, no monorepo tooling overhead |
| Docker | 3 containers: vite, nestjs, mongo | Single `docker compose up` starts the full stack |

---

## Project Structure

```
/
├── docker-compose.yml
├── frontend/
│   ├── Dockerfile
│   ├── package.json
│   ├── vite.config.ts
│   ├── tsconfig.json
│   └── src/
│       ├── main.tsx
│       ├── App.tsx
│       ├── index.css          # global CSS variables, theme classes
│       ├── components/
│       ├── pages/
│       ├── store/             # Zustand stores
│       ├── hooks/
│       ├── api/               # fetch wrappers
│       └── types/
└── backend/
    ├── Dockerfile
    ├── package.json
    ├── tsconfig.json
    └── src/
        ├── main.ts
        ├── app.module.ts
        ├── auth/
        ├── users/
        ├── organizations/
        └── common/
```

---

## Docker Compose

Three services:

- **mongo** — `mongo:7` official image, port `27017`, named volume for persistence
- **backend** — NestJS on port `3000`, depends on mongo
- **frontend** — Vite dev server on port `5173`, depends on backend

```yaml
# docker-compose.yml (outline)
services:
  mongo:
    image: mongo:7
    ports: ["27017:27017"]
    volumes: [mongo_data:/data/db]

  backend:
    build: ./backend
    ports: ["3000:3000"]
    environment:
      MONGO_URI: mongodb://mongo:27017/app
      JWT_SECRET: dev-secret
    depends_on: [mongo]

  frontend:
    build: ./frontend
    ports: ["5173:5173"]
    volumes: ["./frontend:/app", "/app/node_modules"]
    depends_on: [backend]

volumes:
  mongo_data:
```

Frontend Dockerfile runs `vite --host 0.0.0.0` so the dev server is reachable outside the container.

---

## Auth Strategy

- Login endpoint returns a JWT signed with `JWT_SECRET`, set as an `httpOnly`, `SameSite=lax` cookie.
- Every subsequent request sends the cookie automatically (no `Authorization` header needed).
- NestJS JWT guard reads `req.cookies.token` via `cookie-parser` middleware.
- Logout endpoint calls `res.clearCookie('token')`.
- CORS config: `origin: 'http://localhost:5173'`, `credentials: true`.
- JWT payload contains: `userId`, `organizationId`, `role` — these are the source of truth for authorization, never the request body.

---

## Theme Strategy

Global CSS variables in `src/index.css`:

```css
:root {
  --bg: #ffffff;
  --bg-surface: #f5f5f5;
  --text: #111111;
  --text-muted: #666666;
  --primary: #0066cc;
  --border: #dddddd;
}

html.dark {
  --bg: #1a1a1a;
  --bg-surface: #2a2a2a;
  --text: #f0f0f0;
  --text-muted: #999999;
  --primary: #4da6ff;
  --border: #444444;
}
```

Theme toggle:
```ts
document.documentElement.classList.toggle('dark', theme === 'dark')
```

Called once on app load (after preferences are fetched) and again whenever the user changes the theme control.

---

## Frontend Routing

| Path | Component | Access |
|---|---|---|
| `/register` | RegisterPage | Public |
| `/login` | LoginPage | Public |
| `/` | DashboardLayout | Protected |
| `/preferences` | PreferencesPage | Protected |
| `/members` | MembersPage | Protected |

Protected routes redirect to `/login` if no valid session. Public routes redirect to `/` if already authenticated.

---

## Backend Modules

| Module | Responsibility |
|---|---|
| `AuthModule` | Register, login, logout, JWT strategy, cookie handling |
| `UsersModule` | User CRUD, add user (admin only), get org members |
| `OrganizationsModule` | Organization creation (on register), org lookup |
| `PreferencesModule` | Get/save user preferences, server-side validation |

---

## Environment Variables

All `process.env` references are centralised — never used inline.

**`backend/src/common/constants.ts`**

| Constant | Env var | Default |
|---|---|---|
| `MONGO_URI` | `MONGO_URI` | `mongodb://localhost:27017/app` |
| `JWT_SECRET` | `JWT_SECRET` | `dev-secret` |
| `CORS_ORIGIN` | `CORS_ORIGIN` | `http://localhost:5173` |
| `PORT` | `PORT` | `3000` |

**`frontend/src/constants.ts`**

| Constant | Value |
|---|---|
| `API_BASE` | `'/api'` |

The Vite proxy target (`VITE_API_HOST`) is a build-time Node.js value; it lives as a named const inside `vite.config.ts` and is set via `docker-compose.yml` for the container environment.

---

## Swagger

`@nestjs/swagger` is installed. The Swagger UI is mounted at `/docs` in `main.ts`:

```ts
const config = new DocumentBuilder()
  .setTitle('ts-app API')
  .setDescription('User management & preferences API')
  .setVersion('1.0')
  .addCookieAuth('token')
  .build();
SwaggerModule.setup('docs', app, SwaggerModule.createDocument(app, config));
```

- Available at: `http://localhost:3000/docs`
- Auth scheme: cookie (`token`) — matches the JWT strategy
- Endpoints are documented with `@ApiTags`, `@ApiOkResponse`, and related decorators per controller

---

## Setup Steps (Implementation Order)

1. Scaffold `/backend` with NestJS CLI (`nest new`)
2. Scaffold `/frontend` with Vite (`npm create vite@latest`)
3. Write `docker-compose.yml` and Dockerfiles for both services
4. Verify `docker compose up --build` starts all three containers
5. Configure NestJS: `cookie-parser`, CORS, `@nestjs/mongoose`, `@nestjs/jwt`, `@nestjs/swagger`
6. Configure Vite proxy: `/api` → `http://backend:3000` (removes CORS complexity in dev)
7. Set up Zustand store skeleton (auth store, preferences store)
8. Set up React Router with protected route wrapper
