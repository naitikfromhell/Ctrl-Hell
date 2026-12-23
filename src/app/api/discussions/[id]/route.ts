import { NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { hasMinimumRole, requireApiAuth } from "@/lib/rbac";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const guard = await requireApiAuth();
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  const discussion = await prisma.discussion.findUnique({
    where: { id },
    select: { id: true, userId: true },
  });
  if (!discussion) {
    return NextResponse.json({ error: "Discussion not found." }, { status: 404 });
  }

  const isOwner = discussion.userId === guard.actor.id;
  const isMod = hasMinimumRole(guard.actor.role, UserRole.MODERATOR);
  if (!isOwner && !isMod) {
    return NextResponse.json(
      { error: "Not authorized to delete this post." },
      { status: 403 },
    );
  }

  await prisma.discussion.delete({ where: { id } });
  return NextResponse.json({ deleted: true });
}
