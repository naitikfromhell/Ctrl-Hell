import { randomUUID } from "node:crypto";
import { reserveExecutionSlot, releaseExecutionSlot } from "@/lib/execution-admission";
import { NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getJudgeQueue } from "@/lib/queue";
import { requireApiAuth } from "@/lib/rbac";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const guard = await requireApiAuth(UserRole.ADMIN);
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  const problem = await prisma.problem.findUnique({
    where: { id },
    select: {
      id: true,
      slug: true,
      referenceSolution: true,
      referenceLanguage: true,
      _count: { select: { testCases: true } },
    },
  });

  if (!problem) {
    return NextResponse.json({ error: "Problem not found." }, { status: 404 });
  }

  const submissionId = randomUUID();
  if (!(await reserveExecutionSlot(submissionId, `user:${guard.actor.id}`))) {
    return NextResponse.json({ error: "Judge capacity reached. Try again shortly." }, { status: 429 });
  }
  const submission = await prisma.$transaction(async (tx) => {
    const created = await tx.submission.create({
      data: {
        id: submissionId,
        userId: guard.actor.id,
        problemId: problem.id,
        language: problem.referenceLanguage,
        code: problem.referenceSolution,
        verdict: "QUEUED",
        totalCount: problem._count.testCases,
      },
      select: { id: true, verdict: true, totalCount: true },
    });

    await tx.auditLog.create({
      data: {
        actorId: guard.actor.id,
        action: "ADMIN_VALIDATE_REFERENCE",
        targetType: "Problem",
        targetId: problem.id,
        metadata: { slug: problem.slug, submissionId: created.id },
      },
    });
    return created;
  }).catch(async (error) => {
    await releaseExecutionSlot(submissionId).catch(() => {});
    throw error;
  });

  await getJudgeQueue().add(
    "judge-submission",
    { submissionId: submission.id },
    { jobId: submission.id },
  ).catch(() => { /* persisted submission will be dispatched by worker recovery */ });

  return NextResponse.json(
    {
      submissionId: submission.id,
      verdict: submission.verdict,
      totalCount: submission.totalCount,
    },
    { status: 202 },
  );
}
