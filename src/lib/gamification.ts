import type { Prisma } from "@prisma/client";
import { getHellRankForXp } from "./hell-rank";
import { createNotification } from "./notifications";

export function toUtcDateOnly(date: Date): Date {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  );
}

export function computeNextStreak(params: {
  currentStreak: number;
  longestStreak: number;
  lastSolvedAt: Date | null;
  now: Date;
}): { currentStreak: number; longestStreak: number } {
  const today = toUtcDateOnly(params.now);
  if (!params.lastSolvedAt) {
    return {
      currentStreak: 1,
      longestStreak: Math.max(params.longestStreak, 1),
    };
  }

  const lastDay = toUtcDateOnly(params.lastSolvedAt);
  const diffDays = Math.round(
    (today.getTime() - lastDay.getTime()) / 86_400_000,
  );

  if (diffDays <= 0) {
    return {
      currentStreak: Math.max(1, params.currentStreak),
      longestStreak: Math.max(params.longestStreak, params.currentStreak, 1),
    };
  }

  const nextStreak = diffDays === 1 ? params.currentStreak + 1 : 1;
  return {
    currentStreak: nextStreak,
    longestStreak: Math.max(params.longestStreak, nextStreak),
  };
}

/**
 * Applies anti-XP-farming progression inside the submission transaction:
 * - Problem base XP awarded ONLY on the user's first ACCEPTED solve of that problem.
 * - Daily Challenge bonus awarded at most once per day on ACCEPTED.
 * - Updates daily/longest coding streak, active weekly missions, achievements, and Hell Rank tier.
 */
