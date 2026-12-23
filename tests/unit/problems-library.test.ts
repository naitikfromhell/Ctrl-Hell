import { describe, expect, it } from "vitest";
import { ALL_PROBLEMS, DSA_TOPICS } from "../../prisma/problems";
import { buildStarterCodesForProblem } from "../../prisma/problems/starter-gen";
import { normalizeJudgeOutput } from "@/lib/judge-utils";
import { redactSubmissionForViewer } from "@/lib/problems-service";

describe("Phase 3 problem library & judge helper unit tests", () => {
  it("contains at least 100 original problems covering all 21 DSA topics", () => {
    expect(ALL_PROBLEMS.length).toBeGreaterThanOrEqual(100);
    const covered = new Set<string>();
    const slugs = new Set<string>();
    for (const p of ALL_PROBLEMS) {
      expect(slugs.has(p.slug)).toBe(false);
      slugs.add(p.slug);
      expect(p.publicCases.length).toBeGreaterThanOrEqual(1);
      expect(p.hiddenCases.length).toBeGreaterThanOrEqual(4);
      for (const t of p.topics) covered.add(t);
    }
    for (const topic of DSA_TOPICS) {
      expect(covered.has(topic), `Missing topic ${topic}`).toBe(true);
    }
  });

  it("generates starter code for all 10 supported language targets", () => {
    const codes = buildStarterCodesForProblem(ALL_PROBLEMS[0]);
    expect(codes).toHaveLength(10);
  });

  it("normalizes whitespace consistently for output comparison", () => {
    expect(normalizeJudgeOutput("6 36 \r\n\r\n")).toBe("6 36");
    expect(normalizeJudgeOutput("1  \n2\t \n")).toBe("1\n2");
  });

  it("redacts hidden test case inputs, expected, and actual outputs", () => {
    const redacted = redactSubmissionForViewer({
      id: "sub1",
      language: "CPP20",
      verdict: "WRONG_ANSWER",
      passedCount: 2,
      totalCount: 6,
      executionTimeMs: 12,
      peakMemoryKb: 2048,
      compileOutput: null,
      runtimeError: null,
      createdAt: new Date("2026-12-23T00:00:00Z"),
      completedAt: new Date("2026-12-23T00:00:01Z"),
      testResults: [
        {
          orderIndex: 0,
          isPublic: true,
          verdict: "ACCEPTED",
          executionTimeMs: 5,
          peakMemoryKb: 1024,
          actualOutput: "6 36",
          errorOutput: null,
          testCase: { input: "12 18", expectedOutput: "6 36" },
        },
        {
          orderIndex: 2,
          isPublic: false,
          verdict: "WRONG_ANSWER",
          executionTimeMs: 7,
          peakMemoryKb: 2048,
          actualOutput: "SECRET_ACTUAL",
          errorOutput: "SECRET_ERR",
          testCase: { input: "SECRET_IN", expectedOutput: "SECRET_EXP" },
        },
      ],
    });

    expect(redacted.testResults[0]).toMatchObject({
      isPublic: true,
      input: "12 18",
      expectedOutput: "6 36",
      actualOutput: "6 36",
    });
    expect(redacted.testResults[1]).toEqual({
      orderIndex: 2,
      isPublic: false,
      verdict: "WRONG_ANSWER",
      executionTimeMs: 7,
      peakMemoryKb: 2048,
    });
  });
});
