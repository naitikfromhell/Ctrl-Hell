import type { Difficulty, ProgrammingLanguage, SubmissionVerdict } from "@prisma/client";
import { prisma } from "./prisma";
import { DSA_TOPICS } from "../../prisma/problems/types";
import { ensureCurrentWeeklyMissions, ensureTodayDailyChallenge } from "./challenges";
import { evaluatePracticeReminder } from "./notifications";
import { getRecommendedProblems } from "./problems-service";
import { getXpProgressToNextRank } from "./hell-rank";

export interface UserAnalyticsData {
  totalSolved: number;
  totalProblems: number;
  difficultyCounts: Record<Difficulty, { solved: number; total: number }>;
  totalSubmissions: number;
  acceptedSubmissions: number;
  acceptanceRate: number | null;
  topicMastery: Array<{ topic: string; solved: number; total: number; pct: number }>;
  weakTopics: Array<{ topic: string; solved: number; total: number; pct: number }>;
  languageStats: Array<{
    language: ProgrammingLanguage;
    submissions: number;
    accepted: number;
  }>;
  heatmapDays: Array<{ date: string; count: number }>;
  recentSubmissions: Array<{
    id: string;
    problemSlug: string;
    problemTitle: string;
    difficulty: Difficulty;
    language: ProgrammingLanguage;
    verdict: SubmissionVerdict;
    executionTimeMs: number | null;
    createdAt: string;
  }>;
  achievements: Array<{
    slug: string;
    title: string;
    description: string;
    category: string;
    xpBonus: number;
    unlockedAt: string | null;
  }>;
  contestHistory: Array<{
    contestSlug: string;
    contestTitle: string;
    rank: number | null;
    score: number;
    ratingBefore: number | null;
    ratingAfter: number | null;
    startsAt: string;
  }>;
}

