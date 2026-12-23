import { NextResponse } from "next/server";
import { getContestPhase } from "@/lib/contests";
import { createNotification } from "@/lib/notifications";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/rbac";

export async function POST(
  _request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const guard = await requireApiAuth();
  if (!guard.ok) return guard.response;

  const { slug } = await context.params;
  const contest = await prisma.contest.findUnique({
    where: { slug },
    select: {
      id: true,
      slug: true,
      title: true,
      startsAt: true,
      endsAt: true,
      isPublished: true,
    },
  });

  if (!contest || !contest.isPublished) {
    return NextResponse.json({ error: "Contest not found." }, { status: 404 });
  }

  const phase = getContestPhase(contest);
  if (phase === "ENDED") {
    return NextResponse.json(
      { error: "Registration closed because this contest has ended. Problems are open for upsolving." },
      { status: 400 },
    );
  }

  const existing = await prisma.contestParticipant.findUnique({
    where: {
      contestId_userId: {
        contestId: contest.id,
        userId: guard.actor.id,
      },
    },
  });

  if (existing) {
    return NextResponse.json({
      registered: true,
      alreadyRegistered: true,
      registeredAt: existing.registeredAt.toISOString(),
    });
  }

  const user = await prisma.user.findUnique({
    where: { id: guard.actor.id },
    select: { contestRating: true },
  });

  const participant = await prisma.$transaction(async (tx) => {
    const created = await tx.contestParticipant.create({
      data: {
        contestId: contest.id,
        userId: guard.actor.id,
        ratingBefore: user?.contestRating ?? 1200,
      },
    });
    await createNotification(tx, {
      userId: guard.actor.id,
      type: "CONTEST_REGISTERED",
      title: `Registered for ${contest.title}`,
      message:
        phase === "LIVE"
          ? "Contest is live now — submit from the contest workspace to appear on the official scoreboard."
          : `Contest begins at ${contest.startsAt.toISOString()}.`,
      linkUrl: `/contests/${contest.slug}`,
    });
    return created;
  });

  return NextResponse.json(
    {
      registered: true,
      registeredAt: participant.registeredAt.toISOString(),
    },
    { status: 201 },
  );
}
