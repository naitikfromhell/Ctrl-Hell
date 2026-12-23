import {
  Difficulty,
  Prisma,
  ProblemProgressStatus,
  UserRole,
  type SubmissionVerdict,
} from "@prisma/client";
import { prisma } from "./prisma";
import { DSA_TOPICS } from "../../prisma/problems/types";

export interface CatalogQuery {
  userId?: string | null;
  q?: string;
  topic?: string;
  difficulty?: Difficulty | "";
  status?: ProblemProgressStatus | "";
  bookmarked?: boolean;
  page?: number;
  pageSize?: number;
}

export async function listProblemsForCatalog(query: CatalogQuery) {
  const page = Math.max(1, query.page ?? 1);
  const pageSize = Math.min(50, Math.max(5, query.pageSize ?? 20));
  const where: Prisma.ProblemWhereInput = {
    isPublished: true,
    isCustom: false,
  };

  if (query.q && query.q.trim()) {
    const term = query.q.trim();
    where.OR = [
      { title: { contains: term, mode: "insensitive" } },
      { slug: { contains: term, mode: "insensitive" } },
      { topics: { has: term } },
    ];
  }

  if (query.topic && query.topic.trim()) {
    where.topics = { has: query.topic.trim() };
  }

  if (query.difficulty) {
    where.difficulty = query.difficulty;
  }

  if (query.userId && (query.status || query.bookmarked)) {
    if (query.status === "UNATTEMPTED") {
      where.userProgress = {
        none: { userId: query.userId, status: { in: ["ATTEMPTED", "SOLVED"] } },
      };
    } else if (query.status) {
      where.userProgress = {
        some: {
          userId: query.userId,
          status: query.status,
          ...(query.bookmarked ? { isBookmarked: true } : {}),
        },
      };
    } else if (query.bookmarked) {
      where.userProgress = {
        some: { userId: query.userId, isBookmarked: true },
      };
    }
  }

  const [total, problems] = await Promise.all([
    prisma.problem.count({ where }),
    prisma.problem.findMany({
      where,
      orderBy: [{ difficulty: "asc" }, { createdAt: "asc" }, { title: "asc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        slug: true,
        title: true,
        difficulty: true,
        topics: true,
        xpReward: true,
        timeLimitMs: true,
        memoryLimitMb: true,
        ...(query.userId
          ? {
              userProgress: {
                where: { userId: query.userId },
                select: {
                  status: true,
                  isBookmarked: true,
                },
              },
            }
          : {}),
      },
    }),
  ]);

  return {
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
    items: problems.map((p) => {
      const progress =
        "userProgress" in p && Array.isArray(p.userProgress)
          ? p.userProgress[0]
          : undefined;
      return {
        id: p.id,
        slug: p.slug,
        title: p.title,
        difficulty: p.difficulty,
        topics: p.topics,
        xpReward: p.xpReward,
        timeLimitMs: p.timeLimitMs,
        memoryLimitMb: p.memoryLimitMb,
        status: (progress?.status ?? "UNATTEMPTED") as ProblemProgressStatus,
        isBookmarked: Boolean(progress?.isBookmarked),
      };
    }),
  };
}

export async function getRecommendedProblems(userId?: string | null) {
  if (!userId) {
    return prisma.problem.findMany({
      where: { isPublished: true, isCustom: false, difficulty: "EASY" },
      orderBy: { createdAt: "asc" },
      take: 3,
      select: {
        slug: true,
        title: true,
        difficulty: true,
        topics: true,
        xpReward: true,
      },
    });
  }

  const solvedRows = await prisma.userProblemProgress.findMany({
    where: { userId, status: "SOLVED" },
    select: {
      problemId: true,
      problem: { select: { topics: true } },
    },
  });

  const solvedIds = new Set(solvedRows.map((r) => r.problemId));
  const topicSolvedCount = new Map<string, number>();
  for (const topic of DSA_TOPICS) topicSolvedCount.set(topic, 0);
  for (const row of solvedRows) {
    for (const t of row.problem.topics) {
      topicSolvedCount.set(t, (topicSolvedCount.get(t) ?? 0) + 1);
    }
  }

  const leastPracticedTopics = [...topicSolvedCount.entries()]
    .sort((a, b) => a[1] - b[1])
    .slice(0, 4)
    .map(([t]) => t);

  const preferredDifficulty: Difficulty =
    solvedIds.size < 5 ? "EASY" : solvedIds.size < 20 ? "MEDIUM" : "HARD";

  const candidates = await prisma.problem.findMany({
    where: {
      isPublished: true,
      isCustom: false,
      id: { notIn: [...solvedIds] },
      topics: { hasSome: leastPracticedTopics },
    },
    orderBy: [{ difficulty: "asc" }, { createdAt: "asc" }],
    take: 12,
    select: {
      slug: true,
      title: true,
      difficulty: true,
      topics: true,
      xpReward: true,
    },
  });

  const sorted = candidates.sort((a, b) => {
    const aMatch = a.difficulty === preferredDifficulty ? 0 : 1;
    const bMatch = b.difficulty === preferredDifficulty ? 0 : 1;
    return aMatch - bMatch;
  });

  return sorted.slice(0, 3);
}

export async function getPublicProblemBySlug(
  slug: string,
  userId?: string | null,
  isAdmin = false,
) {
  const problem = await prisma.problem.findUnique({
    where: { slug },
    select: {
      id: true,
      slug: true,
      title: true,
      statement: true,
      inputFormat: true,
      outputFormat: true,
      constraints: true,
      difficulty: true,
      topics: true,
      examples: true,
      hints: true,
      timeComplexity: true,
      spaceComplexity: true,
      timeLimitMs: true,
      memoryLimitMb: true,
      xpReward: true,
      isPublished: true,
      isCustom: true,
      authorId: true,
      starterCodes: {
        select: {
          language: true,
          code: true,
        },
      },
      testCases: {
        where: { isPublic: true },
        orderBy: { orderIndex: "asc" },
        select: {
          id: true,
          input: true,
          expectedOutput: true,
          explanation: true,
          orderIndex: true,
        },
      },
    },
  });

  if (!problem) {
    return null;
  }
  const canViewCustom =
    problem.isCustom && (problem.authorId === userId || isAdmin);
  if (!problem.isPublished && !isAdmin && !canViewCustom) {
    return null;
  }
  if (problem.isCustom && !canViewCustom && !problem.isPublished) {
    return null;
  }

  let progress: {
    status: ProblemProgressStatus;
    isBookmarked: boolean;
    savedCode: Record<string, string> | null;
    attemptsCount: number;
  } | null = null;

  let recentSubmissions: Array<{
    id: string;
    language: string;
    verdict: SubmissionVerdict;
    passedCount: number;
    totalCount: number;
    executionTimeMs: number | null;
    peakMemoryKb: number | null;
    createdAt: string;
  }> = [];

  if (userId) {
    const [progRow, subRows] = await Promise.all([
      prisma.userProblemProgress.findUnique({
        where: { userId_problemId: { userId, problemId: problem.id } },
        select: {
          status: true,
          isBookmarked: true,
          savedCode: true,
          attemptsCount: true,
        },
      }),
      prisma.submission.findMany({
        where: { userId, problemId: problem.id },
        orderBy: { createdAt: "desc" },
        take: 15,
        select: {
          id: true,
          language: true,
          verdict: true,
          passedCount: true,
          totalCount: true,
          executionTimeMs: true,
          peakMemoryKb: true,
          createdAt: true,
        },
      }),
    ]);

    if (progRow) {
      progress = {
        status: progRow.status,
        isBookmarked: progRow.isBookmarked,
        savedCode:
          progRow.savedCode && typeof progRow.savedCode === "object"
            ? (progRow.savedCode as Record<string, string>)
            : null,
        attemptsCount: progRow.attemptsCount,
      };
    }

    recentSubmissions = subRows.map((s) => ({
      ...s,
      createdAt: s.createdAt.toISOString(),
    }));
  }

  return {
    ...problem,
    progress: progress ?? {
      status: "UNATTEMPTED" as ProblemProgressStatus,
      isBookmarked: false,
      savedCode: null,
      attemptsCount: 0,
    },
    recentSubmissions,
  };
}

export async function getProtectedEditorialAndSolution(
  slug: string,
  actor: { id: string; role: UserRole },
) {
  const problem = await prisma.problem.findUnique({
    where: { slug },
    select: {
      id: true,
      isPublished: true,
      isCustom: true,
      authorId: true,
      editorial: true,
      timeComplexity: true,
      spaceComplexity: true,
      referenceSolution: true,
      referenceLanguage: true,
    },
  });

  if (
    !problem ||
    (!problem.isPublished &&
      actor.role !== UserRole.ADMIN &&
      !(problem.isCustom && problem.authorId === actor.id))
  ) {
    return null;
  }

  let canSeeSolution =
    actor.role === UserRole.ADMIN ||
    (problem.isCustom && problem.authorId === actor.id);
  if (!canSeeSolution) {
    const progress = await prisma.userProblemProgress.findUnique({
      where: { userId_problemId: { userId: actor.id, problemId: problem.id } },
      select: { status: true },
    });
    canSeeSolution = progress?.status === "SOLVED";
  }

  return {
    editorial: problem.editorial,
    timeComplexity: problem.timeComplexity,
    spaceComplexity: problem.spaceComplexity,
    solutionUnlocked: canSeeSolution,
    referenceLanguage: canSeeSolution ? problem.referenceLanguage : null,
    referenceSolution: canSeeSolution ? problem.referenceSolution : null,
  };
}

export function redactSubmissionForViewer<
  T extends {
    id: string;
    language: string;
    verdict: SubmissionVerdict;
    passedCount: number;
    totalCount: number;
    executionTimeMs: number | null;
    peakMemoryKb: number | null;
    compileOutput: string | null;
    runtimeError: string | null;
    createdAt: Date | string;
    completedAt: Date | string | null;
    testResults: Array<{
      orderIndex: number;
      isPublic: boolean;
      verdict: SubmissionVerdict;
      executionTimeMs: number | null;
      peakMemoryKb: number | null;
      actualOutput: string | null;
      errorOutput: string | null;
      testCase?: {
        input: string;
        expectedOutput: string;
      } | null;
    }>;
  },
>(submission: T) {
  return {
    id: submission.id,
    language: submission.language,
    verdict: submission.verdict,
    passedCount: submission.passedCount,
    totalCount: submission.totalCount,
    executionTimeMs: submission.executionTimeMs,
    peakMemoryKb: submission.peakMemoryKb,
    compileOutput: submission.compileOutput,
    runtimeError: submission.runtimeError,
    createdAt:
      submission.createdAt instanceof Date
        ? submission.createdAt.toISOString()
        : submission.createdAt,
    completedAt:
      submission.completedAt instanceof Date
        ? submission.completedAt.toISOString()
        : submission.completedAt,
    testResults: submission.testResults.map((tr) =>
      tr.isPublic
        ? {
            orderIndex: tr.orderIndex,
            isPublic: true,
            verdict: tr.verdict,
            executionTimeMs: tr.executionTimeMs,
            peakMemoryKb: tr.peakMemoryKb,
            input: tr.testCase?.input ?? "",
            expectedOutput: tr.testCase?.expectedOutput ?? "",
            actualOutput: tr.actualOutput,
            errorOutput: tr.errorOutput,
          }
        : {
            orderIndex: tr.orderIndex,
            isPublic: false,
            verdict: tr.verdict,
            executionTimeMs: tr.executionTimeMs,
            peakMemoryKb: tr.peakMemoryKb,
          },
    ),
  };
}
