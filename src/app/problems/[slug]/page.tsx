import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { AssistantLanguage, ProgrammingLanguage } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentActor } from "@/lib/rbac";
import { getPublicProblemBySlug } from "@/lib/problems-service";
import {
  ProblemWorkspace,
  type ProblemDetailPayload,
} from "@/components/problems/ProblemWorkspace";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const row = await prisma.problem.findUnique({
    where: { slug },
    select: { title: true, isPublished: true },
  });
  return {
    title: row && row.isPublished ? row.title : "Challenge",
  };
}

export default async function ProblemDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ contest?: string }>;
}) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const actor = await getCurrentActor();
  const problem = await getPublicProblemBySlug(
    slug,
    actor?.id,
    actor?.role === "ADMIN",
  );
  if (!problem) {
    notFound();
  }

  let preferredLanguage: ProgrammingLanguage = "CPP20";
  let editorFontSize = 14;
  let editorTabSize = 2;
  let defaultHellbotLanguage: AssistantLanguage = "ENGLISH";

  if (actor) {
    const prefs = await prisma.userPreferences.findUnique({
      where: { userId: actor.id },
      select: {
        preferredLanguage: true,
        editorFontSize: true,
        editorTabSize: true,
        hellbotLanguage: true,
      },
    });
    if (prefs) {
      preferredLanguage = prefs.preferredLanguage;
      editorFontSize = prefs.editorFontSize;
      editorTabSize = prefs.editorTabSize;
      defaultHellbotLanguage = prefs.hellbotLanguage;
    }
  }

  const payload: ProblemDetailPayload = {
    id: problem.id,
    slug: problem.slug,
    title: problem.title,
    statement: problem.statement,
    inputFormat: problem.inputFormat,
    outputFormat: problem.outputFormat,
    constraints: problem.constraints,
    difficulty: problem.difficulty,
    topics: problem.topics,
    examples: problem.examples as ProblemDetailPayload["examples"],
    hints: problem.hints as string[],
    timeComplexity: problem.timeComplexity,
    spaceComplexity: problem.spaceComplexity,
    timeLimitMs: problem.timeLimitMs,
    memoryLimitMb: problem.memoryLimitMb,
    xpReward: problem.xpReward,
    starterCodes: problem.starterCodes,
    testCases: problem.testCases,
    progress: problem.progress,
    recentSubmissions: problem.recentSubmissions,
  };

  return (
    <ProblemWorkspace
      problem={payload}
      initialLanguage={preferredLanguage}
      initialFontSize={editorFontSize}
      initialTabSize={editorTabSize}
      isAuthenticated={Boolean(actor)}
      currentUserId={actor?.id}
      defaultHellbotLanguage={defaultHellbotLanguage}
      contestSlug={query.contest?.trim() || undefined}
    />
  );
}
