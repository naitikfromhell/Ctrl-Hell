# PROJECT_PLAN.md — Ctrl+Hell Competitive Coding Platform

> **Enter the Hell. Master the Code.**

This document defines the complete system architecture, technology decisions, development phases, dependencies, verification criteria, completed tasks, and pending features for **Ctrl+Hell**.

---

## 1. Platform Overview & Design Philosophy

**Ctrl+Hell** is a production-oriented competitive programming and developer mastery platform inspired by LeetCode, HackerRank, Codeforces, and VS Code, built with a completely original visual identity, problem library, progression system (**Hell Rank**), and AI coding mentor (**HellBot**).

### Core Identity
- **Name:** Ctrl+Hell
- **Tagline:** Enter the Hell. Master the Code.
- **Visual System:**
  - **Dark Mode (Default):** Obsidian Black (`#070709` / `#0D0E12`), Crimson Red primary accent (`#E11D48`), Electric Orange secondary accent (`#F97316`), crisp 1px hairlines (`#1E2028`), high-contrast monospace & geometric sans typography.
  - **Light Mode:** High-contrast Alabaster/Graphite surface (`#F7F8FA` / `#FFFFFF`), deep Obsidian ink (`#0B0D12`), Crimson (`#C8102E`) and Burnt Electric Orange (`#EA580C`) accents.
  - **Logo:** Original chamfered keyboard `Ctrl` keycap + terminal command prompt (`>_`) / precision angular glyph.
  - **Principles:** Minimalist, fast, keyboard-first, zero fake metrics, zero clutter, responsive across desktop, tablet, and mobile.

---

## 2. System Architecture

```text
┌─────────────────────────────────────────────────────────────────────────┐
│                          Client (Browser / PWA)                         │
│   Next.js App Router + Tailwind CSS + Monaco Editor (Phase 2) + SSE     │
└───────────────────────────────┬─────────────────────────────────────────┘
                                │ HTTPS / Cookie Session / SSE
┌───────────────────────────────▼─────────────────────────────────────────┐
│                     Next.js 16 Application Server                       │
│  - proxy.ts (Route Auth Guard, Security Headers, Rate-Limit Hooks)      │
│  - Auth.js v5 (Credentials + Google/GitHub OAuth, JWT + PrismaAdapter)  │
│  - REST/Route Handlers + Server Actions + Zod Validation + RBAC         │
│  - HellBot AI Provider Proxy (Phase 6, server-side only)                │
│  - NO Docker Socket, NO local untrusted code execution                  │
└───────────┬───────────────────────────────┬─────────────────────────────┘
            │ Prisma ORM                    │ Redis / BullMQ + Rate Limit
┌───────────▼───────────┐       ┌───────────▼─────────────────────────────┐
│   PostgreSQL 16       │       │              Redis 7                    │
│   - Users & Auth      │       │  - BullMQ Submission / Run Queues       │
│   - Problems & Cases  │       │  - Pub/Sub for SSE Live Judge Verdicts  │
│   - Submissions       │       │  - Sliding-Window API Rate Limiting     │
│   - Contests & Ranks  │       │  - Leaderboard & Streak Caches          │
└───────────────────────┘       └───────────┬─────────────────────────────┘
                                            │ Job Consumption
                                ┌───────────▼─────────────────────────────┐
                                │     Isolated Judge Worker Service       │
                                │  - Separate process / dedicated host    │
                                │  - Ephemeral Docker sandboxes (--rm)    │
                                │  - --network=none, --read-only, tmpfs   │
                                │  - Non-root user, seccomp, cap-drop ALL │
                                │  - CPU, RAM, PIDs, wall-clock & output  │
                                │    limits for C, C++, Py, Java, JS, TS, │
                                │    Go, and Rust                         │
                                └─────────────────────────────────────────┘
```

### Technology Stack & Justification

