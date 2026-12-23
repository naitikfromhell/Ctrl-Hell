import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/rbac";
import { saveDraftSchema } from "@/lib/validators/judge";

export async function PUT(
  request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const guard = await requireApiAuth();
  if (!guard.ok) return guard.response;

  const { slug } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = saveDraftSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid draft payload." },
      { status: 400 },
    );
  }

  const problem = await prisma.problem.findUnique({
    where: { slug },
    select: { id: true, isPublished: true },
  });
  if (!problem || !problem.isPublished) {
    return NextResponse.json({ error: "Problem not found." }, { status: 404 });
  }

  const existing = await prisma.userProblemProgress.findUnique({
    where: {
      userId_problemId: { userId: guard.actor.id, problemId: problem.id },
    },
    select: { savedCode: true },
  });

  const currentMap =
    existing?.savedCode && typeof existing.savedCode === "object"
      ? { ...(existing.savedCode as Record<string, string>) }
      : {};
  currentMap[parsed.data.language] = parsed.data.code;

  await prisma.userProblemProgress.upsert({
    where: {
      userId_problemId: { userId: guard.actor.id, problemId: problem.id },
    },
    update: { savedCode: currentMap },
    create: {
      userId: guard.actor.id,
      problemId: problem.id,
      savedCode: currentMap,
    },
  });

  return NextResponse.json({ saved: true });
}