export async function applyAcceptedGamification(
  tx: Prisma.TransactionClient,
  params: {
    userId: string;
    problemId: string;
    submissionId: string;
    wasAlreadySolved: boolean;
    now: Date;
  },
): Promise<{ xpAwarded: number; unlockedAchievements: string[] }> {
  const { userId, problemId, submissionId, wasAlreadySolved, now } = params;

  const currentSub = await tx.submission.findUnique({
    where: { id: submissionId },
    select: { xpAwarded: true },
  });
  if (currentSub && currentSub.xpAwarded > 0) {
    return { xpAwarded: 0, unlockedAchievements: [] };
  }

  const [user, problem] = await Promise.all([
    tx.user.findUnique({
      where: { id: userId },
      select: {
        xp: true,
        hellRankLevel: true,
        currentStreak: true,
        longestStreak: true,
        lastSolvedAt: true,
      },
    }),
    tx.problem.findUnique({
      where: { id: problemId },
      select: { xpReward: true, topics: true, difficulty: true },
    }),
  ]);

  if (!user || !problem) {
    return { xpAwarded: 0, unlockedAchievements: [] };
  }

  let totalXpGained = 0;

  // 1. First-time solve XP (anti-farming)
  if (!wasAlreadySolved) {
    totalXpGained += problem.xpReward;
  }

  // 2. Daily challenge bonus (only once on today's UTC date)
  const todayUtc = toUtcDateOnly(now);
  const daily = await tx.dailyChallenge.findUnique({
    where: { date: todayUtc },
    select: { problemId: true, bonusXp: true },
  });

  if (daily && daily.problemId === problemId) {
    const priorDailyAc = await tx.submission.count({
      where: {
        userId,
        problemId,
        verdict: "ACCEPTED",
        id: { not: submissionId },
        createdAt: { gte: todayUtc },
      },
    });
    if (priorDailyAc === 0) {
      totalXpGained += daily.bonusXp;
    }
  }

  // 3. Streak update
  const streak = computeNextStreak({
    currentStreak: user.currentStreak,
    longestStreak: user.longestStreak,
    lastSolvedAt: user.lastSolvedAt,
    now,
  });

  // 4. Weekly missions progress (only on newly solved unique problem)
  if (!wasAlreadySolved) {
    const activeMissions = await tx.weeklyMission.findMany({
      where: {
        weekStart: {
          lte: todayUtc,
          gte: new Date(todayUtc.getTime() - 7 * 86_400_000),
        },
      },
    });

    for (const mission of activeMissions) {
      if (
        mission.topicFilter &&
        !problem.topics.includes(mission.topicFilter)
      ) {
        continue;
      }

      const existingProgress = await tx.userMissionProgress.findUnique({
        where: { userId_missionId: { userId, missionId: mission.id } },
      });

      if (existingProgress?.completedAt) continue;

      const nextCount = (existingProgress?.progressCount ?? 0) + 1;
      const justCompleted = nextCount >= mission.targetCount;

      await tx.userMissionProgress.upsert({
        where: { userId_missionId: { userId, missionId: mission.id } },
        update: {
          progressCount: nextCount,
          completedAt: justCompleted ? now : null,
        },
        create: {
          userId,
          missionId: mission.id,
          progressCount: nextCount,
          completedAt: justCompleted ? now : null,
        },
      });

      if (justCompleted) {
        totalXpGained += mission.bonusXp;
      }
    }
  }

  // 5. Evaluate Achievements
  const [allAchievements, unlockedRows, solvedProgress, distinctLangs] =
    await Promise.all([
      tx.achievement.findMany(),
      tx.userAchievement.findMany({
        where: { userId },
        select: { achievementId: true },
      }),
      tx.userProblemProgress.findMany({
        where: { userId, status: "SOLVED" },
        select: {
          attemptsCount: true,
          problem: { select: { difficulty: true, topics: true } },
        },
      }),
      tx.submission.findMany({
        where: { userId, verdict: "ACCEPTED" },
        distinct: ["language"],
        select: { language: true },
      }),
    ]);

  const alreadyUnlocked = new Set(unlockedRows.map((u) => u.achievementId));
  const solvedCount = solvedProgress.length;
  const hardSolvedCount = solvedProgress.filter(
    (s) => s.problem.difficulty === "HARD",
  ).length;
  const oneShotCount = solvedProgress.filter(
    (s) => s.attemptsCount === 1,
  ).length;

  const unlockedAchievementIds: string[] = [];
  const unlockedAchievementSlugs: string[] = [];

  for (const ach of allAchievements) {
    if (alreadyUnlocked.has(ach.id)) continue;
    const criteria = ach.criteria as Record<string, unknown>;
    const type = criteria.type;
    const count = Number(criteria.count ?? 0);
    let earned = false;

    if (type === "problems_solved") {
      earned = solvedCount >= count;
    } else if (type === "distinct_languages") {
      earned = distinctLangs.length >= count;
    } else if (type === "streak_days") {
      earned = streak.currentStreak >= count;
    } else if (type === "one_shot_accepts") {
      earned = oneShotCount >= count;
    } else if (type === "difficulty_solved") {
      earned = hardSolvedCount >= count;
    } else if (type === "topic_solved") {
      const targetTopics = Array.isArray(criteria.topics)
        ? (criteria.topics as string[])
        : [];
      const matching = solvedProgress.filter((s) =>
        s.problem.topics.some((t) => targetTopics.includes(t)),
      ).length;
      earned = matching >= count;
    }

    if (earned) {
      unlockedAchievementIds.push(ach.id);
      unlockedAchievementSlugs.push(ach.slug);
      totalXpGained += ach.xpBonus;
    }
  }

  if (unlockedAchievementIds.length > 0) {
    await tx.userAchievement.createMany({
      data: unlockedAchievementIds.map((achievementId) => ({
        userId,
        achievementId,
        unlockedAt: now,
      })),
      skipDuplicates: true,
    });
  }

  // 6. Persist XP, Hell Rank, Streak, Notifications, and Submission xpAwarded
  const finalXp = user.xp + totalXpGained;
  const nextRank = getHellRankForXp(finalXp);

  await tx.user.update({
    where: { id: userId },
    data: {
      xp: finalXp,
      hellRankLevel: nextRank.level,
      currentStreak: streak.currentStreak,
      longestStreak: streak.longestStreak,
      lastSolvedAt: now,
    },
  });

  if (nextRank.level > user.hellRankLevel) {
    await createNotification(tx, {
      userId,
      type: "RANK_UP",
      title: `Promoted to ${nextRank.name}`,
      message: `You crossed ${nextRank.minXp} XP and reached Hell Rank Tier ${nextRank.level}.`,
      linkUrl: "/dashboard",
    });
  }

  for (const achSlug of unlockedAchievementSlugs) {
    const ach = allAchievements.find((a) => a.slug === achSlug);
    if (ach) {
      await createNotification(tx, {
        userId,
        type: "ACHIEVEMENT",
        title: `Achievement Unlocked: ${ach.title}`,
        message: `${ach.description} (+${ach.xpBonus} XP)`,
        linkUrl: "/dashboard",
      });
    }
  }

  if (totalXpGained > 0) {
    await tx.submission.update({
      where: { id: submissionId },
      data: { xpAwarded: totalXpGained },
    });
  }

  return {
    xpAwarded: totalXpGained,
    unlockedAchievements: unlockedAchievementSlugs,
  };
}
