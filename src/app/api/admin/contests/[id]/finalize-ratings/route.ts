import { NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { finalizeContestRatings } from "@/lib/contests";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/rbac";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const guard = await requireApiAuth(UserRole.ADMIN);
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  const result = await finalizeContestRatings(id);
  if (!result.processed) {
    return NextResponse.json(
      { error: result.reason ?? "Could not finalize contest ratings." },
      { status: 400 },
    );
  }

  await prisma.auditLog.create({
    data: {
      actorId: guard.actor.id,
      action: "ADMIN_FINALIZE_CONTEST_RATINGS",
      targetType: "Contest",
      targetId: id,
      metadata: { updatedCount: result.updatedCount },
    },
  });

  return NextResponse.json(result);
}
