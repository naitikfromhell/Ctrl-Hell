import { randomBytes } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import {
  checkContestSubmissionIntegrity,
  finalizeContestRatings,
  recalculateContestStandings,
} from "@/lib/contests";

const createdUserIds: string[] = [];
const createdContestIds: string[] = [];

afterAll(async () => {
  if (createdContestIds.length > 0) {
    await prisma.contest.deleteMany({
      where: { id: { in: createdContestIds } },
    });
  }
  if (createdUserIds.length > 0) {
    await prisma.user.deleteMany({
      where: { id: { in: createdUserIds } },
    });
  }
  await prisma.$disconnect();
});

describe("Phase 5 Contest Scoring, Integrity & Ratings Integration", () => {
  it("computes contest standings with wrong-answer penalties, detects identical code, and finalizes ratings idempotently", async () => {
    const suffix = randomBytes(4).toString("hex");
    const [u1, u2, problem] = await Promise.all([
      prisma.user.create({
        data: {
          email: `p5-u1-${suffix}@ctrlhell.dev`,
          username: `p5u1_${suffix}`,
          contestRating: 1200,
          maxContestRating: 1200,
        },
      }),
      prisma.user.create({
        data: {
          email: `p5-u2-${suffix}@ctrlhell.dev`,
          username: `p5u2_${suffix}`,
          contestRating: 1400,
          maxContestRating: 1400,
        },
      }),
      prisma.problem.findUniqueOrThrow({
        where: { slug: "signal-harmonic-gcd" },
        select: { id: true },
      }),
    ]);
    createdUserIds.push(u1.id, u2.id);

    const startsAt = new Date(Date.now() - 60 * 60_000);
    const endsAt = new Date(Date.now() - 5 * 60_000);
    const contest = await prisma.contest.create({
      data: {
        slug: `p5-int-${suffix}`,
        title: `Integration Sprint ${suffix}`,
        description: "Test round",
        rules: "ICPC penalty rules",
        startsAt,
        endsAt,
        isRated: true,
        penaltyMinutes: 10,
        isPublished: true,
        problems: {
          create: { problemId: problem.id, orderLabel: "A", points: 100 },
        },
        participants: {
          createMany: {
            data: [{ userId: u1.id }, { userId: u2.id }],
          },
        },
      },
    });
    createdContestIds.push(contest.id);

    const sampleSolution = `
      import math
      a, b = map(int, input().split())
      g = math.gcd(a, b)
      print(g, (a // g) * b)
    `;

    // u1 gets ACCEPTED at +10 min (0 wrong submissions)
    await prisma.submission.create({
      data: {
        userId: u1.id,
        problemId: problem.id,
        contestId: contest.id,
        language: "PYTHON",
        code: sampleSolution,
        verdict: "ACCEPTED",
        passedCount: 6,
        totalCount: 6,
        createdAt: new Date(startsAt.getTime() + 10 * 60_000),
      },
    });

    // Integrity check catches exact copy by u2
    const integrity = await checkContestSubmissionIntegrity({
      contestId: contest.id,
      problemId: problem.id,
      userId: u2.id,
      code: sampleSolution.replace("g = math.gcd(a, b)", "g=math.gcd(a,b) # copied"),
    });
    expect(integrity.isFlagged).toBe(true);

    // u2 gets WA at +15 min, then ACCEPTED with original code at +20 min -> penalty = 20 + 10 = 30
    await prisma.submission.create({
      data: {
        userId: u2.id,
        problemId: problem.id,
        contestId: contest.id,
        language: "PYTHON",
        code: "print(0, 0)",
        verdict: "WRONG_ANSWER",
        passedCount: 0,
        totalCount: 6,
        createdAt: new Date(startsAt.getTime() + 15 * 60_000),
      },
    });
    await prisma.submission.create({
      data: {
        userId: u2.id,
        problemId: problem.id,
        contestId: contest.id,
        language: "PYTHON",
        code: "import math\nx,y=map(int,input().split())\nd=math.gcd(x,y)\nprint(d,x//d*y)\n",
        verdict: "ACCEPTED",
        passedCount: 6,
        totalCount: 6,
        createdAt: new Date(startsAt.getTime() + 20 * 60_000),
      },
    });

    await prisma.$transaction((tx) => recalculateContestStandings(tx, contest.id));

    const standings = await prisma.contestParticipant.findMany({
      where: { contestId: contest.id },
      orderBy: { rank: "asc" },
    });

    expect(standings[0].userId).toBe(u1.id);
    expect(standings[0].score).toBe(100);
    expect(standings[0].penalty).toBe(10);
    expect(standings[0].rank).toBe(1);

    expect(standings[1].userId).toBe(u2.id);
    expect(standings[1].score).toBe(100);
    expect(standings[1].penalty).toBe(30);
    expect(standings[1].rank).toBe(2);

    // First finalization processes ratings & notifies users
    const firstFinalize = await finalizeContestRatings(contest.id);
    expect(firstFinalize.processed).toBe(true);
    expect(firstFinalize.updatedCount).toBe(2);

    const [updatedU1, updatedU2] = await Promise.all([
      prisma.user.findUniqueOrThrow({ where: { id: u1.id } }),
      prisma.user.findUniqueOrThrow({ where: { id: u2.id } }),
    ]);
    expect(updatedU1.contestRating).toBeGreaterThan(1200);
    expect(updatedU2.contestRating).toBeLessThan(1400);

    // Second finalization is strictly idempotent
    const secondFinalize = await finalizeContestRatings(contest.id);
    expect(secondFinalize.processed).toBe(false);
    expect(secondFinalize.reason).toBe("Already finalized.");
  });
});
