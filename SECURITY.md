# Ctrl+Hell Security Architecture

This document describes the threat model and defense-in-depth controls implemented across **Ctrl+Hell**.

---

## 1. Untrusted Code Execution Isolation (`worker/` & `docker/judge/`)

Untrusted user programs **never** execute inside the Next.js application process or web container.

### Process & Host Separation
- `docker/web/Dockerfile` runs Next.js as non-root `ctrlhell` (`1001:1001`) with **no Docker CLI and no Docker socket** access.
- Only the separate BullMQ worker process (`worker/index.ts`, `worker/sandbox.ts`) spawns ephemeral containers via `docker run -i --rm`.

### Container Hardening Flags (`worker/sandbox.ts`)
Every sandbox invocation applies:
- `--network=none`: Complete network isolation (no outbound TCP/UDP, no metadata endpoint probes, no DNS).
- `--read-only`: Immutable container root filesystem.
- `--tmpfs /workspace:rw,exec,nosuid,nodev,size=64m` & `--tmpfs /tmp:rw,noexec,nosuid,nodev,size=16m`: Ephemeral size-bounded scratch directories wiped automatically when `--rm` exits.
- `--user 10001:10001`: Unprivileged container UID/GID (`runner`), enforced in `docker/judge/Dockerfile`.
- `--cap-drop=ALL` & `--security-opt no-new-privileges:true`: Zero Linux capabilities and privilege-escalation prevention.
- `--security-opt seccomp=docker/judge/seccomp-judge.json`: Blocks dangerous kernel syscalls (`ptrace`, `mount`, `unshare`, `setns`, `bpf`, `kexec_load`, `reboot`, etc.).
- `--pids-limit=64`: Fork-bomb protection.
- `--memory=<mb>m --memory-swap=<mb>m`: Strict memory ceiling enforced cleanly via cgroups without swap spillover.
- `--cpus=1`: CPU quota limiting.
- Host-side wall-clock timeout watchdog + `docker kill` cleanup guaranteeing infinite loops terminate cleanly (`TIME_LIMIT_EXCEEDED`).
- Output truncation caps (`OUTPUT_LIMIT_EXCEEDED`) inside `docker/judge/ctrlhell-exec.py` preventing log/memory exhaustion floods.
- **Zero host environment leakage:** Only minimal execution metadata (`GOCACHE`, `HOME`, language tool flags) is passed into the container; `DATABASE_URL`, `AUTH_SECRET`, `REDIS_URL`, and LLM API keys never exist inside the sandbox.

---

## 2. Authentication, Sessions & Access Control

- **Password Storage (`src/lib/password.ts`):** Node `crypto.scryptSync` with per-password random 16-byte salts (`N=16384, r=8, p=1`) and timing-safe comparison (`crypto.timingSafeEqual`).
- **Session Management (`src/lib/auth.ts`, `src/lib/auth.config.ts`):** Auth.js v5 JWT/session cookies with `isBanned` account enforcement evaluated per request (`src/proxy.ts` + `requireApiAuth`).
- **Server-Side RBAC (`src/lib/rbac.ts`, `src/lib/rbac-policy.ts`):**
  - Middleware (`src/proxy.ts`) guards protected routes (`/dashboard`, `/settings`, `/admin`) and checks `ADMIN` role on `/admin`.
  - Every `/api/admin/*` route independently verifies `await requireApiAuth(UserRole.ADMIN)` server-side (`401` unauthenticated, `403` insufficient privileges).
  - Administrative mutations record structured entries in the `AuditLog` table.
- **Security Headers (`next.config.ts`, `src/proxy.ts`):** Disables `X-Powered-By`, sets `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, and strict `Permissions-Policy`.

---

## 3. Data Privacy, Rate Limiting & Integrity

- **Hidden Test Case & Reference Solution Protection (`src/lib/problems-service.ts`, `worker/judge.ts`):**
  - Public problem endpoints only query `testCases` where `isPublic: true` and never include `referenceSolution`.
  - `worker/judge.ts` sets `actualOutput: null` and redacts `errorOutput` for hidden test cases (`isPublic: false`).
  - `GET /api/problems/[slug]/editorial` unlocks `referenceSolution` only after the user achieves an `ACCEPTED` submission (or holds `ADMIN` role, or authored the custom problem).
  - `POST /api/hellbot/assist` forwards only public problem metadata and public sample cases to AI providers.
- **Redis Rate Limiting (`src/lib/rate-limit.ts`):** Sliding-window limits protect auth registration (`rl:register:*`), compiler execution (`crun:*`), problem runs (`prun:*`), official submissions (`submit:*`), discussions (`discuss:*`), and HellBot AI (`hellbot:*`).
- **Competitive Integrity (`src/lib/contests.ts`):** Server-authoritative contest clocks seal upcoming problem sets before `startsAt`, enforce registration and live windows on contest submissions, and compute comment/whitespace-normalized SHA-256 fingerprints across distinct participants within a contest to flag exact matches for moderator review (`Submission.isFlagged`).
- **XSS / SQLi Protection:** All database access uses parameterized Prisma queries; user-submitted markdown/text is rendered through React's escaped DOM bindings without `dangerouslySetInnerHTML`.
