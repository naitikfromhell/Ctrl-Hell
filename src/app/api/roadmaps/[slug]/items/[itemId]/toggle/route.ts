import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/rbac";

export async function POST(
  _request: Request,
  context: { params: Promise<{ slug: string; itemId: string }> },
) {
  const guard = await requireApiAuth();
  if (!guard.ok) return guard.response;

  const { slug, itemId } = await context.params;
  const roadmap = await prisma.studyRoadmap.findUnique({
    where: { slug },
    include: { items: { select: { id: true } } },
  });

  if (!roadmap || !roadmap.isPublished) {
    return NextResponse.json({ error: "Roadmap not found." }, { status: 404 });
  }

  if (!roadmap.items.some((it) => it.id === itemId)) {
    return NextResponse.json({ error: "Roadmap item not found." }, { status: 404 });
  }

  const existing = await prisma.userRoadmapEnrollment.findUnique({
    where: {
      userId_roadmapId: { userId: guard.actor.id, roadmapId: roadmap.id },
    },
  });

  const currentIds = new Set(existing?.completedItemIds ?? []);
  let completed = false;
  if (currentIds.has(itemId)) {
    currentIds.delete(itemId);
    completed = false;
  } else {
    currentIds.add(itemId);
    completed = true;
  }

  await prisma.userRoadmapEnrollment.upsert({
    where: {
      userId_roadmapId: { userId: guard.actor.id, roadmapId: roadmap.id },
    },
    update: { completedItemIds: [...currentIds] },
    create: {
      userId: guard.actor.id,
      roadmapId: roadmap.id,
      completedItemIds: [...currentIds],
    },
  });

  return NextResponse.json({ completed, completedItemIds: [...currentIds] });
}
