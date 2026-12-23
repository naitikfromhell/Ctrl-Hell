import { afterAll, beforeAll, describe, expect, it } from "vitest";
import Redis from "ioredis";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/password";
import {
  getProtectedEditorialAndSolution,
  getPublicProblemBySlug,
} from "@/lib/problems-service";
import { processSubmissionJob } from "../../worker/judge";

describe("Phase 3 Online Judge integration (DB + Docker + privacy)", () => {
  const testEmail = `judge_int_${Date.now()}@ctrlhell.dev`;
  const testUsername = `judge_int_${Date.now().toString(36)}`;
  let userId = "";
  let problemId = "";
  const publisher = new Redis(
    process.env.REDIS_URL || "redis://localhost:6379",
    { maxRetriesPerRequest: null },
  );

  beforeAll(async () => {
    const user = await prisma.user.create({
      data: {
        name: "Judge Tester",
        username: testUsername,
        email: testEmail,
        passwordHash: await hashPassword("JudgePass1"),
      },
    });
    userId = user.id;

    const prob = await prisma.problem.findUnique({
      where: { slug: "signal-harmonic-gcd" },
      select: { id: true },
    });
    if (!prob) throw new Error("Seeded problem signal-harmonic-gcd not found");
    problemId = prob.id;
  });

  afterAll(async () => {
    if (userId) {
      await prisma.user.deleteMany({ where: { id: userId } });
    }
    publisher.disconnect();
    await prisma.$disconnect();
  });

  it("never exposes hidden test cases or referenceSolution in public API DTOs", async () => {
    const pub = await getPublicProblemBySlug("signal-harmonic-gcd", userId);
    expect(pub).not.toBeNull();
    expect(pub?.testCases.length).toBe(2);
    expect("referenceSolution" in (pub as object)).toBe(false);

    const lockedEditorial = await getProtectedEditorialAndSolution(
      "signal-harmonic-gcd",
      { id: userId, role: UserRole.USER },
    );
    expect(lockedEditorial?.solutionUnlocked).toBe(false);
    expect(lockedEditorial?.referenceSolution).toBeNull();

    const adminEditorial = await getProtectedEditorialAndSolution(
      "signal-harmonic-gcd",
      { id: userId, role: UserRole.ADMIN },
    );
    expect(adminEditorial?.solutionUnlocked).toBe(true);
    expect(adminEditorial?.referenceSolution).toContain("gcd");
  });

  it("judges WRONG_ANSWER, COMPILATION_ERROR, TLE, ACCEPTED, and concurrent submissions accurately", async () => {
    const totalCases = await prisma.testCase.count({ where: { problemId } });
    expect(totalCases).toBe(6);

    // 1. Solution passing only public cases (12 18 -> 6 36, 7 13 -> 1 91) and failing hidden cases
    const cheatingSub = await prisma.submission.create({
      data: {
        userId,
        problemId,
        language: "PYTHON",
        code: `a, b = map(int, input().split())
if a == 12 and b == 18:
    print("6 36")
elif a == 7 and b == 13:
    print("1 91")
else:
    print("0 0")`,
        verdict: "QUEUED",
        totalCount: totalCases,
      },
    });
    await processSubmissionJob(publisher, cheatingSub.id);

    const waResult = await prisma.submission.findUnique({
      where: { id: cheatingSub.id },
      include: { testResults: { orderBy: { orderIndex: "asc" } } },
    });
    expect(waResult?.verdict).toBe("WRONG_ANSWER");
    expect(waResult?.passedCount).toBe(2);
    const hiddenFailedCase = waResult?.testResults.find((tr) => !tr.isPublic);
    expect(hiddenFailedCase?.verdict).toBe("WRONG_ANSWER");
    expect(hiddenFailedCase?.actualOutput).toBeNull();

    // 2. Compilation Error + Infinite Loop TLE + Valid Solution concurrently
    const [ceSub, tleSub, acSub] = await Promise.all([
      prisma.submission.create({
        data: {
          userId,
          problemId,
          language: "CPP20",
          code: "int main() { broken_syntax }",
          verdict: "QUEUED",
          totalCount: totalCases,
        },
      }),
      prisma.submission.create({
        data: {
          userId,
          problemId,
          language: "PYTHON",
          code: "while True:\n    pass",
          verdict: "QUEUED",
          totalCount: totalCases,
        },
      }),
      prisma.submission.create({
        data: {
          userId,
          problemId,
          language: "PYTHON",
          code: `import math
a, b = map(int, input().split())
g = math.gcd(a, b)
print(g, (a // g) * b)`,
          verdict: "QUEUED",
          totalCount: totalCases,
        },
      }),
    ]);

    await Promise.all([
      processSubmissionJob(publisher, ceSub.id),
      processSubmissionJob(publisher, tleSub.id),
      processSubmissionJob(publisher, acSub.id),
    ]);

    const [ceRow, tleRow, acRow, progress] = await Promise.all([
      prisma.submission.findUnique({ where: { id: ceSub.id } }),
      prisma.submission.findUnique({ where: { id: tleSub.id } }),
      prisma.submission.findUnique({ where: { id: acSub.id } }),
      prisma.userProblemProgress.findUnique({
        where: { userId_problemId: { userId, problemId } },
      }),
    ]);

    expect(ceRow?.verdict).toBe("COMPILATION_ERROR");
    expect(tleRow?.verdict).toBe("TIME_LIMIT_EXCEEDED");
    expect(acRow?.verdict).toBe("ACCEPTED");
    expect(acRow?.passedCount).toBe(totalCases);
    expect(progress?.status).toBe("SOLVED");

    // Reference solution is now unlocked for this user
    const unlockedEditorial = await getProtectedEditorialAndSolution(
      "signal-harmonic-gcd",
      { id: userId, role: UserRole.USER },
    );
    expect(unlockedEditorial?.solutionUnlocked).toBe(true);
    expect(unlockedEditorial?.referenceSolution).toContain("gcd");
  }, 60_000);
});
