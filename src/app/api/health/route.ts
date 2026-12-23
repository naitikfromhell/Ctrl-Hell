import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { redis } from "@/lib/redis";

export const dynamic = "force-dynamic";

export async function GET() {
  const startedAt = Date.now();
  let dbHealthy = false;
  let dbLatencyMs: number | null = null;
  let redisHealthy = false;
  let redisLatencyMs: number | null = null;

  try {
    const dbStart = Date.now();
    await prisma.$queryRaw`SELECT 1`;
    dbLatencyMs = Date.now() - dbStart;
    dbHealthy = true;
  } catch {
    dbHealthy = false;
  }

  try {
    const redisStart = Date.now();
    if (redis.status === "wait") {
      await redis.connect();
    }
    const pong = await redis.ping();
    redisLatencyMs = Date.now() - redisStart;
    redisHealthy = pong === "PONG";
  } catch {
    redisHealthy = false;
  }

  const healthy = dbHealthy && redisHealthy;

  return NextResponse.json(
    {
      status: healthy ? "ok" : "degraded",
      platform: "Ctrl+Hell",
      phase: 7,
      timestamp: new Date().toISOString(),
      totalCheckMs: Date.now() - startedAt,
      services: {
        postgres: {
          status: dbHealthy ? "up" : "down",
          latencyMs: dbLatencyMs,
        },
        redis: {
          status: redisHealthy ? "up" : "down",
          latencyMs: redisLatencyMs,
        },
      },
    },
    { status: healthy ? 200 : 503 },
  );
}
