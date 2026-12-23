import { NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { SUPPORTED_LANGUAGES } from "@/lib/languages";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/rbac";
import { adminProblemSchema } from "@/lib/validators/phase5";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const guard = await requireApiAuth(UserRole.ADMIN);
  if (!guard.ok) return guard.response;

  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") ?? "").trim();

  const problems = await prisma.problem.findMany({
    where: {
      isCustom: false,
      ...(q
        ? {
            OR: [
              { title: { contains: q, mode: "insensitive" } },
              { slug: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    orderBy: [{ createdAt: "desc" }],
    take: 120,
    select: {
      id: true,
      slug: true,
      title: true,
      difficulty: true,
      topics: true,
      xpReward: true,
      isPublished: true,
      referenceLanguage: true,
      createdAt: true,
      _count: { select: { testCases: true, submissions: true } },
    },
  });

  return NextResponse.json({
    problems: problems.map((p) => ({
      ...p,
      testCaseCount: p._count.testCases,
      submissionCount: p._count.submissions,
      createdAt: p.createdAt.toISOString(),
    })),
  });
}

export async function POST(request: Request) {
  const guard = await requireApiAuth(UserRole.ADMIN);
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const parsed = adminProblemSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid problem payload." },
      { status: 400 },
    );
  }

  const existing = await prisma.problem.findUnique({
    where: { slug: parsed.data.slug },
    select: { id: true },
  });
  if (existing) {
    return NextResponse.json(
      { error: `Problem slug "${parsed.data.slug}" already exists.` },
      { status: 409 },
    );
  }

  const created = await prisma.$transaction(async (tx) => {
    const problem = await tx.problem.create({
      data: {
        slug: parsed.data.slug,
        title: parsed.data.title,
        statement: parsed.data.statement,
        inputFormat: parsed.data.inputFormat,
        outputFormat: parsed.data.outputFormat,
        constraints: parsed.data.constraints,
        difficulty: parsed.data.difficulty,
        topics: parsed.data.topics,
        examples: parsed.data.examples,
        hints: parsed.data.hints,
        editorial: parsed.data.editorial,
        referenceSolution: parsed.data.referenceSolution,
        referenceLanguage: parsed.data.referenceLanguage,
        timeComplexity: parsed.data.timeComplexity,
        spaceComplexity: parsed.data.spaceComplexity,
        timeLimitMs: parsed.data.timeLimitMs,
        memoryLimitMb: parsed.data.memoryLimitMb,
        xpReward: parsed.data.xpReward,
        isPublished: parsed.data.isPublished,
        authorId: guard.actor.id,
        starterCodes: {
          createMany: {
            data: SUPPORTED_LANGUAGES.map((lang) => ({
              language: lang.id,
              code: lang.starterCode,
            })),
          },
        },
        testCases: {
          createMany: {
            data: parsed.data.testCases.map((tc, idx) => ({
              input: tc.input,
              expectedOutput: tc.expectedOutput,
              isPublic: tc.isPublic,
              explanation: tc.explanation ?? null,
              orderIndex: idx,
            })),
          },
        },
      },
      select: { id: true, slug: true, title: true, isPublished: true },
    });

    await tx.auditLog.create({
      data: {
        actorId: guard.actor.id,
        action: "ADMIN_CREATE_PROBLEM",
        targetType: "Problem",
        targetId: problem.id,
        metadata: { slug: problem.slug, isPublished: problem.isPublished },
      },
    });

    return problem;
  });

  return NextResponse.json({ problem: created }, { status: 201 });
}
