# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project overview

World Cup Pool (bolão) app: users register predictions for match scores, an admin fills in real results, and points/ranking are computed and persisted automatically.

- Frontend: React 19 + Vite + TypeScript (`frontend/`)
- Backend: Node.js + Express 5 + TypeScript (`backend/`)
- Database: PostgreSQL/MySQL via Prisma ORM (`backend/prisma/schema.prisma` currently targets `mysql`)

## Commands

### Backend (run from `backend/`)

```bash
npm install
npm run prisma:generate              # regenerate Prisma client after schema changes
npm run prisma:migrate -- --name x   # create + apply a migration
npm run dev                          # API on :3333 + auto-opens Swagger docs
npm run build                        # tsc build
npm run test                         # vitest run (all tests)
npm run test:unit                    # tests/unit only
npm run test:integration             # tests/integration only
```

Run a single test file: `npx vitest run tests/unit/ranking.service.test.ts`

Swagger UI: `http://localhost:3333/docs` (JSON at `/docs.json`).

### Frontend (run from `frontend/`)

```bash
npm install
npm run dev       # Vite dev server on :5173
npm run build     # tsc -b && vite build
npm run lint      # eslint .
```

### Windows note

If `prisma generate` fails with `EPERM` on a `.dll`, stop the running API process first, then retry `npm run prisma:generate`.

## Backend architecture

Strict layered architecture per module — enforced by convention, not tooling, so respect it when editing:

- **routes** (`*.routes.ts`) — only HTTP mapping + middleware wiring. No DB access, no business logic.
- **controllers** (`controllers/`) — parse/validate `req` (via `zod`), call a service, shape the `res`. Never touch Prisma directly.
- **services** (`services/`) — business rules and orchestration. Never import Express types (`req`/`res`).
- **repositories** (`repositories/`) — Prisma access only. No knowledge of HTTP.

Each module lives under `backend/src/modules/<module>/` with that four-folder shape. `backend/src/modules/_template/` is boilerplate to copy when adding a new module — see `DOCUMENTATION.md` for the full walkthrough (adding a Prisma model, generating the module, registering the router in `app.ts`).

Existing modules: `auth`, `matches`, `predictions`, `ranking`, `teams`.

Other key files:
- `backend/src/app.ts` — Express app setup, router registration, Swagger mount.
- `backend/src/index.ts` — process entrypoint (starts the server).
- `backend/src/config/env.ts` — `zod`-validated `process.env`, import `env` from here instead of using `process.env` directly.
- `backend/src/middleware/auth.ts` — `requireAuth` / `requireAdmin` middleware (JWT bearer token; role check).
- `backend/src/utils/score.ts` — core scoring rule (5 pts exact score, 2 pts correct winner/draw, 0 otherwise).
- `backend/src/lib/prisma.ts` — shared Prisma client instance.
- `backend/prisma/schema.prisma` — models: `User`, `Match`, `Team`, `Prediction`, `UserScore`, `UserRoundScore`, `AuditLog`; enums `Role`, `MatchPhase`.

### Ranking/points changes

Any change that affects scoring must touch both `backend/src/utils/score.ts` (or the relevant service) **and** the recalculation logic in `backend/src/modules/ranking/services/ranking.service.ts`, then be validated against `UserScore`/`UserRoundScore` persistence and the `GET /ranking` endpoint. See `DOCUMENTATION.md` for the full checklist.

### Tests

- `vitest`, config at `backend/vitest.config.ts`, setup file `backend/tests/setup-env.ts`.
- `tests/unit/` — service-level unit tests.
- `tests/integration/` — route-level tests via `supertest`.

## Frontend architecture

The frontend is currently a single-file app: `frontend/src/App.tsx` (~2600 lines) contains all views/screens, with `frontend/src/App.css` for styling and `frontend/src/main.tsx` as the entrypoint. There is no `components/`, `pages/`, or `routes/` split yet — `react-router-dom` is a dependency but routing/screen structure lives inline in `App.tsx`. When making frontend changes, expect to navigate within this one file rather than finding a dedicated component file.

## Endpoints

- `POST /auth/register`, `POST /auth/login`, `GET /auth/me`
- `GET /matches`, `POST /matches`, `PUT /matches/:matchId/result`
- `GET /predictions`, `POST /predictions/bulk`, `POST /predictions/import`, `GET /predictions/template/csv`, `GET /predictions/template/xlsx`
- `GET /ranking`

First registered user automatically becomes `ADMIN`.

## Further reading

- `README.md` — setup, environment variables, full feature list.
- `DOCUMENTATION.md` — step-by-step guide for adding a new entity/module (Prisma model → migration → repository → service → controller → routes → registration), layer rules, and common Prisma error fixes.
- `mata-mata.md` — reference data for the 2026 World Cup knockout-stage bracket/fixtures (used by the bracket simulator feature).
