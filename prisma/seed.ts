import { PrismaClient, UserRole } from "@prisma/client";
import { HELL_RANKS } from "../src/lib/hell-rank";
import { hashPassword } from "../src/lib/password";
import { loadProductionJudgeCases, resolveSeedAdmin } from "./private-seed";
import { ALL_PROBLEMS } from "./problems";
import { buildStarterCodesForProblem } from "./problems/starter-gen";
import { getXpRewardForDifficulty } from "./problems/types";
import { STUDY_ROADMAPS_SEED } from "./roadmaps-seed";
import { CONTESTS_SEED } from "./contests-seed";

const prisma = new PrismaClient();

const ACHIEVEMENTS_SEED = [
  {
    slug: "first-blood",
    title: "First Blood",
    description: "Solve your very first coding challenge on Ctrl+Hell.",
    category: "MILESTONE",
    xpBonus: 25,
    iconKey: "flame",
    criteria: { type: "problems_solved", count: 1 },
  },
  {
    slug: "polyglot-initiate",
    title: "Polyglot Initiate",
    description: "Achieve Accepted verdicts in at least 3 different languages.",
    category: "LANGUAGES",
    xpBonus: 60,
    iconKey: "terminal",
    criteria: { type: "distinct_languages", count: 3 },
  },
  {
    slug: "seven-day-furnace",
    title: "Seven-Day Furnace",
    description: "Maintain a consecutive 7-day coding streak.",
    category: "STREAK",
    xpBonus: 100,
    iconKey: "zap",
    criteria: { type: "streak_days", count: 7 },
  },
  {
    slug: "clean-compile",
    title: "Zero-Warning Discipline",
    description: "Pass an Accepted verdict on your first attempt for 5 problems.",
    category: "PRECISION",
    xpBonus: 75,
    iconKey: "shield",
    criteria: { type: "one_shot_accepts", count: 5 },
  },
  {
    slug: "graph-navigator",
    title: "Graph Navigator",
    description: "Solve 10 problems tagged with Graphs or Trees.",
    category: "MASTERY",
    xpBonus: 120,
    iconKey: "network",
    criteria: { type: "topic_solved", topics: ["Graphs", "Trees"], count: 10 },
  },
  {
    slug: "dp-overlord",
    title: "State Transition Master",
    description: "Solve 10 Dynamic Programming problems.",
    category: "MASTERY",
    xpBonus: 150,
    iconKey: "cpu",
    criteria: { type: "topic_solved", topics: ["Dynamic Programming"], count: 10 },
  },
  {
    slug: "arena-contender",
    title: "Arena Contender",
    description: "Complete your first rated Ctrl+Hell contest.",
    category: "CONTEST",
    xpBonus: 80,
    iconKey: "trophy",
    criteria: { type: "contests_completed", count: 1 },
  },
  {
    slug: "hard-breaker",
    title: "Hellfire Breaker",
    description: "Solve 5 Hard-difficulty problems.",
    category: "MILESTONE",
    xpBonus: 200,
    iconKey: "skull",
    criteria: { type: "difficulty_solved", difficulty: "HARD", count: 5 },
  },
];

