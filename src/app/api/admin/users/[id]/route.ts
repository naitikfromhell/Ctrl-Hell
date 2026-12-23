import { NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/rbac";
import { adminUserPatchSchema } from "@/lib/validators/phase5";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const guard = await requireApiAuth(UserRole.ADMIN);
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  if (id === guard.actor.id) {
    return NextResponse.json(
      { error: "Admins cannot modify their own role or suspension status." },
      { status: 400 },
    );
  }

  const target = await prisma.user.findUnique({
    where: { id },
    select: { id: true, email: true, username: true, role: true, isBanned: true },
  });
  if (!target) {
    return NextResponse.json({ error: "User not found." }, { status: 404 });
  }

  const body = await request.json().catch(() => null);
  const parsed = adminUserPatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid user update." },
      { status: 400 },
    );
  }

  const updated = await prisma.$transaction(async (tx) => {
    const user = await tx.user.update({
      where: { id },
      data: {
        ...(parsed.data.role !== undefined ? { role: parsed.data.role } : {}),
        ...(parsed.data.isBanned !== undefined
          ? { isBanned: parsed.data.isBanned }
          : {}),
      },
      select: {
        id: true,
        email: true,
        username: true,
        role: true,
        isBanned: true,
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: guard.actor.id,
        action: "ADMIN_UPDATE_USER",
        targetType: "User",
        targetId: id,
        metadata: {
          username: target.username,
          role: parsed.data.role,
          isBanned: parsed.data.isBanned,
        },
      },
    });
    return user;
  });

  return NextResponse.json({ user: updated });
}