| Layer | Choice | Justification |
|---|---|---|
| **Framework** | Next.js 16 (App Router) + TypeScript | Full-stack SSR/RSC, Route Handlers, `proxy.ts` Node.js middleware, built-in streaming/SSE support. |
| **Styling** | Tailwind CSS v4 + CSS Design Tokens | Zero-runtime CSS variables for deterministic Light/Dark mode and high-contrast developer UI. |
| **Database & ORM** | PostgreSQL 16 + Prisma 6 (`@prisma/client`) | Strict relational integrity, indexed queries, migrations, full compatibility with `@auth/prisma-adapter`. |
| **Authentication** | Auth.js v5 (`next-auth@5.0.0-beta.32`) | Email/password (`Credentials` with `node:crypto` `scrypt`) + Google & GitHub OAuth where configured; secure HTTP-only cookies, CSRF protection. |
| **Queue & Cache** | Redis 7 + `ioredis` + BullMQ (Phase 2) | Reliable async judging, concurrency control, pub/sub for live SSE verdict streaming, distributed rate limiting. |
| **Code Editor** | Monaco Editor (Phase 2) | VS Code-grade editing, multi-file buffers, diagnostics, themes, shortcuts. |
| **Sandbox Judge** | Isolated Worker + Docker (`seccomp`, cgroups, `--network=none`) (Phase 2) | Never executes untrusted code on the web server; isolates compilers/runtimes per submission. |
| **Testing** | Vitest + Testing Library + Playwright / Browser Subagent | Covers unit logic, API/DB integration, security boundaries, and real browser workflows. |

---

## 3. Security Architecture Summary

1. **Authentication & Sessions:** Password hashing with cryptographic random 16-byte salt + Node.js `scrypt` + `timingSafeEqual`. Auth.js v5 secure HTTP-only cookies (`SameSite=Lax`, `Secure` in production).
2. **RBAC & Privacy:** Server-side role enforcement (`USER`, `MODERATOR`, `ADMIN`). Private profiles cannot be viewed by unauthorized visitors. Hidden test cases and official reference solutions are strictly segregated and excluded from public DTOs/APIs.
3. **Input Validation & Injection Prevention:** Strict Zod schemas on all API endpoints and server actions; Prisma parameterized queries; CSP and security headers (`X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`).
4. **Rate Limiting & Abuse Prevention:** Redis-backed sliding-window rate limiters (with safe in-memory fallback only if Redis is transiently unreachable during local dev) protecting auth endpoints, submissions, and AI calls.
5. **Code Execution Isolation (Phase 2):** Dedicated worker process spawns ephemeral containers with `--network=none`, `--cap-drop=ALL`, `--security-opt=no-new-privileges`, custom `seccomp` profile, `--read-only` rootfs with bounded `tmpfs`, `--pids-limit`, memory/swap caps, CPU quota, wall-clock watchdog, and strict stdout/stderr truncation.

---

## 4. Phased Development Roadmap & Dependencies

### Phase 1: Architecture, Database, Authentication & Original Design System
- **Status:** `COMPLETED (Verified)`
- **Dependencies:** Node.js 24+, Docker (PostgreSQL 16 + Redis 7)
- **Scope & Tasks:**
  - [x] Initialize Next.js 16 + TypeScript + Tailwind CSS v4 project structure (`next.config.ts`, `tsconfig.json`, `eslint.config.mjs`, `postcss.config.mjs`)
  - [x] Configure Docker Compose (`postgres:16-alpine`, `redis:7-alpine`) & `.env.example`
  - [x] Design comprehensive Prisma schema (`User`, `Account`, `Session`, `VerificationToken`, `UserPreferences`, `Problem`, `ProblemStarterCode`, `TestCase`, `Submission`, `SubmissionTestResult`, `UserProblemProgress`, `UserNote`, `HellRankDefinition`, `Achievement`, `UserAchievement`, `DailyChallenge`, `WeeklyMission`, `UserMissionProgress`, `StudyRoadmap`, `RoadmapItem`, `UserRoadmapEnrollment`, `Contest`, `ContestProblem`, `ContestParticipant`, `Discussion`, `ProblemPlaylist`, `Notification`, `Announcement`, `AuditLog`) + initial migration (`20261223091057_init`) + idempotent seed (`prisma/seed.ts`)
  - [x] Implement structured logger (`src/lib/logger.ts`), PostgreSQL + Redis clients (`src/lib/prisma.ts`, `src/lib/redis.ts`), Redis-backed rate limiter (`src/lib/rate-limit.ts`), `/api/health` endpoint
  - [x] Implement Auth.js v5 (`src/lib/auth.ts`, `src/lib/auth.config.ts`) supporting Credentials (Email/Username + scrypt password) + conditional Google & GitHub OAuth when configured
  - [x] Implement `src/proxy.ts` for authenticated route protection & security headers (`X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`) + RBAC helpers (`src/lib/rbac.ts`, `src/lib/rbac-policy.ts`) + `/api/admin/health`
  - [x] Implement original **Ctrl+Hell** Design System (Obsidian/Crimson/Orange theme tokens, SSR-safe Light/Dark mode switcher, original SVG keyboard+terminal logo, `Button`, `Badge`, `Card`, `Input`, `Textarea`, `Select`, `Switch`, `Tabs`, `Keycap`, `TerminalWindow`, `CodeBlock`, `Skeleton`, `Navbar`, `Footer`, `ToastProvider`)
  - [x] Build working Phase 1 pages: Landing (`/`), Sign In (`/login`), Register (`/register`), Design System Showcase (`/design-system`), Account Settings (`/settings`), Public/Private User Profile (`/u/[username]`), and custom `not-found.tsx` / `error.tsx` boundaries
  - [x] Write & run unit (`tests/unit/*`), integration (`tests/integration/*`), and Playwright browser E2E (`tests/e2e/phase1.spec.ts`) tests across desktop & mobile viewports

