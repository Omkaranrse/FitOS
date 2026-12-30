# FitOS — Milestone 4 Backend & PostgreSQL Setup

FitOS supports **local preview mode** out of the box and upgrades cleanly to **PostgreSQL + Prisma + Auth.js v5** when environment variables are configured.

## 1. Environment Variables

Copy `.env.example` to `.env.local` (never commit real secrets):

```bash
cp .env.example .env.local
```

Generate a strong `AUTH_SECRET`:

```bash
openssl rand -base64 32
```

Set:
- `DATABASE_URL` — PostgreSQL connection string
- `AUTH_SECRET` — generated 32-byte base64 secret
- `AUTH_URL` — `http://localhost:3000` (or your HTTPS production URL)

## 2. Database Migration & Food Catalog Seed

Apply the initial migration (non-destructive):

```bash
npm run db:generate
npm run db:migrate
```

Seed the public 114-item food catalog (idempotent — safe to run repeatedly, preserves `isVerified: false`, never touches `CustomFood`):

```bash
npm run db:seed
```

## 3. Local PostgreSQL via Docker (optional)

```bash
docker run --name fitos-pg -e POSTGRES_USER=fitos_user -e POSTGRES_PASSWORD=fitos_dev_pw -e POSTGRES_DB=fitos -p 5432:5432 -d postgres:16
```

## 4. Backup, Restore & Migration Recovery

- **Backup**: `pg_dump "$DATABASE_URL" > fitos-backup.sql`
- **Restore**: `psql "$DATABASE_URL" < fitos-backup.sql`
- **LocalStorage migration**: After signing in via `/login` or `/register`, open `/migrate`. Download the JSON backup first, then confirm migration. Your original browser `localStorage` data is **never deleted automatically** and retries are strictly idempotent via `migrationKey`.
