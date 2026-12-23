import Redis from "ioredis";

/**
 * Clears leftover registration rate-limit buckets in local dev Redis so
 * repeated E2E runs from 127.0.0.1 do not trip the production 10/15m limiter.
 */
export default async function globalSetup() {
  const redisUrl = process.env.REDIS_URL ?? "redis://127.0.0.1:6379";
  const redis = new Redis(redisUrl, {
    maxRetriesPerRequest: 1,
    lazyConnect: true,
  });

  try {
    await redis.connect();
    const keys = await redis.keys("rl:register:*");
    if (keys.length > 0) {
      await redis.del(...keys);
    }
  } catch {
    // Allow Playwright startup to report any Redis connectivity failure naturally
  } finally {
    redis.disconnect();
  }
}
