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

For **private staging only**. This reference stack mounts the host Docker socket and must not be used as a public multi-tenant security boundary:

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
# Run seed from a trusted one-off provisioning process with the source,
# dev dependencies, DATABASE_URL, explicit SEED_ADMIN_* and privately mounted
# CTRLHELL_PRIVATE_JUDGE_DATA_FILE available (see below).
# NODE_ENV=production npx prisma db seed
```

---

## 3. Critical Production Configuration Checklist

- **Strong `AUTH_SECRET`:** Generate with `openssl rand -base64 32`. Rotating invalidates existing JWT sessions.
- **Administrator:** Supply a unique random `SEED_ADMIN_PASSWORD` (at least 16 characters). Rotate any previous seeded admin with `SEED_ADMIN_ROTATE_PASSWORD=true` during provisioning, then unset the rotation flag. Rotate `AUTH_SECRET` as well to invalidate existing sessions. Never commit either secret.
- **HTTPS & `NEXT_PUBLIC_APP_URL`:** Ensure TLS terminates cleanly at your ingress and `NEXT_PUBLIC_APP_URL` matches your canonical `https://` origin.
- **Sandbox Concurrency Tuning:** Set `JUDGE_CONCURRENCY` and `COMPILER_CONCURRENCY` on `worker` according to available host CPU cores (each container allows `--cpus=1` and approximately 768–1024 MiB including compilation headroom).
- **Ingress:** Restrict direct access to the application port. If the trusted reverse proxy overwrites `X-Real-IP`, set `TRUST_PROXY_IP_HEADER=x-real-ip`; otherwise anonymous IP budgets are shared. Never trust a client-supplied forwarding header. Configure ingress body and connection limits.
- **Admission control:** Default shared budget: 128 pending executions globally, 4 per actor; set `JUDGE_GLOBAL_PENDING_LIMIT` and `JUDGE_ACTOR_PENDING_LIMIT` on the web tier. Use standalone Redis (not Redis Cluster) for atomic admission.
- **Observability:**
  - Monitor `/api/health` for PostgreSQL & Redis liveness (`200` vs `503`).
  - Monitor `/admin` -> **Health & Queues** for BullMQ waiting/active/failed counts and recent execution anomalies.
  - All server logs in `src/lib/logger.ts` emit structured JSON with secret-field redaction suitable for Datadog, CloudWatch, Grafana Loki, or stdout collectors.


## 4. Private judge provisioning and rollout

- The original seed inputs, outputs and reference solutions have already been committed publicly; changing the current branch does not make historical material secret. Keep those problems as practice content. Use original new contest problems/solutions from private storage for meaningful contest integrity.
- For a production seed, provision a private JSON file outside the checkout. Set `CTRLHELL_PRIVATE_JUDGE_DATA_FILE` to its path in the one-off seed process. The object maps every active seed problem slug to an array of 3–20 objects with `input`, `expectedOutput`, and optional `explanation` strings. Inputs cannot repeat published demo/test inputs or each other. Generate and independently verify all expected outputs against a trusted reference solution; the file validator validates structure, not correctness. Do not place this file in a Docker build context, public repository or shared logs.
- Stop/drain all judge workers and take a DB backup before reseeding; replacement test rows can detach historical submission test-result references. Old queued ephemeral runs will require a retry after rollout because they lack the new owner record.
- Rebuild the judge image and run worker and web from the same revision. Run each official test in a fresh isolated container. This is slower than compile-once batches; benchmark realistic queues before admitting traffic.
- For public code execution use dedicated isolated judge nodes, configure an independently validated runtime (e.g. installed gVisor runtime via `JUDGE_RUNTIME`), restrict daemon access, and monitor and revoke stale containers. Container controls and resource telemetry are defense-in-depth, not a proven secure multi-tenant sandbox. See SECURITY.md.
- Before deploying: run `npm run typecheck`, `npm run lint`, `npm run test`, `npm run test:e2e` with configured admin credentials, and `python3 -B -m unittest discover -s tests/python -v`. Test cross-user job access, cap enforcement, server restart recovery, contest concurrency and every supported language under the actual runtime.
