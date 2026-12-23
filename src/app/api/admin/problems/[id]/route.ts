import { NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/rbac";
import { adminProblemSchema } from "@/lib/validators/phase5";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const guard = await requireApiAuth(UserRole.ADMIN);
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  const problem = await prisma.problem.findUnique({
    where: { id },
    include: {
      testCases: { orderBy: { orderIndex: "asc" } },
    },
  });

  if (!problem) {
    return NextResponse.json({ error: "Problem not found." }, { status: 404 });
  }

  return NextResponse.json({ problem });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const guard = await requireApiAuth(UserRole.ADMIN);
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  const existing = await prisma.problem.findUnique({
    where: { id },
    select: { id: true, slug: true, isPublished: true },
  });
  if (!existing) {
    return NextResponse.json({ error: "Problem not found." }, { status: 404 });
  }

  const body = await request.json().catch(() => null);
  if (
    body &&
    typeof body === "object" &&
    "isPublished" in body &&
    Object.keys(body).length === 1 &&
    typeof body.isPublished === "boolean"
  ) {
    const updated = await prisma.$transaction(async (tx) => {
      const p = await tx.problem.update({
        where: { id },
        data: { isPublished: body.isPublished },
        select: { id: true, slug: true, isPublished: true },
      });
      await tx.auditLog.create({
        data: {
          actorId: guard.actor.id,
          action: body.isPublished
            ? "ADMIN_PUBLISH_PROBLEM"
            : "ADMIN_UNPUBLISH_PROBLEM",
          targetType: "Problem",
          targetId: id,
          metadata: { slug: p.slug },
        },
      });
      return p;
    });
    return NextResponse.json({ problem: updated });
  }

  const parsed = adminProblemSchema.partial().safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid problem update." },
      { status: 400 },
    );
  }

  const { testCases, ...fields } = parsed.data;

  const updated = await prisma.$transaction(async (tx) => {
    const p = await tx.problem.update({
      where: { id },
      data: {
        ...fields,
      },
      select: { id: true, slug: true, title: true, isPublished: true },
    });

    if (testCases) {
      await tx.testCase.deleteMany({ where: { problemId: id } });
      await tx.testCase.createMany({
        data: testCases.map((tc, idx) => ({
          problemId: id,
          input: tc.input,
          expectedOutput: tc.expectedOutput,
          isPublic: tc.isPublic,
          explanation: tc.explanation ?? null,
          orderIndex: idx,
        })),
      });
    }

    await tx.auditLog.create({
      data: {
        actorId: guard.actor.id,
        action: "ADMIN_UPDATE_PROBLEM",
        targetType: "Problem",
        targetId: id,
        metadata: { slug: p.slug, replacedTestCases: Boolean(testCases) },
      },
    });

    return p;
  });

  return NextResponse.json({ problem: updated });
}
