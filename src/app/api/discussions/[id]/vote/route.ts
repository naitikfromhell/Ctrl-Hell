import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/rbac";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const guard = await requireApiAuth();
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  const discussion = await prisma.discussion.findUnique({
    where: { id },
    select: { id: true },
  });
  if (!discussion) {
    return NextResponse.json({ error: "Discussion not found." }, { status: 404 });
  }

  const result = await prisma.$transaction(async (tx) => {
    const existing = await tx.discussionVote.findUnique({
      where: {
        discussionId_userId: {
          discussionId: id,
          userId: guard.actor.id,
        },
      },
    });

    if (existing) {
      await tx.discussionVote.delete({ where: { id: existing.id } });
      const updated = await tx.discussion.update({
        where: { id },
        data: { upvotes: { decrement: 1 } },
        select: { upvotes: true },
      });
      return { hasVoted: false, upvotes: updated.upvotes };
    }

    await tx.discussionVote.create({
      data: { discussionId: id, userId: guard.actor.id },
    });
    const updated = await tx.discussion.update({
      where: { id },
      data: { upvotes: { increment: 1 } },
      select: { upvotes: true },
    });
    return { hasVoted: true, upvotes: updated.upvotes };
  });

  return NextResponse.json(result);
}
