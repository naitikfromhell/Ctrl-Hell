import { NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import {
  checkContestSubmissionIntegrity,
  getContestPhase,
} from "@/lib/contests";
import { logger } from "@/lib/logger";
import { prisma } from "@/lib/prisma";
import { getJudgeQueue } from "@/lib/queue";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { requireApiAuth } from "@/lib/rbac";
import { problemSubmitSchema } from "@/lib/validators/judge";

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const guard = await requireApiAuth();
  if (!guard.ok) return guard.response;

  const ip = getClientIp(request);
  const rate = await checkRateLimit(
    `submit:${guard.actor.id}:${ip}`,
    15,
    60_000,
  );
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Submission rate limit exceeded. Please wait before submitting again." },
      { status: 429 },
    );
  }

  const { slug } = await context.params;
  const problem = await prisma.problem.findUnique({
    where: { slug },
    select: {
      id: true,
      isPublished: true,
      isCustom: true,
      authorId: true,
      _count: { select: { testCases: true } },
    },
  });

  const canAccess =
    Boolean(problem?.isPublished) ||
    Boolean(problem?.isCustom && problem.authorId === guard.actor.id) ||
    guard.actor.role === UserRole.ADMIN;
  if (!problem || !canAccess) {
    return NextResponse.json({ error: "Problem not found." }, { status: 404 });
  }

  const body = await request.json().catch(() => null);
  const parsed = problemSubmitSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid submission payload." },
      { status: 400 },
    );
  }

  let contestId: string | null = null;
  let isFlagged = false;
  let flagReason: string | null = null;

  if (parsed.data.contestSlug) {
    const contest = await prisma.contest.findUnique({
      where: { slug: parsed.data.contestSlug },
      select: {
        id: true,
        isPublished: true,
        startsAt: true,
        endsAt: true,
        problems: {
          where: { problemId: problem.id },
          select: { id: true },
        },
        participants: {
          where: { userId: guard.actor.id },
          select: { id: true },
        },
      },
    });

    if (!contest || !contest.isPublished || contest.problems.length === 0) {
      return NextResponse.json(
        { error: "Problem is not active inside that contest." },
        { status: 404 },
      );
    }

    const phase = getContestPhase(contest);
    if (phase === "UPCOMING") {
      return NextResponse.json(
        { error: "Contest has not started yet." },
        { status: 403 },
      );
    }

    if (phase === "LIVE") {
      if (contest.participants.length === 0) {
        return NextResponse.json(
          { error: "Register for the contest before submitting for official contest rank." },
          { status: 403 },
        );
      }
      contestId = contest.id;
      const integrity = await checkContestSubmissionIntegrity({
        contestId: contest.id,
        problemId: problem.id,
        userId: guard.actor.id,
        code: parsed.data.code,
      });
      isFlagged = integrity.isFlagged;
      flagReason = integrity.flagReason;
    }
    // If phase === "ENDED", submission runs cleanly as post-contest upsolving (contestId = null)
  }

  try {
    const submission = await prisma.submission.create({
      data: {
        userId: guard.actor.id,
        problemId: problem.id,
        contestId,
        language: parsed.data.language,
        code: parsed.data.code,
        verdict: "QUEUED",
        totalCount: problem._count.testCases,
        isFlagged,
        flagReason,
      },
      select: {
        id: true,
        verdict: true,
        totalCount: true,
        createdAt: true,
      },
    });

    const queue = getJudgeQueue();
    await queue.add(
      "judge-submission",
      { submissionId: submission.id },
      { jobId: submission.id },
    );

    return NextResponse.json(
      {
        submissionId: submission.id,
        verdict: submission.verdict,
        totalCount: submission.totalCount,
        createdAt: submission.createdAt.toISOString(),
      },
      { status: 202 },
    );
  } catch (err) {
    logger.error("Failed to create submission", {
      userId: guard.actor.id,
      problemSlug: slug,
      error: err,
    });
    return NextResponse.json(
      { error: "Unable to enqueue submission right now." },
      { status: 503 },
    );
  }
}
