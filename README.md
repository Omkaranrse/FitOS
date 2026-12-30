<div align="center">

# FITOS

**Minimalist, Deterministic AI Health & Wellness Operating System**

Built with Next.js 16 · TypeScript · Tailwind CSS v4 · Prisma · Supabase PostgreSQL · Auth.js v5 · Groq API

![Strict Two-Colour UI](https://img.shields.io/badge/UI-%23000000%20%2F%20%23FFFFFF-000000?style=flat-square)
![Next.js 16](https://img.shields.io/badge/Next.js-16.5.3-000000?style=flat-square&logo=next.js&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-Strict-000000?style=flat-square&logo=typescript&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-6.19-000000?style=flat-square&logo=prisma&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Supabase-000000?style=flat-square&logo=postgresql&logoColor=white)

</div>

---

## Overview

**FitOS** is a full-stack personal health, nutrition, habit formation, and proactive AI wellness platform designed around one core architectural principle:

> **Deterministic math first. AI interpretation second.**
> Every calorie total, macro target, streak, weight projection, and action proposal is calculated deterministically from real PostgreSQL records. The LLM (`Groq`) only explains findings, never invents health metrics, and never mutates user records without explicit approval.

The interface follows a **strict two-colour design system** (`#FFFFFF` and `#000000` only) built with **Geist** typography, high-contrast outlines, and full responsive support across desktop, tablet, and mobile.

---

## Key Features

### Core Health Tracking
- **Personalized Onboarding (`/onboarding`)** — 7-step guided flow capturing body metrics, lifestyle, goals, schedule, allergies, and dietary preferences with deterministic Mifflin-St Jeor BMR/TDEE calculations and safe deficit floors.
- **Nutrition & Food Database (`/nutrition`)** — 114-item Indian-first food catalog (284 servings), alias search, serving conversions, custom foods, dietary warnings, and immutable meal nutrition snapshots.
- **Intelligent Meal Planner (`/meal-planner`)** — 24 Indian-first and international recipes, allergy/preference-aware plan generation, swaps, unit-safe grocery aggregation (`g` vs `ml`), and atomic one-click meal logging.
- **Hydration, Body, Activity & Sleep** — Dedicated tracking routes (`/water`, `/body`, `/activity`, `/sleep`) with full CRUD and cloud persistence.

### Intelligence, Coaching & Forecasting
- **Health Intelligence Engine (`/`, `/progress`)** — Daily briefings, weekly period comparisons (unlogged days excluded, never treated as zero), and persisted insights.
- **Adaptive Goals & Habits (`/goals`, `/habits`)** — Goal CRUD anchored to profile targets, scheduled habits (`daily`, `weekdays`, `weekly_target`, `custom`), streaks, rest days, and explicit `not_recorded` vs `missed` semantics.
- **Predictive Analytics & What-If Simulator (`/predictions`)** — Capped OLS linear weight forecasting (`7d` / `30d` / `90d`) with horizon-widening uncertainty bands, nutrition/hydration trend analysis, and strictly hypothetical scenario sliders.
- **Unified Daily Plan (`/daily-plan`)** — Single view uniting top 3 priorities, planned meals, catalog suggestions, hydration, movement, habits, and recovery with recommendation feedback (`helpful` / `not_interested`).
- **Autonomous Assistant & Notifications (`/notifications`)** — Proactive triggers, deduplicated in-app alerts, and a **user-approved, idempotent action executor** (`log_water`, `create_habit`, `complete_habit_checkin`, `dismiss_recommendation`).
- **AI Health Coach (`/coach`)** — Multi-turn Groq-powered chat (`openai/gpt-oss-120b`) grounded in real user-scoped PostgreSQL context with full conversation history and deterministic fallback.

### Platform & Persistence
- **Dual Mode** — Local guest preview mode (`localStorage`) and authenticated PostgreSQL cloud sync with explicit migration (`/migrate`) and safe account switching.
- **Personal AI Memory (`/settings`)** — User-controlled explicit preferences, coaching tone, food dislikes, workout preferences, behavioral personalization toggle, and one-click clearing of inferred memory without touching health records.

---

## Architecture

```mermaid
flowchart TD
    UI["Next.js 16 App Router UI\n(Strict #FFFFFF / #000000 · Geist)"]
    API["Protected Route Handlers\n(requireApiAuth · Zod · Rate Limit)"]
    DOM["Deterministic Engines\n(Goal · Nutrition · Intelligence · Coaching · Predictions · Personalization · Assistant)"]
    DB["Supabase PostgreSQL\n(Prisma ORM · 7 migrations)"]
    AI["Groq API\n(openai/gpt-oss-120b · Server-Only)"]

    UI --> API
    API --> DOM
    DOM --> DB
    DOM -. "Optional explanation w/ fallback" .-> AI
```

---

## Project Structure

```text
FitOS/
├── prisma/
│   ├── schema.prisma                # PostgreSQL data model (22 models)
│   ├── migrations/                  # 7 sequential Prisma migrations (0001–0007)
│   └── seed.ts                      # Idempotent seeder (114 foods, 284 servings)
├── src/
│   ├── app/
│   │   ├── api/                     # Auth, meals, foods, tracking, meal-plans, intelligence,
│   │   │                            # goals, habits, coaching, predictions, personalization,
│   │   │                            # daily-plan, assistant, coach, health
│   │   ├── (pages)/                 # /, /daily-plan, /nutrition, /meal-planner, /water,
│   │   │                            # /body, /activity, /sleep, /habits, /goals, /predictions,
│   │   │                            # /progress, /notifications, /coach, /settings, /onboarding,
│   │   │                            # /login, /register, /migrate
│   │   ├── globals.css              # Strict two-colour design tokens
│   │   ├── error.tsx                # Route-level error boundary
│   │   ├── global-error.tsx         # Global error boundary
│   │   └── not-found.tsx            # 404 page
│   ├── components/
│   │   ├── layout/                  # AppShell, Sidebar, TopNav, nav-config
│   │   ├── shared/                  # GlassCard, ProgressRing, SectionHeader
│   │   └── ui/                      # Radix / shadcn monochrome primitives
│   ├── features/                    # Domain UI modules (nutrition, meal-planner, overview,
│   │                                # intelligence, coaching, predictions, personalization, assistant)
│   └── lib/
│       ├── ai/                      # Provider abstraction, Groq/OpenAI adapters, safety, prompts
│       ├── assistant/               # Proactive triggers, action validator, idempotent executor
│       ├── auth/                    # Auth.js v5 config, scrypt hashing, session guard, rate limiter
│       ├── coaching/                # Habit schedules, streaks, recommendations, weekly reviews
│       ├── intelligence/            # Daily & weekly deterministic health analysis
│       ├── observability/           # Secret-redacting structured logger
│       ├── personalization/         # Preference precedence, ranker, meal personalizer, planner
│       ├── predictions/             # Weight OLS forecast, confidence scorer, What-If simulator
│       └── prisma/                  # Singleton Prisma client
├── tests/                           # Node unit test suite (68 tests across 29 suites)
├── .github/workflows/ci.yml         # CI: prisma, tsc, eslint, tests, production build
└── .env.example                     # Safe environment variable template
```

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16.5.3 (App Router, Turbopack) |
| Language | TypeScript (strict mode) |
| Styling & UI | Tailwind CSS v4, Radix UI, Lucide React, Framer Motion, Geist font |
| Charts | Recharts |
| Forms & Validation | React Hook Form, Zod |
| Database & ORM | Supabase PostgreSQL, Prisma 6.19 |
| Authentication | Auth.js v5 (Credentials, `scrypt` salted hashes, JWT sessions) |
| AI Provider | Groq API (`openai/gpt-oss-120b`, OpenAI-compatible REST endpoint) |
| Testing | Node.js built-in test runner (`node:test`) |
| CI/CD | GitHub Actions, Vercel |

---

## Getting Started

### Prerequisites
- Node.js **20+**
- PostgreSQL database (recommended: [Supabase](https://supabase.com/) IPv4 Session Pooler URI)
- Optional: [Groq API key](https://console.groq.com/) (free tier supported) for live AI explanations

### Installation

```bash
git clone https://github.com/<your-username>/<your-repo>.git
cd FitOS
npm install
cp .env.example .env.local
```

Configure `.env.local` using `.env.example` as reference:

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | Yes | PostgreSQL connection string (use Supabase IPv4 **Session Pooler**, port `5432`, `sslmode=require`) |
| `AUTH_SECRET` | Yes | Random secret generated with `openssl rand -base64 32` |
| `AUTH_URL` | Production | Canonical HTTPS URL (e.g., `https://fitos.vercel.app`) |
| `AUTH_TRUST_HOST` | Production | Set to `true` behind HTTPS / Vercel |
| `AI_PROVIDER` | Yes | `groq` (default) or `openai` |
| `GROQ_API_KEY` | For live AI | Server-only API key (never prefix with `NEXT_PUBLIC_`) |
| `GROQ_MODEL` | For live AI | Active Groq model ID (e.g., `openai/gpt-oss-120b`) |

### Database Setup & Seed

```bash
npx prisma generate
npx prisma migrate deploy
npm run db:seed
```

### Run Locally

```bash
npm run dev
```

Visit `http://localhost:3000`. Check operational health at `http://localhost:3000/api/health`.

---

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start Next.js development server |
| `npm run build` | Build production bundle (Turbopack) |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |
| `npm test` | Compile & run all unit tests (`68` tests across `29` suites) |
| `npx tsc --noEmit` | Strict TypeScript verification |
| `npx prisma validate` | Validate `prisma/schema.prisma` |
| `npx prisma migrate status` | Inspect migration status |
| `npx prisma migrate deploy` | Apply pending migrations safely (never destructive) |
| `npm run db:seed` | Seed 114 public foods & 284 servings idempotently |

---

## Deployment (Vercel + Supabase + Groq)

1. Push the repository to GitHub (confirm `.env.local` is ignored via `.gitignore`).
2. Import the project in **Vercel** and configure all required environment variables in **Production**.
3. Ensure `DATABASE_URL` uses the **Supabase IPv4 Session Pooler** URI (`port 5432`, `sslmode=require`).
4. Set `AUTH_URL` to your production HTTPS domain and `AUTH_TRUST_HOST=true`.
5. Deploy. After launch, verify:
   - `GET /api/health` → `200 OK` with `{ "status": "ok", "checks": { "database": "up", "authConfigured": true, "aiConfigured": true } }`
   - Unauthenticated access to private endpoints (e.g., `/api/profile`, `/api/goals`, `/api/assistant/briefing`) → `401`
6. **Rollback:** Revert to the previous green deployment in Vercel. Never run `prisma migrate reset` on production databases.

---

## Security & Privacy

- **Authentication & Isolation:** Auth.js v5 with salted `scrypt` password hashing. Every private API derives `userId` from the server session via `requireApiAuth()` and enforces ownership via `assertRecordOwner()`.
- **HTTP Hardening:** `next.config.ts` sets `HSTS`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy`.
- **Safe AI Execution:** Groq API keys stay strictly server-side. Proposed actions pass an explicit allowlist, Zod validation, and require explicit user confirmation before executing idempotently.
- **Secret Redaction:** `src/lib/observability/logger.ts` automatically redacts passwords, tokens, keys, cookies, and database URLs from structured server logs.
- **Health Disclaimer:** FitOS provides general wellness tracking and educational insights based on logged data. It is not a medical device and does not provide medical advice, diagnosis, or treatment.
- **Scaling Note:** In-memory rate limiting (`src/lib/auth/rate-limit.ts`) fits single-instance deployments; adopt Upstash Redis for distributed multi-instance rate limiting at scale.

---

## License

This project is private / portfolio software unless otherwise specified by the repository owner.
