# EduAttendancePlus

For a new session, start with [the technical handoff](docs/23-estado-tecnico.md#retomar-el-proyecto). If Engram is available, recall project `globalattendance` for decision history and verify it against the current checkout.

## Local setup and checks

- Run commands from the repo root: Next pins Turbopack's root to `process.cwd()`. Use `npm ci`; Docker builds with Node 22.
- For the full stack, copy `.env.example` to `.env`, set `POSTGRES_PASSWORD`, then run `docker compose up -d --build`. Compose starts PostGIS, waits for it, runs `migrate`, then starts `web`. The DB port is not published by default.
- For host-side development, point `DATABASE_URL` at a reachable PostGIS database, export it, then run `npm run migrate` and `npm run dev`. The migration script runs under plain Node and does not load `.env`.
- Before merging: `npm run typecheck`, `npm run build`, then rebuild Compose and smoke-test with `curl -fsS http://localhost:3000/api/health` (adjust for `PORT`). A 200 means the migration table is queryable, not that every checked-in migration ran. Rehearse schema changes on disposable volumes only: `docker compose down -v` deletes the DB and uploads.

## Browser tests

- Playwright does not start the app or seed the DB. Against a disposable dev stack, run `docker compose --profile dev run --rm seed`, install Chromium with `npx playwright install chromium`, then run `npm run e2e` or focus with `npm run e2e -- e2e/panel.spec.ts`. Set `BASE_URL` if not using `http://localhost:3000`.
- Keep the one-worker setup: tests share seeded state and can persist changes (the panel spec creates a real section). Reseeding overwrites selected fixtures, including the published card template, but does not clean up all test writes. See [dev access](docs/09-acceso-dev.md) for fixture accounts.

## Code paths and invariants

- One Next app serves both student and staff flows. `app/page.tsx` sends students to `/hoy`; `app/shell.tsx` filters staff navigation but is not an authorization boundary. Follow `lib/permisos.ts` for server-side checks, `app/api/auth/login/route.ts` for login, and `lib/sesion.ts` for DB-backed sessions.
- `app/secciones/` shows the form-to-server-action pattern, including a role check and transactional writes. Pages and actions may query the shared `pg` pool in `lib/db.ts` directly.
- Add schema changes as the next numbered SQL file in `db/migrations/`. The runner sorts filenames and records each in the same transaction as its SQL; it does not check file contents on rerun. Never edit an applied migration.
- Attendance dates follow `America/El_Salvador`, not the host date. See the Compose PostgreSQL settings and `lib/dia.ts` before changing day boundaries or reports.
- `prototype/` is visual reference only. See [development workflow](docs/08-desarrollo.md) for branch and merge conventions and [domain rules](docs/01-dominio.md) for expected behavior.