export async function getUserAnalytics(userId: string): Promise<UserAnalyticsData> {
  const sinceDate = new Date();
  sinceDate.setUTCDate(sinceDate.getUTCDate() - 180);

  const [
    publishedProblems,
    solvedProgress,
    allSubmissions,
    allAchievements,
    userAchievements,
    contestEntries,
  ] = await Promise.all([
    prisma.problem.findMany({
      where: { isPublished: true, isCustom: false },
      select: { id: true, difficulty: true, topics: true },
    }),
    prisma.userProblemProgress.findMany({
      where: { userId, status: "SOLVED" },
      select: {
        problemId: true,
        problem: { select: { difficulty: true, topics: true } },
      },
    }),
    prisma.submission.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        language: true,
        verdict: true,
        executionTimeMs: true,
        createdAt: true,
        problem: {
          select: { slug: true, title: true, difficulty: true },
        },
      },
    }),
    prisma.achievement.findMany({ orderBy: { xpBonus: "asc" } }),
    prisma.userAchievement.findMany({
      where: { userId },
      select: { achievementId: true, unlockedAt: true },
    }),
    prisma.contestParticipant.findMany({
      where: { userId },
      orderBy: { registeredAt: "desc" },
      select: {
        rank: true,
        score: true,
        ratingBefore: true,
        ratingAfter: true,
        contest: { select: { slug: true, title: true, startsAt: true } },
      },
    }),
  ]);

  const difficultyCounts: Record<Difficulty, { solved: number; total: number }> = {
    EASY: { solved: 0, total: 0 },
    MEDIUM: { solved: 0, total: 0 },
    HARD: { solved: 0, total: 0 },
  };
  const topicTotals = new Map<string, { solved: number; total: number }>();
  for (const topic of DSA_TOPICS) topicTotals.set(topic, { solved: 0, total: 0 });

  for (const p of publishedProblems) {
    difficultyCounts[p.difficulty].total += 1;
    for (const t of p.topics) {
      const entry = topicTotals.get(t);
      if (entry) entry.total += 1;
    }
  }

  for (const s of solvedProgress) {
    difficultyCounts[s.problem.difficulty].solved += 1;
    for (const t of s.problem.topics) {
      const entry = topicTotals.get(t);
      if (entry) entry.solved += 1;
    }
  }

  const topicMastery = [...topicTotals.entries()]
    .map(([topic, data]) => ({
      topic,
      solved: data.solved,
      total: data.total,
      pct: data.total > 0 ? Math.round((data.solved / data.total) * 100) : 0,
    }))
    .sort((a, b) => b.pct - a.pct || b.solved - a.solved || a.topic.localeCompare(b.topic));

  const weakTopics = [...topicMastery]
    .filter((t) => t.total > 0)
    .sort((a, b) => a.pct - b.pct || a.solved - b.solved)
    .slice(0, 4);

  const langMap = new Map<
    ProgrammingLanguage,
    { submissions: number; accepted: number }
  >();
  const dayCounts = new Map<string, number>();
  let acceptedSubmissions = 0;

  for (const sub of allSubmissions) {
    if (sub.verdict === "ACCEPTED") acceptedSubmissions += 1;
    const prev = langMap.get(sub.language) ?? { submissions: 0, accepted: 0 };
    prev.submissions += 1;
    if (sub.verdict === "ACCEPTED") prev.accepted += 1;
    langMap.set(sub.language, prev);

    if (sub.createdAt >= sinceDate) {
      const dayKey = sub.createdAt.toISOString().slice(0, 10);
      dayCounts.set(dayKey, (dayCounts.get(dayKey) ?? 0) + 1);
    }
  }

  // Build continuous 182-day (26-week) heatmap grid ending today
  const heatmapDays: Array<{ date: string; count: number }> = [];
  const todayUtc = new Date();
  for (let offset = 181; offset >= 0; offset -= 1) {
    const d = new Date(
      Date.UTC(
        todayUtc.getUTCFullYear(),
        todayUtc.getUTCMonth(),
        todayUtc.getUTCDate() - offset,
      ),
    );
    const key = d.toISOString().slice(0, 10);
    heatmapDays.push({ date: key, count: dayCounts.get(key) ?? 0 });
  }

  const unlockedMap = new Map(
    userAchievements.map((ua) => [ua.achievementId, ua.unlockedAt.toISOString()]),
  );

  return {
    totalSolved: solvedProgress.length,
    totalProblems: publishedProblems.length,
    difficultyCounts,
    totalSubmissions: allSubmissions.length,
    acceptedSubmissions,
    acceptanceRate:
      allSubmissions.length > 0
        ? Number(((acceptedSubmissions / allSubmissions.length) * 100).toFixed(1))
        : null,
    topicMastery,
    weakTopics,
    languageStats: [...langMap.entries()]
      .map(([language, stats]) => ({ language, ...stats }))
      .sort((a, b) => b.submissions - a.submissions),
    heatmapDays,
    recentSubmissions: allSubmissions.slice(0, 10).map((s) => ({
      id: s.id,
      problemSlug: s.problem.slug,
      problemTitle: s.problem.title,
      difficulty: s.problem.difficulty,
      language: s.language,
      verdict: s.verdict,
      executionTimeMs: s.executionTimeMs,
      createdAt: s.createdAt.toISOString(),
    })),
    achievements: allAchievements.map((ach) => ({
      slug: ach.slug,
      title: ach.title,
      description: ach.description,
      category: ach.category,
      xpBonus: ach.xpBonus,
      unlockedAt: unlockedMap.get(ach.id) ?? null,
    })),
    contestHistory: contestEntries.map((c) => ({
      contestSlug: c.contest.slug,
      contestTitle: c.contest.title,
      rank: c.rank,
      score: c.score,
      ratingBefore: c.ratingBefore,
      ratingAfter: c.ratingAfter,
      startsAt: c.contest.startsAt.toISOString(),
    })),
  };
}

export async function getLeaderboard(page = 1, pageSize = 25) {
  const safePage = Math.max(1, page);
  const safeSize = Math.min(50, Math.max(10, pageSize));

  const where = { isBanned: false };
  const [total, users] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      orderBy: [{ xp: "desc" }, { contestRating: "desc" }, { createdAt: "asc" }],
      skip: (safePage - 1) * safeSize,
      take: safeSize,
      select: {
        id: true,
        name: true,
        username: true,
        isProfilePublic: true,
        xp: true,
        hellRankLevel: true,
        currentStreak: true,
        contestRating: true,
        _count: {
          select: {
            problemProgress: { where: { status: "SOLVED" } },
          },
        },
      },
    }),
  ]);

  return {
    total,
    page: safePage,
    totalPages: Math.max(1, Math.ceil(total / safeSize)),
    items: users.map((u, idx) => ({
      rank: (safePage - 1) * safeSize + idx + 1,
      username: u.username,
      name: u.isProfilePublic ? u.name : null,
      isProfilePublic: u.isProfilePublic,
      xp: u.xp,
      hellRank: getXpProgressToNextRank(u.xp).current,
      solvedCount: u._count.problemProgress,
      currentStreak: u.currentStreak,
      contestRating: u.contestRating,
    })),
  };
}

