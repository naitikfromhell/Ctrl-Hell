import { describe, expect, it } from "vitest";
import { resolveSeedAdmin, validatePrivateJudgeCases } from "../../prisma/private-seed";
import type { ProblemSeedSpec } from "../../prisma/problems/types";

const fixture = {
  slug: "sample",
  publicCases: [{ input: "1", expectedOutput: "1" }],
  hiddenCases: [{ input: "2", expectedOutput: "2" }],
} as ProblemSeedSpec;

const cases = ["3", "4", "5"].map((input) => ({ input, expectedOutput: input }));

describe("private production provisioning", () => {
  it("requires a new administrator secret in production", () => {
    expect(() => resolveSeedAdmin({ NODE_ENV: "production" })).toThrow();
    expect(resolveSeedAdmin({ NODE_ENV: "development" })).toBeNull();
    expect(() => resolveSeedAdmin({ SEED_ADMIN_PASSWORD: "weak" })).toThrow();
    expect(resolveSeedAdmin({ SEED_ADMIN_PASSWORD: "unique-test-password-only" })?.rotate).toBe(false);
  });
  it("accepts a correctly shaped private manifest", () => {
    expect(validatePrivateJudgeCases({ sample: cases }, [fixture]).get("sample")).toEqual(cases);
  });
  it("rejects known, duplicate and unexpected inputs", () => {
    expect(() => validatePrivateJudgeCases({ sample: [cases[0], cases[1], fixture.hiddenCases[0]] }, [fixture])).toThrow();
    expect(() => validatePrivateJudgeCases({ sample: [cases[0], cases[0], cases[1]] }, [fixture])).toThrow();
    expect(() => validatePrivateJudgeCases({ missing: cases }, [fixture])).toThrow();
  });
});
