import { prisma } from "./prisma";
import { toUtcDateOnly } from "./gamification";

function getUtcWeekStart(date: Date): Date {
  const utcDay = date.getUTCDay(); // 0=Sun..6=Sat
  const diffToMonday = utcDay === 0 ? 6 : utcDay - 1;
  const d = toUtcDateOnly(date);
  d.setUTCDate(d.getUTCDate() - diffToMonday);
  return d;
}

/**
 * Ensures a real DailyChallenge row exists in PostgreSQL for today's UTC date,
 * deterministically cycling across published problems.
 */
export async function ensureTodayDailyChallenge() {
  const today = toUtcDateOnly(new Date());
  const existing = await prisma.dailyChallenge.findUnique({
    where: { date: today },
    include: {
      problem: {
        select: {
          id: true,
          slug: true,
          title: true,
          difficulty: true,
          topics: true,
          xpReward: true,
        },
      },
    },
  });
  if (existing) return existing;

  const published = await prisma.problem.findMany({
    where: { isPublished: true, isCustom: false },
    orderBy: { slug: "asc" },
    select: { id: true },
  });
  if (published.length === 0) return null;

  const dayEpochIndex = Math.floor(today.getTime() / 86_400_000);
  const chosen = published[dayEpochIndex % published.length];

  return prisma.dailyChallenge.upsert({
    where: { date: today },
    update: {},
    create: {
      date: today,
      problemId: chosen.id,
      bonusXp: 30,
    },
    include: {
      problem: {
        select: {
          id: true,
          slug: true,
          title: true,
          difficulty: true,
          topics: true,
          xpReward: true,
        },
      },
    },
  });
}

/**
 * Ensures active weekly missions exist for the current UTC week.
 */
export async function ensureCurrentWeeklyMissions() {
  const weekStart = getUtcWeekStart(new Date());
  const weekIso = weekStart.toISOString().slice(0, 10);

  const specs = [
    {
      slug: `week-${weekIso}-grind-5`,
      title: "Weekly Sprint: 5 Problems",
      description: "Solve 5 new coding problems this week across any topic.",
      targetCount: 5,
      topicFilter: null,
      bonusXp: 120,
    },
    {
      slug: `week-${weekIso}-dp-focus`,
      title: "State Transition Focus",
      description: "Solve 2 Dynamic Programming problems this week.",
      targetCount: 2,
      topicFilter: "Dynamic Programming",
      bonusXp: 100,
    },
    {
      slug: `week-${weekIso}-graph-focus`,
      title: "Topology Expedition",
      description: "Solve 2 Graphs problems this week.",
      targetCount: 2,
      topicFilter: "Graphs",
      bonusXp: 100,
    },
  ];

  for (const spec of specs) {
    await prisma.weeklyMission.upsert({
      where: { slug: spec.slug },
      update: {},
      create: {
        weekStart,
        ...spec,
      },
    });
  }

  return prisma.weeklyMission.findMany({
    where: { weekStart },
    orderBy: { slug: "asc" },
  });
}
