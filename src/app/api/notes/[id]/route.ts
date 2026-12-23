import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/rbac";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const guard = await requireApiAuth();
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  const note = await prisma.userNote.findUnique({
    where: { id },
    select: { id: true, userId: true },
  });
  if (!note || note.userId !== guard.actor.id) {
    return NextResponse.json({ error: "Note not found." }, { status: 404 });
  }

  await prisma.userNote.delete({ where: { id } });
  return NextResponse.json({ deleted: true });
}
