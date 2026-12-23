# Ctrl+Hell — Ultimate Competitive Coding Platform

> **Enter the Hell. Master the Code.**

Ctrl+Hell is a production-oriented competitive programming platform, online compiler, and developer progression workspace built with Next.js 16 App Router, TypeScript, Tailwind CSS v4, Monaco Editor, Prisma + PostgreSQL, Redis + BullMQ, Auth.js v5, and isolated Docker code-execution sandboxes.

---

## Core Architecture

- **Web Server (`src/`):** Next.js 16 App Router, React 19, Tailwind CSS v4, Auth.js v5 (`src/lib/auth.ts`), Prisma ORM (`prisma/schema.prisma`), Redis rate limiting (`src/lib/rate-limit.ts`), SSE live streams, and server-side RBAC (`src/lib/rbac.ts`). **Contains zero Docker socket access and never executes untrusted code.**
- **Isolated Judge Worker (`worker/`):** Dedicated BullMQ consumer (`worker/index.ts`, `worker/sandbox.ts`, `worker/judge.ts`) executing submitted code inside ephemeral `ctrlhell-judge-sandbox:latest` containers (`docker/judge/`).
- **PostgreSQL 16 + Redis 7:** Persistent store for problems, test cases, submissions, roadmaps, contests, ratings, discussions, notifications, and audit logs (`postgres:16-alpine`), paired with BullMQ queues, SSE Pub/Sub, and rate-limit buckets (`redis:7-alpine`).

---

## Supported Execution Languages

Every language executes real code inside isolated containers (`src/lib/languages.ts`):

- **C** (`gcc`, C17)
- **C++17 / C++20 / C++23** (`g++` 13)
- **Python 3** (`python3`)
- **Java 21** (`javac` + `java`)
- **JavaScript** (`node`)
- **TypeScript** (`tsc` + `node`)
- **Go** (`go build` with pre-warmed `/opt/gocache`)
- **Rust** (`rustc`)

---

## Local Setup Instructions

### Prerequisites
- **Node.js** `20+` (tested with Node `22`)
- **Docker** & **Docker Compose** (daemon running for PostgreSQL, Redis, and sandbox containers)

### 1. Configure Environment Variables
```bash
cp .env.example .env
```
Generate a cryptographic `AUTH_SECRET` (`openssl rand -base64 32`) and set it in `.env`. Optionally configure `AUTH_GOOGLE_*`, `AUTH_GITHUB_*`, or an AI API key (`OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, or `GEMINI_API_KEY`) for **HellBot**.

### 2. Install Dependencies & Start Backing Services
```bash
npm install
docker compose up -d
```

### 3. Build the Hardened Judge Sandbox Image
```bash
docker build -t ctrlhell-judge-sandbox:latest docker/judge
```

### 4. Apply Database Schema & Seed Data
This applies all Prisma migrations and seeds:
- 8 **Hell Rank** tiers (`Rookie` → `Final Boss`)
- 8 **Achievements**
- Optional administrator account (set a unique `SEED_ADMIN_PASSWORD` of at least 16 characters; otherwise local seeding skips the administrator)
- 105 original tested DSA problems across 21 topics
- 8 structured **Study Roadmaps**
- 3 timed contests & baseline announcement

```bash
npx prisma migrate deploy
npx prisma db seed
```

For admin/e2e tests, configure the same explicit seed administrator credentials. Production seeding requires privately supplied hidden cases; see [DEPLOYMENT.md](DEPLOYMENT.md). Existing public seed tests are demo data, not private contest material.

### 5. Run Web App + BullMQ Judge Worker
Open two terminals (or run worker in background):
```bash
# Terminal 1 — Isolated BullMQ Worker
npm run worker

# Terminal 2 — Next.js App
npm run dev
```
Visit `http://localhost:3000`. Check live health at `GET /api/health`.

---

## Testing & Verification Commands

```bash
# TypeScript static typecheck
npm run typecheck

# ESLint check
npm run lint

# Production bundle build
npm run build

# Unit + Integration suite (requires running Postgres, Redis & Docker judge image)
npm test

# End-to-End Playwright browser suite (automatically boots server if needed; run worker alongside)
npm run test:e2e

# Re-validate all 105 problem reference solutions inside Docker
npx tsx scripts/validate-problems.ts
```

---

## Useful Documentation
- [PROJECT_PLAN.md](./PROJECT_PLAN.md) — Architectural design and phase-by-phase build log
- [SECURITY.md](./SECURITY.md) — Threat model, container isolation controls, and auth/RBAC guarantees
- [DEPLOYMENT.md](./DEPLOYMENT.md) — Production topology, Docker Compose deployment, and scaling notes
- [VERIFICATION_REPORT.md](./VERIFICATION_REPORT.md) — Verified test results and honest limitations / external requirements