### Phase 2: Multi-Language Editor, Real Docker Execution, Submission Queues & Security
- **Status:** `COMPLETED (Verified)`
- **Dependencies:** Phase 1
- **Scope & Tasks:**
  - [x] Build hardened Docker judge image (`docker/judge/Dockerfile`, `docker/judge/ctrlhell-exec.py`) & custom `seccomp` profile (`docker/judge/seccomp-judge.json`) supporting C, C++ (17/20/23), Python, Java, JavaScript, TypeScript, Go, and Rust
  - [x] Implement isolated BullMQ execution worker (`worker/index.ts`, `worker/sandbox.ts`) with `--network=none`, `--read-only`, `--cap-drop=ALL`, `--security-opt=no-new-privileges:true`, `--pids-limit=64`, `--memory=256m`, `--cpus=1`, non-root UID `10001`, wall-clock watchdog, and 64KB output truncation
  - [x] Implement Compiler API & live SSE streaming (`POST /api/compiler/run`, `GET /api/compiler/stream/[jobId]`, `GET /api/compiler/status/[jobId]`) backed by Redis rate limiting, BullMQ, and Redis Pub/Sub
  - [x] Build Monaco Editor multi-file IDE (`/compiler`, `src/components/compiler/CompilerWorkspace.tsx`) with custom Obsidian/Alabaster themes, font size controls, auto-save, multi-file tabs, custom stdin, line-numbered compiler diagnostics, execution time & peak memory telemetry, download, format, reset/restore, fullscreen, and keyboard shortcuts
  - [x] Verify all 10 language configs, multi-file C++, compilation diagnostics, TLE, MLE, non-root/read-only/network-disabled security boundaries, and live Playwright browser E2E execution

### Phase 3: Problem Library, Test Cases, Online Judge & Progress Tracking
- **Status:** `COMPLETED (Verified)`
- **Dependencies:** Phase 2
- **Scope & Tasks:**
  - [x] Authored 105 original coding problems across all 21 required DSA topics (`prisma/problems/batch1..5.ts`), each with statements, I/O format, examples, constraints, 2–3 progressive hints, editorial, complexity, reference solution, 10-language starter code (`prisma/problems/starter-gen.ts`), and 6–7 public + hidden test cases
  - [x] Validated 105/105 problems (100% of examples, public cases, and hidden edge cases) inside `ctrlhell-judge-sandbox:latest` via `scripts/validate-problems.ts` and seeded PostgreSQL idempotently (`prisma/seed.ts`)
  - [x] Implemented batch compile-once Docker judging (`docker/judge/ctrlhell-exec.py`, `worker/sandbox.ts`, `worker/judge.ts`) supporting `ACCEPTED`, `WRONG_ANSWER`, `TIME_LIMIT_EXCEEDED`, `MEMORY_LIMIT_EXCEEDED`, `COMPILATION_ERROR`, `RUNTIME_ERROR`, `OUTPUT_LIMIT_EXCEEDED`, and `INTERNAL_JUDGE_ERROR` with atomic `UserProblemProgress` tracking
  - [x] Implemented API routes with strict hidden test case & reference solution protection (`GET /api/problems`, `GET /api/problems/[slug]`, `GET /api/problems/[slug]/editorial`, `POST /api/problems/[slug]/bookmark`, `PUT /api/problems/[slug]/draft`, `POST /api/problems/[slug]/run`, `GET /api/problems/run/stream/[jobId]`, `POST /api/problems/[slug]/submit`, `GET /api/submissions/[id]`, `GET /api/submissions/[id]/stream`)
  - [x] Built `/problems` catalog (search, topic/difficulty/status/bookmark filters, pagination, recommendations, random picker) and `/problems/[slug]` split-pane Monaco solver IDE with progressive hints, locked-until-solved reference solution, and live SSE verdict results