async function main() {
  const privateCases = loadProductionJudgeCases(ALL_PROBLEMS);
  const admin = resolveSeedAdmin();
  console.log("[seed] Seeding Hell Rank definitions...");
  for (const tier of HELL_RANKS) {
    await prisma.hellRankDefinition.upsert({
      where: { level: tier.level },
      update: {
        slug: tier.slug,
        name: tier.name,
        minXp: tier.minXp,
        accentColor: tier.accentColor,
        badgeGlyph: tier.badgeGlyph,
        description: tier.description,
      },
      create: {
        level: tier.level,
        slug: tier.slug,
        name: tier.name,
        minXp: tier.minXp,
        accentColor: tier.accentColor,
        badgeGlyph: tier.badgeGlyph,
        description: tier.description,
      },
    });
  }

  console.log("[seed] Seeding Achievement definitions...");
  for (const ach of ACHIEVEMENTS_SEED) {
    await prisma.achievement.upsert({
      where: { slug: ach.slug },
      update: {
        title: ach.title,
        description: ach.description,
        category: ach.category,
        xpBonus: ach.xpBonus,
        iconKey: ach.iconKey,
        criteria: ach.criteria,
      },
      create: ach,
    });
  }

  if (admin) {
    const { email: adminEmail, username: adminUsername, password: adminPassword, rotate } = admin;
    const existingAdmin = await prisma.user.findUnique({ where: { email: adminEmail } });
    if (existingAdmin && existingAdmin.role !== UserRole.ADMIN) {
      throw new Error("Seed administrator email is already assigned to a non-admin account.");
    }
    if (!existingAdmin) {
      await prisma.user.create({
        data: {
          email: adminEmail, username: adminUsername, name: "Hell Architect",
          passwordHash: await hashPassword(adminPassword), role: UserRole.ADMIN,
          emailVerified: new Date(), isProfilePublic: false, preferences: { create: {} },
        },
      });
      console.log("[seed] Created explicitly configured administrator.");
    } else if (rotate) {
      await prisma.user.update({ where: { id: existingAdmin.id }, data: {
        passwordHash: await hashPassword(adminPassword),
      } });
      console.log("[seed] Rotated the configured administrator password.");
    } else {
      console.log("[seed] Existing administrator retained.");
    }
  } else {
    console.log("[seed] Admin provisioning skipped: no SEED_ADMIN_PASSWORD configured.");
  }

  console.log(`[seed] Seeding ${ALL_PROBLEMS.length} original problems...`);
  for (const spec of ALL_PROBLEMS) {
    const starterCodes = buildStarterCodesForProblem(spec);
    const allTestCases = [
      ...spec.publicCases.map((tc, i) => ({
        input: tc.input,
        expectedOutput: tc.expectedOutput,
        isPublic: true,
        explanation: tc.explanation ?? null,
        orderIndex: i,
      })),
      ...(privateCases?.get(spec.slug) ?? spec.hiddenCases).map((tc, i) => ({
        input: tc.input,
        expectedOutput: tc.expectedOutput,
        isPublic: false,
        explanation: tc.explanation ?? null,
        orderIndex: spec.publicCases.length + i,
      })),
    ];

    const problem = await prisma.problem.upsert({
      where: { slug: spec.slug },
      update: {
        title: spec.title,
        statement: spec.statement,
        inputFormat: spec.inputFormat,
        outputFormat: spec.outputFormat,
        constraints: spec.constraints,
        difficulty: spec.difficulty,
        topics: spec.topics,
        examples: spec.examples as unknown as object,
        hints: spec.hints as unknown as object,
        editorial: spec.editorial,
        referenceSolution: spec.referenceSolution,
        referenceLanguage: spec.referenceLanguage,
        timeComplexity: spec.timeComplexity,
        spaceComplexity: spec.spaceComplexity,
        timeLimitMs: spec.timeLimitMs ?? 2000,
        memoryLimitMb: spec.memoryLimitMb ?? 256,
        xpReward: getXpRewardForDifficulty(spec.difficulty),
        isPublished: true,
      },
      create: {
        slug: spec.slug,
        title: spec.title,
        statement: spec.statement,
        inputFormat: spec.inputFormat,
        outputFormat: spec.outputFormat,
        constraints: spec.constraints,
        difficulty: spec.difficulty,
        topics: spec.topics,
        examples: spec.examples as unknown as object,
        hints: spec.hints as unknown as object,
        editorial: spec.editorial,
        referenceSolution: spec.referenceSolution,
        referenceLanguage: spec.referenceLanguage,
        timeComplexity: spec.timeComplexity,
        spaceComplexity: spec.spaceComplexity,
        timeLimitMs: spec.timeLimitMs ?? 2000,
        memoryLimitMb: spec.memoryLimitMb ?? 256,
        xpReward: getXpRewardForDifficulty(spec.difficulty),
        isPublished: true,
      },
      select: { id: true },
    });

    await prisma.problemStarterCode.deleteMany({
      where: { problemId: problem.id },
    });
    await prisma.problemStarterCode.createMany({
      data: starterCodes.map((sc) => ({
        problemId: problem.id,
        language: sc.language,
        code: sc.code,
      })),
    });

    const currentCases = await prisma.testCase.findMany({
      where: { problemId: problem.id },
      orderBy: { orderIndex: "asc" },
      select: { input: true, expectedOutput: true, isPublic: true, explanation: true, orderIndex: true },
    });
    if (JSON.stringify(currentCases.map((tc) => [tc.input, tc.expectedOutput, tc.isPublic, tc.explanation, tc.orderIndex])) !==
        JSON.stringify(allTestCases.map((tc) => [tc.input, tc.expectedOutput, tc.isPublic, tc.explanation, tc.orderIndex]))) {
      await prisma.$transaction([
        prisma.testCase.deleteMany({ where: { problemId: problem.id } }),
        prisma.testCase.createMany({ data: allTestCases.map((tc) => ({ problemId: problem.id, ...tc })) }),
      ]);
    }
  }

  console.log(`[seed] Seeded ${ALL_PROBLEMS.length} problems.`);

  console.log(`[seed] Seeding ${STUDY_ROADMAPS_SEED.length} Study Roadmaps...`);
  const slugRows = await prisma.problem.findMany({
    select: { id: true, slug: true },
  });
  const slugToId = new Map(slugRows.map((r) => [r.slug, r.id]));

  for (const rm of STUDY_ROADMAPS_SEED) {
    const savedRoadmap = await prisma.studyRoadmap.upsert({
      where: { slug: rm.slug },
      update: {
        title: rm.title,
        description: rm.description,
        category: rm.category,
        estimatedDays: rm.estimatedDays,
        orderIndex: rm.orderIndex,
        isPublished: true,
      },
      create: {
        slug: rm.slug,
        title: rm.title,
        description: rm.description,
        category: rm.category,
        estimatedDays: rm.estimatedDays,
        orderIndex: rm.orderIndex,
        isPublished: true,
      },
      select: { id: true },
    });

    await prisma.roadmapItem.deleteMany({
      where: { roadmapId: savedRoadmap.id },
    });
    await prisma.roadmapItem.createMany({
      data: rm.items.map((item, idx) => ({
        roadmapId: savedRoadmap.id,
        orderIndex: idx,
        title: item.title,
        lessonMarkdown: item.lessonMarkdown,
        problemId: slugToId.get(item.problemSlug) ?? null,
      })),
    });
  }

  console.log(`[seed] Seeded ${STUDY_ROADMAPS_SEED.length} Study Roadmaps.`);

  console.log(`[seed] Seeding ${CONTESTS_SEED.length} Contests...`);
  const nowMs = Date.now();
  for (const c of CONTESTS_SEED) {
    const startsAt = new Date(nowMs + c.offsetStartHours * 3600_000);
    const endsAt = new Date(startsAt.getTime() + c.durationHours * 3600_000);

    const savedContest = await prisma.contest.upsert({
      where: { slug: c.slug },
      update: {
        title: c.title,
        description: c.description,
        rules: c.rules,
        startsAt,
        endsAt,
        isRated: c.isRated,
        penaltyMinutes: c.penaltyMinutes,
        isPublished: true,
      },
      create: {
        slug: c.slug,
        title: c.title,
        description: c.description,
        rules: c.rules,
        startsAt,
        endsAt,
        isRated: c.isRated,
        penaltyMinutes: c.penaltyMinutes,
        isPublished: true,
      },
      select: { id: true },
    });

    await prisma.contestProblem.deleteMany({
      where: { contestId: savedContest.id },
    });

    const cpRows = c.problems
      .map((cp) => {
        const problemId = slugToId.get(cp.problemSlug);
        if (!problemId) return null;
        return {
          contestId: savedContest.id,
          problemId,
          orderLabel: cp.orderLabel,
          points: cp.points,
        };
      })
      .filter((row): row is NonNullable<typeof row> => row !== null);

    if (cpRows.length > 0) {
      await prisma.contestProblem.createMany({ data: cpRows });
    }
  }

  const existingAnnouncements = await prisma.announcement.count();
  if (existingAnnouncements === 0) {
    const adminRow = await prisma.user.findUnique({
      where: { email: adminEmail },
      select: { id: true },
    });
    await prisma.announcement.create({
      data: {
        title: "Ctrl+Hell Weekly Blitz #1 is Live",
        body: "Register on the Contests page to compete on the live scoreboard and earn rated contest points.",
        severity: "CONTEST",
        isActive: true,
        authorId: adminRow?.id ?? null,
      },
    });
  }

  console.log(`[seed] Seeded ${CONTESTS_SEED.length} Contests. Done.`);
}

main()
  .catch((err) => {
    console.error("[seed] Error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
