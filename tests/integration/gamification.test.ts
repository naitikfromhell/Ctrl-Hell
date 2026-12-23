import { afterAll, beforeAll, describe, expect, it } from "vitest";
import Redis from "ioredis";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/password";
import {
  getRoadmapsWithProgress,
  getUserAnalytics,
} from "@/lib/analytics";
import { processSubmissionJob } from "../../worker/judge";

describe("Phase 4 anti-XP-farming, achievements, roadmaps & analytics integration", () => {
  const email = `p4_int_${Date.now()}@ctrlhell.dev`;
  const username = `p4_int_${Date.now().toString(36)}`;
  let userId = "";
  let problemId = "";
  const publisher = new Redis(
    process.env.REDIS_URL || "redis://localhost:6379",
    { maxRetriesPerRequest: null },
  );

  beforeAll(async () => {
    const user = await prisma.user.create({
      data: {
        name: "Phase4 Tester",
        username,
        email,
        passwordHash: await hashPassword("Phase4Pass1"),
      },
    });
    userId = user.id;

    const prob = await prisma.problem.findUnique({
      where: { slug: "signal-harmonic-gcd" },
      select: { id: true },
    });
    if (!prob) throw new Error("Missing seeded problem signal-harmonic-gcd");
    problemId = prob.id;
  });

  afterAll(async () => {
    if (userId) await prisma.user.deleteMany({ where: { id: userId } });
    publisher.disconnect();
    await prisma.$disconnect();
  });

  it("seeds all 8 Study Roadmaps and computes automatic progress + anti-XP-farming", async () => {
    const initialRoadmaps = await getRoadmapsWithProgress(userId);
    expect(initialRoadmaps).toHaveLength(8);
    expect(initialRoadmaps.map((r) => r.title)).toEqual(
      expect.arrayContaining([
        "Complete DSA Roadmap",
        "30 Days of Coding",
        "75-Day Interview Preparation",
        "C++ Mastery",
        "Dynamic Programming Mastery",
        "Graph Algorithms",
        "Placement Preparation",
        "Competitive Programming",
      ]),
    );

    const totalCases = await prisma.testCase.count({ where: { problemId } });
    const pySolution = `import math
a, b = map(int, input().split())
g = math.gcd(a, b)
print(g, (a // g) * b)`;

    // 1. First ACCEPTED solve awards problem XP + First Blood achievement bonus
    const sub1 = await prisma.submission.create({
      data: {
        userId,
        problemId,
        language: "PYTHON",
        code: pySolution,
        verdict: "QUEUED",
        totalCount: totalCases,
      },
    });
    await processSubmissionJob(publisher, sub1.id);

    const [userAfterFirst, sub1Row] = await Promise.all([
      prisma.user.findUnique({ where: { id: userId } }),
      prisma.submission.findUnique({ where: { id: sub1.id } }),
    ]);

    expect(sub1Row?.verdict).toBe("ACCEPTED");
    expect(sub1Row?.xpAwarded).toBeGreaterThanOrEqual(65); // 40 problem + 25 First Blood
    expect(userAfterFirst?.xp).toBe(sub1Row?.xpAwarded);
    expect(userAfterFirst?.currentStreak).toBe(1);

    // 2. Repeated ACCEPTED submission of the SAME problem MUST NOT farm XP
    const sub2 = await prisma.submission.create({
      data: {
        userId,
        problemId,
        language: "PYTHON",
        code: pySolution,
        verdict: "QUEUED",
        totalCount: totalCases,
      },
    });
    await processSubmissionJob(publisher, sub2.id);

    const [userAfterSecond, sub2Row] = await Promise.all([
      prisma.user.findUnique({ where: { id: userId } }),
      prisma.submission.findUnique({ where: { id: sub2.id } }),
    ]);

    expect(sub2Row?.verdict).toBe("ACCEPTED");
    expect(sub2Row?.xpAwarded).toBe(0);
    expect(userAfterSecond?.xp).toBe(userAfterFirst?.xp);

    // 3. Roadmap auto-progress reflects solved signal-harmonic-gcd in 30 Days of Coding
    const updatedRoadmaps = await getRoadmapsWithProgress(userId);
    const thirtyDays = updatedRoadmaps.find(
      (r) => r.slug === "30-days-of-coding",
    );
    expect(thirtyDays?.completedItems).toBeGreaterThanOrEqual(1);

    // 4. Analytics reflects exact counts, language stats & achievements
    const analytics = await getUserAnalytics(userId);
    expect(analytics.totalSolved).toBe(1);
    expect(analytics.difficultyCounts.EASY.solved).toBe(1);
    expect(analytics.languageStats[0]).toMatchObject({
      language: "PYTHON",
      submissions: 2,
      accepted: 2,
    });
    const firstBlood = analytics.achievements.find(
      (a) => a.slug === "first-blood",
    );
    expect(firstBlood?.unlockedAt).not.toBeNull();
  }, 40_000);
});