### Phase 4: User Profiles, Developer Dashboard, Study Roadmaps & Hell Rank Gamification
- **Status:** `COMPLETED (Verified)`
- **Dependencies:** Phase 3
- **Scope & Tasks:**
  - [x] Rich user profile analytics (`src/lib/analytics.ts`, `src/app/u/[username]/page.tsx`, `src/components/profile/ActivityHeatmap.tsx`): Easy/Medium/Hard breakdown, acceptance rate, daily & longest streaks, topic-wise mastery, 365-day activity heatmap, language statistics, achievements, and rating history
  - [x] Hell Rank progression engine (`src/lib/gamification.ts`) across all 8 ranks (`Rookie` through `Final Boss`) with atomic anti-XP-farming idempotency wired into `worker/judge.ts`
  - [x] Real database-backed Daily Challenges & Weekly Missions (`src/lib/challenges.ts`) and live Global Leaderboard (`src/app/leaderboard/page.tsx`, `GET /api/leaderboard`)
  - [x] Seeded all 8 structured Study Roadmaps (`prisma/roadmaps-seed.ts`, `prisma/seed.ts`) with ordered lessons, coding problems, enrollment, lesson toggles, and automatic problem progress tracking (`src/app/roadmaps/page.tsx`, `src/app/roadmaps/[slug]/page.tsx`, `/api/roadmaps/*`)
  - [x] Built minimalist personal Developer Dashboard (`src/app/dashboard/page.tsx`, `GET /api/dashboard`) plus Focus Mode & Interview Simulation Mode (`src/components/problems/ProblemWorkspace.tsx`)

### Phase 5: Competitive Programming Contests, Community & Admin Panel
- **Status:** `COMPLETED (Verified)`
- **Dependencies:** Phase 4
- **Scope & Tasks:**
  - [x] Timed contests, registration, scheduled start/end visibility guards, live contest leaderboard, atomic server-side ICPC penalty scoring in `worker/judge.ts`, idempotent Elo/Codeforces-calibrated rating engine (`src/lib/contests.ts`), duplicate normalized-code integrity flagging, and post-contest upsolving (`src/app/contests/page.tsx`, `src/app/contests/[slug]/page.tsx`, `src/components/contests/ContestArenaClient.tsx`)
  - [x] Community discussions with threaded replies, solution snippet sharing & single-vote protection (`DiscussionVote`), personal problem notes (`UserNote`), public/private Problem Playlists (`ProblemPlaylist`, `/playlists`, `/playlists/[id]`), Global Search modal (`Cmd/Ctrl+K`, `/api/search`), Notification Center (`/api/notifications`, rank-up/achievement/contest triggers), Custom Problem authoring (`/problems/custom`), active Announcement banner, and in-app Practice Reminders (`evaluatePracticeReminder`)
  - [x] RBAC-protected Admin Panel (`/admin`, `/api/admin/*`) enforcing `UserRole.ADMIN` with `AuditLog` tracking across Platform Health & BullMQ queue monitoring, Problem CRUD + publish toggles + live BullMQ/Docker reference validation, Contest CRUD + rating finalization, Flagged submission clear/disqualify review, User role/ban management, and Announcement management

