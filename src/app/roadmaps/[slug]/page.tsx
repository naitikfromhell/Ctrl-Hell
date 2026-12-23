import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentActor } from "@/lib/rbac";
import { Badge } from "@/components/ui/Badge";
import { RoadmapDetailClient } from "@/components/roadmaps/RoadmapDetailClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const rm = await prisma.studyRoadmap.findUnique({
    where: { slug },
    select: { title: true },
  });
  return { title: rm?.title ?? "Study Roadmap" };
}

export default async function RoadmapDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const actor = await getCurrentActor();

  const roadmap = await prisma.studyRoadmap.findUnique({
    where: { slug },
    include: {
      items: {
        orderBy: { orderIndex: "asc" },
        include: {
          problem: {
            select: {
              id: true,
              slug: true,
              title: true,
              difficulty: true,
              xpReward: true,
            },
          },
        },
      },
    },
  });

  if (!roadmap || !roadmap.isPublished) {
    notFound();
  }

  let enrolled = false;
  const solvedSet = new Set<string>();
  const manualSet = new Set<string>();

  if (actor) {
    const [enrollment, solvedRows] = await Promise.all([
      prisma.userRoadmapEnrollment.findUnique({
        where: {
          userId_roadmapId: { userId: actor.id, roadmapId: roadmap.id },
        },
        select: { completedItemIds: true },
      }),
      prisma.userProblemProgress.findMany({
        where: { userId: actor.id, status: "SOLVED" },
        select: { problemId: true },
      }),
    ]);

    if (enrollment) {
      enrolled = true;
      for (const id of enrollment.completedItemIds) manualSet.add(id);
    }
    for (const s of solvedRows) solvedSet.add(s.problemId);
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="space-y-3 border-b border-line pb-6">
        <Link
          href="/roadmaps"
          className="inline-flex items-center gap-1.5 font-mono text-xs text-ink-secondary hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          All Roadmaps
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="orange">{roadmap.category}</Badge>
          <Badge variant="outline">{roadmap.estimatedDays} DAYS EST.</Badge>
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-ink">
          {roadmap.title}
        </h1>
        <p className="max-w-3xl text-sm text-ink-secondary">
          {roadmap.description}
        </p>
      </div>

      <RoadmapDetailClient
        slug={roadmap.slug}
        initialEnrolled={enrolled}
        isAuthenticated={Boolean(actor)}
        initialItems={roadmap.items.map((it) => ({
          id: it.id,
          orderIndex: it.orderIndex,
          title: it.title,
          lessonMarkdown: it.lessonMarkdown,
          solvedViaJudge: Boolean(it.problem && solvedSet.has(it.problem.id)),
          manuallyDone: manualSet.has(it.id),
          problem: it.problem
            ? {
                slug: it.problem.slug,
                title: it.problem.title,
                difficulty: it.problem.difficulty,
                xpReward: it.problem.xpReward,
              }
            : null,
        }))}
      />
    </div>
  );
}
