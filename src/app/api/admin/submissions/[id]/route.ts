import { NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { recalculateContestStandings } from "@/lib/contests";
import { createNotification } from "@/lib/notifications";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/rbac";
import { adminFlaggedActionSchema } from "@/lib/validators/phase5";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const guard = await requireApiAuth(UserRole.ADMIN);
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = adminFlaggedActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Action must be CLEAR or DISQUALIFY." },
      { status: 400 },
    );
  }

  const sub = await prisma.submission.findUnique({
    where: { id },
    select: { id: true, userId: true, contestId: true, problemId: true },
  });
  if (!sub) {
    return NextResponse.json(
      { error: "Submission not found." },
      { status: 404 },
    );
  }

  await prisma.$transaction(async (tx) => {
    if (parsed.data.action === "CLEAR") {
      await tx.submission.update({
        where: { id },
        data: { isFlagged: false, flagReason: null },
      });
    } else {
      await tx.submission.update({
        where: { id },
        data: {
          isFlagged: false,
          flagReason: "Disqualified by administrator review.",
          verdict: "WRONG_ANSWER",
          passedCount: 0,
        },
      });
      await createNotification(tx, {
        userId: sub.userId,
        type: "MODERATION",
        title: "Submission Disqualified",
        message:
          "A flagged submission was reviewed and disqualified by a platform administrator.",
        linkUrl: "/contests",
      });
    }

    if (sub.contestId) {
      await recalculateContestStandings(tx, sub.contestId);
    }

    await tx.auditLog.create({
      data: {
        actorId: guard.actor.id,
        action: `ADMIN_FLAGGED_${parsed.data.action}`,
        targetType: "Submission",
        targetId: id,
        metadata: { contestId: sub.contestId },
      },
    });
  });

  return NextResponse.json({ updated: true, action: parsed.data.action });
}
