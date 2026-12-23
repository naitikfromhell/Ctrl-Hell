import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { logger } from "@/lib/logger";
import { prisma } from "@/lib/prisma";
import {
  getJudgeQueue,
  problemRunJobKey,
  type ProblemRunJobPayload,
  type ProblemRunResult,
} from "@/lib/queue";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { redis } from "@/lib/redis";
import { createRunIdentity, storeRunOwner, setRunCookie } from "@/lib/run-access";
import { reserveExecutionSlot, releaseExecutionSlot } from "@/lib/execution-admission";
import { problemRunSchema } from "@/lib/validators/judge";

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  try {
    const session = await auth();
    if (session?.user?.isBanned) return NextResponse.json({ error: "Account suspended." }, { status: 403 });
    const userId = session?.user?.id ?? null;
    const ip = getClientIp(request);

    const rateKey = userId ? `prun:user:${userId}` : `prun:ip:${ip}`;
    const rate = await checkRateLimit(rateKey, 25, 60_000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Run rate limit exceeded. Wait a moment before retrying." },
        { status: 429 },
      );
    }

    const { slug } = await context.params;
    const problem = await prisma.problem.findUnique({
      where: { slug },
      select: { id: true, isPublished: true, isCustom: true, authorId: true },
    });

    const isOwnerOrAdmin =
      (problem?.isCustom && problem.authorId === userId) ||
      session?.user?.role === "ADMIN";
    if (!problem || (!problem.isPublished && !isOwnerOrAdmin)) {
      return NextResponse.json({ error: "Problem not found." }, { status: 404 });
    }

    const body = await request.json().catch(() => null);
    const parsed = problemRunSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid run request." },
        { status: 400 },
      );
    }

    const jobId = randomUUID();
    const identity = createRunIdentity(request, userId);
    // Anonymous admission is keyed by the trusted proxy source, not a fresh cookie.
    if (!(await reserveExecutionSlot(jobId, userId ? identity.principal : `anonymous:${ip}`))) {
      return NextResponse.json({ error: "Execution capacity reached. Try again shortly." }, { status: 429 });
    }
    const now = new Date().toISOString();

    const payload: ProblemRunJobPayload = {
      jobId,
      userId,
      problemId: problem.id,
      language: parsed.data.language,
      code: parsed.data.code,
      useCustomInput: parsed.data.useCustomInput,
      customStdin: parsed.data.customStdin,
      createdAt: now,
    };

    const initial: ProblemRunResult = {
      jobId,
      status: "QUEUED",
      updatedAt: now,
    };

    try {
      await storeRunOwner(jobId, identity);
      if (redis.status === "wait") await redis.connect();
      await redis.set(problemRunJobKey(jobId), JSON.stringify(initial), "EX", 1800);
    } catch (error) {
      await releaseExecutionSlot(jobId).catch(() => {});
      throw error;
    }

    const queue = getJudgeQueue();
    await queue.add("problem-run", payload, { jobId });

    return setRunCookie(NextResponse.json({ jobId, status: "QUEUED" }, { status: 202 }), identity);
  } catch (err) {
    logger.error("Failed to enqueue problem run", { error: err });
    return NextResponse.json(
      { error: "Judge run queue is unavailable." },
      { status: 503 },
    );
  }
}
