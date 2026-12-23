import { NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCompilerRunQueue, getJudgeQueue } from "@/lib/queue";
import { requireApiAuth } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export async function GET() {
  const guard = await requireApiAuth(UserRole.ADMIN);
  if (!guard.ok) return guard.response;

  const [
    totalUsers,
    totalProblems,
    publishedProblems,
    totalSubmissions,
    flaggedSubmissions,
    totalContests,
    recentErrors,
    auditLogs,
    judgeCounts,
    compilerCounts,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.problem.count({ where: { isCustom: false } }),
    prisma.problem.count({ where: { isCustom: false, isPublished: true } }),
    prisma.submission.count(),
    prisma.submission.count({ where: { isFlagged: true } }),
    prisma.contest.count(),
    prisma.submission.findMany({
      where: {
        verdict: {
          in: ["INTERNAL_JUDGE_ERROR", "RUNTIME_ERROR", "MEMORY_LIMIT_EXCEEDED"],
        },
      },
      orderBy: { createdAt: "desc" },
      take: 15,
      select: {
        id: true,
        language: true,
        verdict: true,
        runtimeError: true,
        createdAt: true,
        user: { select: { username: true } },
        problem: { select: { slug: true, title: true } },
      },
    }),
    prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 20,
      include: { actor: { select: { username: true } } },
    }),
    getJudgeQueue().getJobCounts(
      "waiting",
      "active",
      "completed",
      "failed",
      "delayed",
    ),
    getCompilerRunQueue().getJobCounts(
      "waiting",
      "active",
      "completed",
      "failed",
      "delayed",
    ),
  ]);

  return NextResponse.json({
    authorizedAs: guard.actor.username ?? guard.actor.email,
    role: guard.actor.role,
    metrics: {
      totalUsers,
      totalProblems,
      publishedProblems,
      totalSubmissions,
      flaggedSubmissions,
      totalContests,
    },
    queues: {
      judge: judgeCounts,
      compiler: compilerCounts,
    },
    recentErrors: recentErrors.map((e) => ({
      id: e.id,
      language: e.language,
      verdict: e.verdict,
      runtimeError: e.runtimeError,
      username: e.user.username ?? "unknown",
      problemSlug: e.problem.slug,
      problemTitle: e.problem.title,
      createdAt: e.createdAt.toISOString(),
    })),
    auditLogs: auditLogs.map((a) => ({
      id: a.id,
      action: a.action,
      targetType: a.targetType,
      targetId: a.targetId,
      actorUsername: a.actor?.username ?? "system",
      metadata: a.metadata,
      createdAt: a.createdAt.toISOString(),
    })),
  });
}
