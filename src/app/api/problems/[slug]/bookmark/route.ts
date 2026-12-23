import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/rbac";

export async function POST(
  _request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const guard = await requireApiAuth();
  if (!guard.ok) return guard.response;

  const { slug } = await context.params;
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
    select: { isBookmarked: true },
  });

  const nextBookmarked = !existing?.isBookmarked;

  await prisma.userProblemProgress.upsert({
    where: {
      userId_problemId: { userId: guard.actor.id, problemId: problem.id },
    },
    update: { isBookmarked: nextBookmarked },
    create: {
      userId: guard.actor.id,
      problemId: problem.id,
      isBookmarked: nextBookmarked,
    },
  });

  return NextResponse.json({ isBookmarked: nextBookmarked });
}
