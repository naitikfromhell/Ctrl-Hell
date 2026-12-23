import { isIP } from "node:net";
import { createHash } from "node:crypto";
import { redis } from "./redis";

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAtMs: number;
}

const MAX_DEV_BUCKETS = 10_000;
const memoryWindows = new Map<string, { count: number; expiresAt: number }>();

const RATE_LIMIT_LUA = `
local current = redis.call("INCR", KEYS[1])
if current == 1 then
  redis.call("PEXPIRE", KEYS[1], ARGV[1])
end
local ttl = redis.call("PTTL", KEYS[1])
return {current, ttl}
`;

function checkMemoryLimit(
  key: string,
  limit: number,
  windowMs: number,
): RateLimitResult {
  const now = Date.now();
  if (memoryWindows.size >= MAX_DEV_BUCKETS) {
    for (const [k, value] of memoryWindows) if (value.expiresAt <= now) memoryWindows.delete(k);
    if (memoryWindows.size >= MAX_DEV_BUCKETS && !memoryWindows.has(key)) {
      return { allowed: false, remaining: 0, resetAtMs: now + windowMs };
    }
  }
  const existing = memoryWindows.get(key);
  if (!existing || existing.expiresAt <= now) {
    const expiresAt = now + windowMs;
    memoryWindows.set(key, { count: 1, expiresAt });
    return { allowed: true, remaining: Math.max(0, limit - 1), resetAtMs: expiresAt };
  }
  existing.count += 1;
  return {
    allowed: existing.count <= limit,
    remaining: Math.max(0, limit - existing.count),
    resetAtMs: existing.expiresAt,
  };
}

/**
 * Enforces an atomic fixed-window rate limit backed by Redis,
 * falling back to bounded process-local memory only in non-production.
 */
export async function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number,
): Promise<RateLimitResult> {
  const namespacedKey = `rl:${key.split(":")[0]}:${createHash("sha256").update(key).digest("hex")}`;
  try {
    if (redis.status === "wait") {
      await redis.connect();
    }
    const result = (await redis.eval(
      RATE_LIMIT_LUA,
      1,
      namespacedKey,
      String(windowMs),
    )) as [number, number];

    const count = Number(result[0]);
    const ttl = Math.max(0, Number(result[1]));
    return {
      allowed: count <= limit,
      remaining: Math.max(0, limit - count),
      resetAtMs: Date.now() + ttl,
    };
  } catch {
    if (process.env.NODE_ENV === "production") {
      return { allowed: false, remaining: 0, resetAtMs: Date.now() + windowMs };
    }
    return checkMemoryLimit(namespacedKey, limit, windowMs);
  }
}

/** Only trust one headers-overwriting reverse proxy explicitly configured by the operator. */
export function getClientIp(request: Request): string {
  if (process.env.TRUST_PROXY_IP_HEADER !== "x-real-ip") return "unknown";
  const address = request.headers.get("x-real-ip")?.trim();
  return address && isIP(address) ? address : "unknown";
}
