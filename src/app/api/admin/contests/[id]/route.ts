import { NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/rbac";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const guard = await requireApiAuth(UserRole.ADMIN);
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  const body = (await request.json().catch(() => null)) as {
    isPublished?: boolean;
  } | null;

  if (!body || typeof body.isPublished !== "boolean") {
    return NextResponse.json(
      { error: "isPublished boolean is required." },
      { status: 400 },
    );
  }

  const contest = await prisma.contest.findUnique({ where: { id } });
  if (!contest) {
    return NextResponse.json({ error: "Contest not found." }, { status: 404 });
  }

  const updated = await prisma.$transaction(async (tx) => {
    const c = await tx.contest.update({
      where: { id },
      data: { isPublished: body.isPublished },
      select: { id: true, slug: true, isPublished: true },
    });
    await tx.auditLog.create({
      data: {
        actorId: guard.actor.id,
        action: body.isPublished
          ? "ADMIN_PUBLISH_CONTEST"
          : "ADMIN_UNPUBLISH_CONTEST",
        targetType: "Contest",
        targetId: id,
        metadata: { slug: c.slug },
      },
    });
    return c;
  });

  return NextResponse.json({ contest: updated });
}
