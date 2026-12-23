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
    isActive?: boolean;
  } | null;
  if (!body || typeof body.isActive !== "boolean") {
    return NextResponse.json(
      { error: "isActive boolean is required." },
      { status: 400 },
    );
  }

  const updated = await prisma.announcement.update({
    where: { id },
    data: { isActive: body.isActive },
  });
  return NextResponse.json({ announcement: updated });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const guard = await requireApiAuth(UserRole.ADMIN);
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  await prisma.announcement.delete({ where: { id } });
  await prisma.auditLog.create({
    data: {
      actorId: guard.actor.id,
      action: "ADMIN_DELETE_ANNOUNCEMENT",
      targetType: "Announcement",
      targetId: id,
    },
  });
  return NextResponse.json({ deleted: true });
}