export async function getRoadmapsWithProgress(userId?: string | null) {
  const roadmaps = await prisma.studyRoadmap.findMany({
    where: { isPublished: true },
    orderBy: { orderIndex: "asc" },
    include: {
      items: {
        orderBy: { orderIndex: "asc" },
        select: { id: true, problemId: true },
      },
    },
  });

  if (!userId) {
    return roadmaps.map((rm) => ({
      id: rm.id,
      slug: rm.slug,
      title: rm.title,
      description: rm.description,
      category: rm.category,
      estimatedDays: rm.estimatedDays,
      totalItems: rm.items.length,
      completedItems: 0,
      progressPct: 0,
      enrolled: false,
    }));
  }

  const [solvedRows, enrollments] = await Promise.all([
    prisma.userProblemProgress.findMany({
      where: { userId, status: "SOLVED" },
      select: { problemId: true },
    }),
    prisma.userRoadmapEnrollment.findMany({
      where: { userId },
      select: { roadmapId: true, completedItemIds: true },
    }),
  ]);

  const solvedSet = new Set(solvedRows.map((s) => s.problemId));
  const enrollmentMap = new Map(
    enrollments.map((e) => [e.roadmapId, new Set(e.completedItemIds)]),
  );

  return roadmaps.map((rm) => {
    const manualSet = enrollmentMap.get(rm.id);
    const completed = rm.items.filter(
      (item) =>
        (item.problemId && solvedSet.has(item.problemId)) ||
        manualSet?.has(item.id),
    ).length;
    const total = rm.items.length;

    return {
      id: rm.id,
      slug: rm.slug,
      title: rm.title,
      description: rm.description,
      category: rm.category,
      estimatedDays: rm.estimatedDays,
      totalItems: total,
      completedItems: completed,
      progressPct: total > 0 ? Math.round((completed / total) * 100) : 0,
      enrolled: Boolean(manualSet),
    };
  });
}

export async function getDeveloperDashboardData(userId: string) {
  const [
    user,
    analytics,
    dailyChallenge,
    missions,
    missionProgressRows,
    roadmaps,
    recommendations,
    continueAttempted,
    upcomingContests,
    practiceReminder,
  ] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: {
        name: true,
        username: true,
        xp: true,
        hellRankLevel: true,
        currentStreak: true,
        longestStreak: true,
        contestRating: true,
      },
    }),
    getUserAnalytics(userId),
    ensureTodayDailyChallenge(),
    ensureCurrentWeeklyMissions(),
    prisma.userMissionProgress.findMany({
      where: { userId },
      select: { missionId: true, progressCount: true, completedAt: true },
    }),
    getRoadmapsWithProgress(userId),
    getRecommendedProblems(userId),
    prisma.userProblemProgress.findFirst({
      where: { userId, status: "ATTEMPTED" },
      orderBy: { lastAttemptAt: "desc" },
      select: {
        lastAttemptAt: true,
        problem: {
          select: { slug: true, title: true, difficulty: true, topics: true },
        },
      },
    }),
    prisma.contest.findMany({
      where: { isPublished: true, endsAt: { gte: new Date() } },
      orderBy: { startsAt: "asc" },
      take: 3,
      select: { slug: true, title: true, startsAt: true, endsAt: true, isRated: true },
    }),
    evaluatePracticeReminder(prisma, userId),
  ]);

  let dailySolved = false;
  if (dailyChallenge) {
    const prog = await prisma.userProblemProgress.findUnique({
      where: {
        userId_problemId: {
          userId,
          problemId: dailyChallenge.problem.id,
        },
      },
      select: { status: true },
    });
    dailySolved = prog?.status === "SOLVED";
  }

  const missionProgressMap = new Map(
    missionProgressRows.map((m) => [m.missionId, m]),
  );

  return {
    user,
    rankProgress: getXpProgressToNextRank(user?.xp ?? 0),
    analytics,
    dailyChallenge: dailyChallenge
      ? {
          date: dailyChallenge.date.toISOString().slice(0, 10),
          bonusXp: dailyChallenge.bonusXp,
          solved: dailySolved,
          problem: dailyChallenge.problem,
        }
      : null,
    missions: missions.map((m) => {
      const prog = missionProgressMap.get(m.id);
      return {
        id: m.id,
        title: m.title,
        description: m.description,
        targetCount: m.targetCount,
        bonusXp: m.bonusXp,
        progressCount: Math.min(m.targetCount, prog?.progressCount ?? 0),
        completed: Boolean(prog?.completedAt),
      };
    }),
    roadmaps,
    recommendations,
    continueSolving: continueAttempted?.problem ?? null,
    upcomingContests: upcomingContests.map((c) => ({
      slug: c.slug,
      title: c.title,
      startsAt: c.startsAt.toISOString(),
      endsAt: c.endsAt.toISOString(),
      isRated: c.isRated,
    })),
    practiceReminder,
  };
}
