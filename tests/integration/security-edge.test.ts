import { describe, expect, it } from "vitest";
import { UserRole } from "@prisma/client";
import { executeInSandbox } from "../../worker/sandbox";
import {
  getProtectedEditorialAndSolution,
  getPublicProblemBySlug,
  redactSubmissionForViewer,
} from "@/lib/problems-service";
import { canViewProfile, hasMinimumRole } from "@/lib/rbac-policy";
import { prisma } from "@/lib/prisma";

describe("Phase 7 Security, Isolation & Edge-Case Verification", () => {
  it("never leaks host environment secrets or Docker sockets into sandboxed programs", async () => {
    const result = await executeInSandbox({
      jobId: "sec-env-probe",
      userId: null,
      language: "PYTHON",
      files: [
        {
          name: "main.py",
          content: `import os
sensitive = [
  "DATABASE_URL", "AUTH_SECRET", "REDIS_URL",
  "OPENAI_API_KEY", "ANTHROPIC_API_KEY", "GEMINI_API_KEY",
  "SEED_ADMIN_PASSWORD"
]
leaked = [k for k in sensitive if k in os.environ]
sock_exists = os.path.exists("/var/run/docker.sock")
print(f"leaked={len(leaked)} sock={sock_exists}")
`,
        },
      ],
      entryFile: "main.py",
      stdin: "",
      timeoutMs: 3000,
      createdAt: new Date().toISOString(),
    });

    expect(result.verdict).toBe("ACCEPTED");
    expect(result.stdout?.trim()).toBe("leaked=0 sock=False");
  }, 20_000);

  it("enforces OUTPUT_LIMIT_EXCEEDED on runaway stdout floods", async () => {
    const result = await executeInSandbox({
      jobId: "sec-ole-probe",
      userId: null,
      language: "PYTHON",
      files: [
        {
          name: "main.py",
          content: `print("X" * (2 * 1024 * 1024))`,
        },
      ],
      entryFile: "main.py",
      stdin: "",
      timeoutMs: 3000,
      createdAt: new Date().toISOString(),
    });

    expect(result.verdict).toBe("OUTPUT_LIMIT_EXCEEDED");
  }, 20_000);

  it("handles malformed and unexpected stdin cleanly without crashing sandbox", async () => {
    const result = await executeInSandbox({
      jobId: "sec-malformed-stdin",
      userId: null,
      language: "PYTHON",
      files: [
        {
          name: "main.py",
          content: `import sys
data = sys.stdin.read()
a, b = map(int, data.split())
print(a + b)
`,
        },
      ],
      entryFile: "main.py",
      stdin: "not-an-integer %%% \n \t !!!",
      timeoutMs: 2500,
      createdAt: new Date().toISOString(),
    });

    expect(result.verdict).toBe("RUNTIME_ERROR");
    expect(result.stderr).toContain("ValueError");
  }, 20_000);

  it("redacts hidden test case inputs/expected outputs and restricts admin endpoints without session", async () => {
    const pub = await getPublicProblemBySlug("signal-harmonic-gcd", null);
    expect(pub).not.toBeNull();
    expect(pub?.testCases.length).toBeGreaterThan(0);

    const hiddenRedacted = redactSubmissionForViewer({
      id: "sub-check",
      language: "PYTHON",
      verdict: "WRONG_ANSWER",
      passedCount: 2,
      totalCount: 6,
      executionTimeMs: 42,
      peakMemoryKb: 1024,
      compileOutput: null,
      runtimeError: "Hidden test failure",
      createdAt: new Date(),
      completedAt: new Date(),
      testResults: [
        {
          orderIndex: 0,
          isPublic: true,
          verdict: "ACCEPTED",
          executionTimeMs: 10,
          peakMemoryKb: 1024,
          actualOutput: "6 36",
          errorOutput: null,
          testCase: { input: "12 18", expectedOutput: "6 36" },
        },
        {
          orderIndex: 2,
          isPublic: false,
          verdict: "WRONG_ANSWER",
          executionTimeMs: 12,
          peakMemoryKb: 1024,
          actualOutput: "SECRET_ACTUAL",
          errorOutput: "SECRET_TRACE",
          testCase: { input: "SECRET_IN", expectedOutput: "SECRET_OUT" },
        },
      ],
    });

    const hiddenItem = hiddenRedacted.testResults[1] as Record<string, unknown>;
    expect(hiddenItem.isPublic).toBe(false);
    expect("actualOutput" in hiddenItem).toBe(false);
    expect("expectedOutput" in hiddenItem).toBe(false);
    expect("input" in hiddenItem).toBe(false);

    expect(hasMinimumRole(UserRole.USER, UserRole.ADMIN)).toBe(false);
    expect(hasMinimumRole(UserRole.MODERATOR, UserRole.ADMIN)).toBe(false);
    expect(hasMinimumRole(UserRole.ADMIN, UserRole.ADMIN)).toBe(true);
    expect(
      canViewProfile(
        { id: "owner", isProfilePublic: false },
        { id: "other", role: UserRole.USER },
      ),
    ).toBe(false);
    expect(
      canViewProfile(
        { id: "owner", isProfilePublic: false },
        { id: "admin", role: UserRole.ADMIN },
      ),
    ).toBe(true);

    const dbUserCount = await prisma.user.count();
    expect(dbUserCount).toBeGreaterThanOrEqual(1);

    const lockedEditorial = await getProtectedEditorialAndSolution(
      "signal-harmonic-gcd",
      { id: "non-existent-user-id", role: UserRole.USER },
    );
    expect(lockedEditorial?.solutionUnlocked).toBe(false);
    expect(lockedEditorial?.referenceSolution).toBeNull();
  });
});
