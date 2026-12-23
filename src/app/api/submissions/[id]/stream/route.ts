import { NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/rbac";
import { redactSubmissionForViewer } from "@/lib/problems-service";
import { judgeEventChannel, type JudgeStreamSnapshot } from "@/lib/queue";
import { redis } from "@/lib/redis";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const guard = await requireApiAuth();
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  const submission = await prisma.submission.findUnique({
    where: { id },
    include: {
      testResults: {
        orderBy: { orderIndex: "asc" },
        include: {
          testCase: {
            select: { input: true, expectedOutput: true, isPublic: true },
          },
        },
      },
    },
  });

  if (!submission) {
    return NextResponse.json({ error: "Submission not found." }, { status: 404 });
  }

  if (
    submission.userId !== guard.actor.id &&
    guard.actor.role !== UserRole.ADMIN
  ) {
    return NextResponse.json(
      { error: "You are not authorized to access this stream." },
      { status: 403 },
    );
  }

  const encoder = new TextEncoder();
  const isTerminal =
    submission.verdict !== "QUEUED" && submission.verdict !== "RUNNING";

  if (isTerminal) {
    const safe = redactSubmissionForViewer(submission);
    const payload: JudgeStreamSnapshot = {
      submissionId: safe.id,
      status: "COMPLETED",
      verdict: safe.verdict,
      passedCount: safe.passedCount,
      totalCount: safe.totalCount,
      executionTimeMs: safe.executionTimeMs,
      peakMemoryKb: safe.peakMemoryKb,
      compileOutput: safe.compileOutput,
      runtimeError: safe.runtimeError,
      testResults: safe.testResults,
      updatedAt: safe.completedAt ?? safe.createdAt,
    };

    const oneShot = new ReadableStream({
      start(controller) {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
        controller.close();
      },
    });
    return new Response(oneShot, {
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
      },
    });
  }

  if (redis.status === "wait") {
    await redis.connect();
  }

  const subscriber = redis.duplicate();
  const channel = judgeEventChannel(submission.id);

  const initialPayload: JudgeStreamSnapshot = {
    submissionId: submission.id,
    status: submission.verdict === "RUNNING" ? "RUNNING" : "QUEUED",
    verdict: submission.verdict,
    passedCount: submission.passedCount,
    totalCount: submission.totalCount,
    executionTimeMs: null,
    peakMemoryKb: null,
    updatedAt: submission.createdAt.toISOString(),
  };

  const stream = new ReadableStream({
    async start(controller) {
      let closed = false;
      const cleanup = async () => {
        if (closed) return;
        closed = true;
        clearInterval(heartbeat);
        clearTimeout(safety);
        await subscriber.unsubscribe(channel).catch(() => {});
        subscriber.disconnect();
        try {
          controller.close();
        } catch {
          // Closed
        }
      };

      const heartbeat = setInterval(() => {
        if (!closed) controller.enqueue(encoder.encode(": ping\n\n"));
      }, 10_000);
      const safety = setTimeout(() => void cleanup(), 60_000);

      request.signal.addEventListener("abort", () => void cleanup());
      controller.enqueue(
        encoder.encode(`data: ${JSON.stringify(initialPayload)}\n\n`),
      );

      subscriber.on("message", (_ch, msg) => {
        if (closed) return;
        controller.enqueue(encoder.encode(`data: ${msg}\n\n`));
        try {
          const parsed = JSON.parse(msg) as JudgeStreamSnapshot;
          if (parsed.status === "COMPLETED") void cleanup();
        } catch {
          // Ignore malformed event
        }
      });

      await subscriber.subscribe(channel);

      // Re-check DB in case worker finished between initial read and subscribe
      const latest = await prisma.submission.findUnique({
        where: { id: submission.id },
        include: {
          testResults: {
            orderBy: { orderIndex: "asc" },
            include: {
              testCase: {
                select: { input: true, expectedOutput: true, isPublic: true },
              },
            },
          },
        },
      });
      if (
        latest &&
        latest.verdict !== "QUEUED" &&
        latest.verdict !== "RUNNING" &&
        !closed
      ) {
        const safeLatest = redactSubmissionForViewer(latest);
        const snap: JudgeStreamSnapshot = {
          submissionId: safeLatest.id,
          status: "COMPLETED",
          verdict: safeLatest.verdict,
          passedCount: safeLatest.passedCount,
          totalCount: safeLatest.totalCount,
          executionTimeMs: safeLatest.executionTimeMs,
          peakMemoryKb: safeLatest.peakMemoryKb,
          compileOutput: safeLatest.compileOutput,
          runtimeError: safeLatest.runtimeError,
          testResults: safeLatest.testResults,
          updatedAt: safeLatest.completedAt ?? safeLatest.createdAt,
        };
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(snap)}\n\n`));
        await cleanup();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
