# Ctrl+Hell Production Deployment Guide

---

## 1. Recommended Production Topology

For public internet deployments accepting untrusted user code, **decouple the web tier from the judge worker tier**:

1. **Web Tier (`docker/web/Dockerfile`):**
   - Stateless Next.js application behind a TLS-terminating reverse proxy (Nginx, Caddy, Cloudflare, or cloud load balancer).
   - Connects over private VPC networking to **PostgreSQL 16** and **Redis 7**.
   - Holds NO Docker socket access.
2. **Isolated Judge Worker Tier (`docker/worker/Dockerfile`):**
   - Dedicated hardened Linux host(s) or microVM nodes (e.g., AWS EC2 / Bare Metal with **gVisor**, **Kata Containers**, or **Firecracker** runtime) running `ctrlhell-judge-sandbox:latest`.
   - Connects outbound-only to Redis (BullMQ) and PostgreSQL.
   - Egress firewall blocked except private DB/Redis ports.
3. **Managed Databases:**
   - Managed PostgreSQL 16 with automated daily snapshots and connection pooling (PgBouncer / Prisma connection pool).
   - Managed Redis 7 with `appendonly yes` persistence for BullMQ jobs, Pub/Sub streams, and rate limits.

---

## 2. Single-Host Reference Stack (`docker-compose.prod.yml`)

For staging or single-VM deployments:

```bash
# 1. Build the sandbox image first on the worker host
docker build -t ctrlhell-judge-sandbox:latest docker/judge

# 2. Configure production secrets in .env (strong random values!)
#    Required: DATABASE_URL, POSTGRES_PASSWORD, AUTH_SECRET, NEXT_PUBLIC_APP_URL
#    Optional: AUTH_GOOGLE_*, AUTH_GITHUB_*, HELLBOT_PROVIDER, OPENAI_API_KEY / ANTHROPIC_API_KEY / GEMINI_API_KEY

# 3. Build and launch Postgres, Redis, Web, and Worker
docker compose -f docker-compose.prod.yml up -d --build

# 4. Run database migrations & initial seed (from an admin/web container or CI job)
docker compose -f docker-compose.prod.yml exec web npx prisma migrate deploy
docker compose -f docker-compose.prod.yml exec web npx prisma db seed
```

---

## 3. Critical Production Configuration Checklist

- **Strong `AUTH_SECRET`:** Generate with `openssl rand -base64 32`. Rotating invalidates existing JWT sessions.
- **Change Seeded Admin Password:** Immediately sign in as `admin@ctrlhell.dev` -> `/settings` -> **Security** -> update password (or set custom `SEED_ADMIN_*` env vars before first seed).
- **HTTPS & `NEXT_PUBLIC_APP_URL`:** Ensure TLS terminates cleanly at your ingress and `NEXT_PUBLIC_APP_URL` matches your canonical `https://` origin.
- **Sandbox Concurrency Tuning:** Set `JUDGE_CONCURRENCY` and `COMPILER_CONCURRENCY` on `worker` according to available host CPU cores (each container allows `--cpus=1` and `--memory=256m`).
- **Observability:**
  - Monitor `/api/health` for PostgreSQL & Redis liveness (`200` vs `503`).
  - Monitor `/admin` -> **Health & Queues** for BullMQ waiting/active/failed counts and recent execution anomalies.
  - All server logs in `src/lib/logger.ts` emit structured JSON with secret-field redaction suitable for Datadog, CloudWatch, Grafana Loki, or stdout collectors.