### Phase 6: HellBot AI Coding Assistant
- **Status:** `COMPLETED (Verified)`
- **Dependencies:** Phase 5
- **Scope & Tasks:**
  - [x] Server-side AI provider abstraction (`src/lib/hellbot/provider.ts`, `src/lib/hellbot/prompts.ts`, `src/lib/hellbot/types.ts`) supporting `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, and `GEMINI_API_KEY` (configurable via `HELLBOT_PROVIDER` & model env overrides) with strict zero-fabrication unavailability handling (`HellBotUnconfiguredError` / HTTP `503`)
  - [x] Prompt builder and Zod-validated API routes (`GET /api/hellbot/status`, `POST /api/hellbot/assist` via `src/lib/validators/hellbot.ts`) with authentication, Redis rate limiting (`20` req / `5m`), and strict redaction of hidden test cases and official reference solutions
  - [x] Embedded `HellBotPanel` (`src/components/hellbot/HellBotPanel.tsx`) inside both Problem Solver IDE (`src/components/problems/ProblemWorkspace.tsx`, disabled during live contest mode) and Multi-Language Compiler (`src/components/compiler/CompilerWorkspace.tsx`) supporting compilation/runtime error analysis, bug detection, progressive L1–L3 hints, line-by-line explanations, optimization suggestions, complexity analysis, edge test generation, failed public test explanation, interview coaching, and English / Hinglish modes

### Phase 7: Comprehensive Testing, Optimization & Deployment Preparation
- **Status:** `COMPLETED (Verified)`
- **Dependencies:** Phase 6
- **Scope & Tasks:**
  - [x] Added composite database indexes (`Problem` `[isCustom, authorId]` and `[isPublished, isCustom, difficulty]`) via Prisma migration `20261223102845_phase7_query_indexes`, updated live platform health & status probes (`src/app/api/health/route.ts`, `src/app/page.tsx`, `src/components/layout/Footer.tsx`)
  - [x] Created hardened production Dockerfiles & orchestration (`docker/web/Dockerfile` with zero Docker socket/CLI access, `docker/worker/Dockerfile`, `docker-compose.prod.yml`, `.dockerignore`)
  - [x] Added security, sandbox-boundary & edge-case tests (`tests/integration/security-edge.test.ts`, `tests/e2e/phase7.spec.ts`) verifying env secret isolation, `OUTPUT_LIMIT_EXCEEDED`, malformed stdin handling, hidden case redaction, 401/403 RBAC across all admin API routes, and custom problem execution
  - [x] Authored complete documentation: `README.md`, `SECURITY.md`, `DEPLOYMENT.md`, and `VERIFICATION_REPORT.md` (with honest external dependency notes)

---

## 5. Completed Tasks Log

### Phase 1 (Completed & Verified)
- Created `PROJECT_PLAN.md` defining system architecture, security baseline, technology stack, and 7-phase roadmap.
- Initialized Next.js 16.5.3 + TypeScript + Tailwind CSS v4 + Vitest + Playwright toolchain.
- Configured Docker Compose for `postgres:16-alpine` and `redis:7-alpine`, applied initial Prisma migration (`20261223091057_init`), and seeded 8 Hell Rank tiers, 8 Achievements, and baseline admin account.
- Implemented Auth.js v5 (`next-auth@5.0.0-beta.32`) with scrypt password hashing (`src/lib/password.ts`), email/username login, registration (`POST /api/auth/register`), conditional Google/GitHub OAuth, `src/proxy.ts` route protection & security headers, Redis-backed rate limiting (`src/lib/rate-limit.ts`), and server-side RBAC (`src/lib/rbac.ts`).
- Built original **Ctrl+Hell** design system (`src/app/globals.css`, `CtrlHellLogo`, Light/Dark `ThemeProvider`, `Navbar`, `Footer`, UI primitives) and working pages (`/`, `/design-system`, `/login`, `/register`, `/settings`, `/u/[username]`, `/api/health`, `/api/profile`, `/api/profile/password`, `/api/users/[username]`, `/api/admin/health`).
- Verified all checks after final edits: `tsc --noEmit`, `eslint .`, `next build`, 13/13 Vitest unit & integration tests, and 4/4 Playwright Chromium E2E tests (desktop & mobile 390x844).

### Phase 2 (Completed & Verified)
- Built hardened Docker sandbox image `ctrlhell-judge-sandbox:latest` (`docker/judge/Dockerfile`, `docker/judge/ctrlhell-exec.py`, `docker/judge/seccomp-judge.json`) with GCC/G++ 13, Python 3.12, OpenJDK 21, Node.js + TypeScript, Go (pre-warmed stdlib cache), and Rust running as unprivileged user `10001:10001`.
- Implemented BullMQ worker (`worker/index.ts`, `worker/sandbox.ts`) executing untrusted code via `docker run -i --rm` with `--network=none`, `--read-only`, `--cap-drop=ALL`, `--security-opt=no-new-privileges:true`, custom seccomp, `--pids-limit=64`, `--memory=256m`, `--cpus=1`, wall-clock watchdog, and GNU `time` peak RSS measurement.
- Implemented rate-limited `POST /api/compiler/run`, `GET /api/compiler/stream/[jobId]` (SSE via Redis Pub/Sub), and `GET /api/compiler/status/[jobId]`.
- Built `/compiler` (`src/components/compiler/CompilerWorkspace.tsx`) using Monaco Editor with custom `ctrlhell-obsidian` / `ctrlhell-alabaster` themes, multi-file tabs, auto-save, line-numbered diagnostics, custom stdin, formatting, download, reset/restore, fullscreen, and shortcuts (`Ctrl/Cmd+Enter`, `Ctrl/Cmd+Shift+F`).
- Verified `tsc --noEmit`, `eslint .`, `next build`, 7/7 Vitest files (31/31 tests including all 10 language configs and security/resource limit tests), and 5/5 Playwright E2E tests.

### Phase 3 (Completed & Verified)
- Authored 105 original tested problems across all 21 required DSA topics (`prisma/problems/`), generated 10-language starter code, verified 105/105 inside Docker (`scripts/validate-problems.ts`), and seeded PostgreSQL (`npx prisma db seed`).
- Extended `docker/judge/ctrlhell-exec.py` & `worker/judge.ts` for batch compile-once multi-case judging with in-memory stdin injection and host-side output comparison, strictly redacting hidden test case outputs.
- Built `/problems` catalog and `/problems/[slug]` split-pane Monaco solver IDE with public/custom runs, async official submissions over BullMQ + SSE, submission history, bookmarks, progressive hints, and locked-until-solved reference solutions.
- Verified `tsc --noEmit`, `eslint .`, `next build`, 9/9 Vitest files (37/37 tests including concurrent judging, WA, CE, TLE, and hidden case/reference solution protection), and 6/6 Playwright E2E tests.

### Phase 4 (Completed & Verified)
- Implemented `src/lib/gamification.ts` (`applyAcceptedGamification`, `computeNextStreak`, `toUtcDateOnly`) enforcing idempotent first-solve XP rewards, Hell Rank upgrades across 8 tiers, streak updates, mission/challenge rewards, and achievement unlocks inside the worker's atomic transaction (`worker/judge.ts`).
- Implemented real PostgreSQL analytics, daily/weekly challenge generators, roadmap progress aggregation, and leaderboard queries (`src/lib/analytics.ts`, `src/lib/challenges.ts`).
- Seeded all 8 Study Roadmaps (`prisma/roadmaps-seed.ts`, `prisma/seed.ts`) and built API endpoints (`src/app/api/dashboard/route.ts`, `src/app/api/leaderboard/route.ts`, `src/app/api/roadmaps/route.ts`, `src/app/api/roadmaps/[slug]/enroll/route.ts`, `src/app/api/roadmaps/[slug]/items/[itemId]/toggle/route.ts`).
- Built `/dashboard`, `/roadmaps`, `/roadmaps/[slug]`, `/leaderboard`, enhanced `/u/[username]` with `ActivityHeatmap`, Focus Mode + Interview Simulation Mode in `ProblemWorkspace`, and updated `Navbar`/`Footer`/home links.
- Verified `tsc --noEmit`, `eslint .`, `next build`, 11/11 Vitest files (40/40 unit & integration tests), and 7/7 Playwright Chromium E2E tests (including `tests/e2e/phase4.spec.ts` on desktop and mobile `390x844`).

### Phase 5 (Completed & Verified)
- Applied migration `20261223101303_phase5_contests_community_votes` (`Contest.ratingProcessedAt`, `DiscussionVote`) and seeded 3 contests (`ctrl-hell-round-0-genesis`, `ctrl-hell-weekly-blitz-1`, `ctrl-hell-inferno-open`) + initial active announcement (`prisma/contests-seed.ts`, `prisma/seed.ts`).
- Built `src/lib/contests.ts` (`getContestPhase`, `normalizeCodeFingerprint`, `checkContestSubmissionIntegrity`, `recalculateContestStandings`, `computeEloContestRatings`, `finalizeContestRatings`), `src/lib/notifications.ts`, and wired atomic contest standing recalculation into `worker/judge.ts` and notification triggers into `src/lib/gamification.ts`.
- Built Contest, Discussion, Notes, Playlist, Search, Notification, Announcement, Custom Problem, and RBAC Admin APIs (`src/app/api/contests/*`, `src/app/api/discussions/*`, `src/app/api/notes/*`, `src/app/api/playlists/*`, `src/app/api/search`, `src/app/api/notifications`, `src/app/api/announcements`, `src/app/api/problems/custom`, `src/app/api/admin/*`).
- Built `/contests`, `/contests/[slug]`, `/playlists`, `/playlists/[id]`, `/problems/custom`, `/admin`, `GlobalSearchModal`, `NotificationBell`, `AnnouncementStrip`, and IDE `Discussions`/`Notes`/`SaveToPlaylistMenu`/`CONTEST MODE`.
- Verified `tsc --noEmit`, `eslint .` (0 errors, 0 warnings), `next build`, 13/13 Vitest files (44/44 unit & integration tests), and 8/8 Playwright Chromium E2E tests (`11.4s`) covering Phases 1–5 on desktop and mobile (`390x844`).

### Phase 6 (Completed & Verified)
- Built server-side HellBot AI integration (`src/lib/hellbot/types.ts`, `src/lib/hellbot/prompts.ts`, `src/lib/hellbot/provider.ts`) supporting OpenAI, Anthropic, and Google Gemini via configurable server-side environment variables while explicitly returning unavailable status when unconfigured (never fabricating AI replies).
- Implemented `GET /api/hellbot/status` and authenticated, rate-limited `POST /api/hellbot/assist` (`src/lib/validators/hellbot.ts`), grounding prompts in public problem descriptions, public sample cases, source code, and diagnostics without leaking hidden cases or reference solutions.
- Built `src/components/hellbot/HellBotPanel.tsx` and integrated it into `ProblemWorkspace` (respecting live contest isolation) and `CompilerWorkspace`, supporting all 10 mentoring modes plus English and Hinglish responses.
- Verified `tsc --noEmit`, `eslint .`, `next build`, 15/15 Vitest files (51/51 tests including `tests/unit/hellbot.test.ts` and `tests/integration/hellbot.test.ts`), and 9/9 Playwright Chromium E2E tests (`13.0s` including `tests/e2e/phase6.spec.ts` on desktop and mobile `390x844`).

### Phase 7 (Completed & Verified)
- Audited query indexes and applied migration `20261223102845_phase7_query_indexes`; updated `/api/health` (`phase: 7`), home roadmap matrix, and footer descriptors.
- Built production deployment artifacts (`docker/web/Dockerfile`, `docker/worker/Dockerfile`, `docker-compose.prod.yml`, `.dockerignore`) keeping Web Server completely decoupled from Docker socket access.
- Added `tests/integration/security-edge.test.ts` and `tests/e2e/phase7.spec.ts` verifying sandbox secret isolation, `OUTPUT_LIMIT_EXCEEDED`, malformed stdin, hidden case redaction, custom problem judging, and `401`/`403` enforcement across all Admin API routes.
- Delivered `README.md`, `SECURITY.md`, `DEPLOYMENT.md`, and `VERIFICATION_REPORT.md`.
- Verified `tsc --noEmit`, `eslint .`, `next build`, 16/16 Vitest files (55/55 tests), and 10/10 Playwright Chromium E2E tests (`13.8s`).

---

## 6. Pending Features Tracker

- All 7 planned platform phases are complete and verified. See `VERIFICATION_REPORT.md` Section 3 for optional external service integrations (LLM keys, OAuth credentials, transactional SMTP, and multi-node Firecracker/Kata judge hosting for large-scale public production).
