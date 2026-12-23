import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { logger } from "@/lib/logger";
import {
  compilerJobKey,
  getCompilerRunQueue,
  type CompilerJobPayload,
  type CompilerJobResult,
} from "@/lib/queue";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { redis } from "@/lib/redis";
import { compilerRunSchema } from "@/lib/validators/compiler";

export async function POST(request: Request) {
  try {
    const session = await auth();
    const userId = session?.user?.id ?? null;
    const ip = getClientIp(request);

    const rateKey = userId ? `compile:user:${userId}` : `compile:ip:${ip}`;
    const rate = await checkRateLimit(rateKey, 25, 60_000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Execution rate limit exceeded. Please wait a moment." },
        {
          status: 429,
          headers: {
            "Retry-After": String(
              Math.max(1, Math.ceil((rate.resetAtMs - Date.now()) / 1000)),
            ),
          },
        },
      );
    }

    const body = await request.json().catch(() => null);
    if (!body) {
      return NextResponse.json(
        { error: "Invalid JSON payload." },
        { status: 400 },
      );
    }

    const parsed = compilerRunSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message ?? "Invalid execution payload.",
          fieldErrors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    const jobId = randomUUID();
    const now = new Date().toISOString();

    const payload: CompilerJobPayload = {
      jobId,
      userId,
      language: parsed.data.language,
      files: parsed.data.files,
      entryFile: parsed.data.entryFile,
      stdin: parsed.data.stdin,
      timeoutMs: parsed.data.timeoutMs,
      createdAt: now,
    };

    const initialSnapshot: CompilerJobResult = {
      jobId,
      status: "QUEUED",
      updatedAt: now,
    };

    if (redis.status === "wait") {
      await redis.connect();
    }
    await redis.set(
      compilerJobKey(jobId),
      JSON.stringify(initialSnapshot),
      "EX",
      600,
    );

    const queue = getCompilerRunQueue();
    await queue.add("run", payload, { jobId });

    return NextResponse.json(
      { jobId, status: "QUEUED" },
      { status: 202 },
    );
  } catch (err) {
    logger.error("Failed to enqueue compiler run", { error: err });
    return NextResponse.json(
      { error: "Execution queue is unavailable right now." },
      { status: 503 },
    );
  }
}
