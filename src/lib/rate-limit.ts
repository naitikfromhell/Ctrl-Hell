import { redis } from "./redis";

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAtMs: number;
}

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
 * falling back to process-local memory if Redis is unreachable.
 */
export async function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number,
): Promise<RateLimitResult> {
  const namespacedKey = `rl:${key}`;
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
    return checkMemoryLimit(namespacedKey, limit, windowMs);
  }
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip") ?? "127.0.0.1";
}
