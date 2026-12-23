import { NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/rbac";
import { noteUpsertSchema } from "@/lib/validators/phase5";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const guard = await requireApiAuth();
  if (!guard.ok) return guard.response;

  const { slug } = await context.params;
  const problem = await prisma.problem.findUnique({
    where: { slug },
    select: { id: true, isPublished: true, isCustom: true, authorId: true },
  });

  const canAccess =
    Boolean(problem?.isPublished) ||
    Boolean(problem?.isCustom && problem.authorId === guard.actor.id) ||
    guard.actor.role === UserRole.ADMIN;
  if (!problem || !canAccess) {
    return NextResponse.json({ error: "Problem not found." }, { status: 404 });
  }

  const notes = await prisma.userNote.findMany({
    where: { userId: guard.actor.id, problemId: problem.id },
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      title: true,
      content: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  return NextResponse.json({
    notes: notes.map((n) => ({
      ...n,
      createdAt: n.createdAt.toISOString(),
      updatedAt: n.updatedAt.toISOString(),
    })),
  });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const guard = await requireApiAuth();
  if (!guard.ok) return guard.response;

  const { slug } = await context.params;
  const problem = await prisma.problem.findUnique({
    where: { slug },
    select: { id: true, isPublished: true, isCustom: true, authorId: true },
  });
  const canAccess =
    Boolean(problem?.isPublished) ||
    Boolean(problem?.isCustom && problem.authorId === guard.actor.id) ||
    guard.actor.role === UserRole.ADMIN;
  if (!problem || !canAccess) {
    return NextResponse.json({ error: "Problem not found." }, { status: 404 });
  }

  const body = await request.json().catch(() => null);
  const parsed = noteUpsertSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid note payload." },
      { status: 400 },
    );
  }

  if (parsed.data.id) {
    const existing = await prisma.userNote.findUnique({
      where: { id: parsed.data.id },
      select: { id: true, userId: true, problemId: true },
    });
    if (
      !existing ||
      existing.userId !== guard.actor.id ||
      existing.problemId !== problem.id
    ) {
      return NextResponse.json({ error: "Note not found." }, { status: 404 });
    }

    const updated = await prisma.userNote.update({
      where: { id: existing.id },
      data: { title: parsed.data.title, content: parsed.data.content },
    });
    return NextResponse.json({
      note: {
        ...updated,
        createdAt: updated.createdAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
      },
    });
  }

  const created = await prisma.userNote.create({
    data: {
      userId: guard.actor.id,
      problemId: problem.id,
      title: parsed.data.title,
      content: parsed.data.content,
    },
  });

  return NextResponse.json(
    {
      note: {
        ...created,
        createdAt: created.createdAt.toISOString(),
        updatedAt: created.updatedAt.toISOString(),
      },
    },
    { status: 201 },
  );
}
