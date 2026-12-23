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
  const roadmap = await prisma.studyRoadmap.findUnique({
    where: { slug },
    select: { id: true, isPublished: true },
  });

  if (!roadmap || !roadmap.isPublished) {
    return NextResponse.json({ error: "Roadmap not found." }, { status: 404 });
  }

  const enrollment = await prisma.userRoadmapEnrollment.upsert({
    where: {
      userId_roadmapId: { userId: guard.actor.id, roadmapId: roadmap.id },
    },
    update: {},
    create: {
      userId: guard.actor.id,
      roadmapId: roadmap.id,
      completedItemIds: [],
    },
  });

  return NextResponse.json({ enrolled: true, enrollment });
}
