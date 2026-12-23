import { NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { getContestPhase } from "@/lib/contests";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/rbac";
import { adminContestSchema } from "@/lib/validators/phase5";

export const dynamic = "force-dynamic";

export async function GET() {
  const guard = await requireApiAuth(UserRole.ADMIN);
  if (!guard.ok) return guard.response;

  const contests = await prisma.contest.findMany({
    orderBy: { startsAt: "desc" },
    include: {
      _count: { select: { problems: true, participants: true, submissions: true } },
    },
  });

  return NextResponse.json({
    contests: contests.map((c) => ({
      id: c.id,
      slug: c.slug,
      title: c.title,
      startsAt: c.startsAt.toISOString(),
      endsAt: c.endsAt.toISOString(),
      isRated: c.isRated,
      penaltyMinutes: c.penaltyMinutes,
      isPublished: c.isPublished,
      ratingProcessedAt: c.ratingProcessedAt?.toISOString() ?? null,
      phase: getContestPhase(c),
      problemCount: c._count.problems,
      participantCount: c._count.participants,
      submissionCount: c._count.submissions,
    })),
  });
}

export async function POST(request: Request) {
  const guard = await requireApiAuth(UserRole.ADMIN);
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const parsed = adminContestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid contest payload." },
      { status: 400 },
    );
  }

  const startsAt = new Date(parsed.data.startsAt);
  const endsAt = new Date(parsed.data.endsAt);
  if (endsAt.getTime() <= startsAt.getTime()) {
    return NextResponse.json(
      { error: "Contest end time must be after start time." },
      { status: 400 },
    );
  }

  const existing = await prisma.contest.findUnique({
    where: { slug: parsed.data.slug },
    select: { id: true },
  });
  if (existing) {
    return NextResponse.json(
      { error: `Contest slug "${parsed.data.slug}" already exists.` },
      { status: 409 },
    );
  }

  const slugRows = await prisma.problem.findMany({
    where: {
      slug: { in: parsed.data.problems.map((p) => p.problemSlug) },
      isCustom: false,
    },
    select: { id: true, slug: true },
  });
  const slugToId = new Map(slugRows.map((p) => [p.slug, p.id]));
  const missingSlugs = parsed.data.problems
    .map((p) => p.problemSlug)
    .filter((s) => !slugToId.has(s));

  if (missingSlugs.length > 0) {
    return NextResponse.json(
      { error: `Unknown problem slug(s): ${missingSlugs.join(", ")}` },
      { status: 400 },
    );
  }

  const created = await prisma.$transaction(async (tx) => {
    const contest = await tx.contest.create({
      data: {
        slug: parsed.data.slug,
        title: parsed.data.title,
        description: parsed.data.description,
        rules: parsed.data.rules,
        startsAt,
        endsAt,
        isRated: parsed.data.isRated,
        penaltyMinutes: parsed.data.penaltyMinutes,
        isPublished: parsed.data.isPublished,
        problems: {
          createMany: {
            data: parsed.data.problems.map((p) => ({
              problemId: slugToId.get(p.problemSlug)!,
              orderLabel: p.orderLabel,
              points: p.points,
            })),
          },
        },
      },
      select: { id: true, slug: true, title: true, isPublished: true },
    });

    await tx.auditLog.create({
      data: {
        actorId: guard.actor.id,
        action: "ADMIN_CREATE_CONTEST",
        targetType: "Contest",
        targetId: contest.id,
        metadata: { slug: contest.slug },
      },
    });
    return contest;
  });

  return NextResponse.json({ contest: created }, { status: 201 });
}
