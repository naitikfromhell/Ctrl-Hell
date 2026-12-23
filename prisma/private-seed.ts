import { readFileSync, statSync } from "node:fs";
import { z } from "zod";
import type { ProblemSeedSpec, ProblemTestCaseSpec } from "./problems/types";

const caseSchema = z.object({
  input: z.string().max(262144),
  expectedOutput: z.string().max(65536),
  explanation: z.string().max(2000).optional(),
}).strict();

export function validatePrivateJudgeCases(
  raw: unknown, problems: readonly ProblemSeedSpec[],
): Map<string, ProblemTestCaseSpec[]> {
  const parsed = z.record(z.array(caseSchema).min(3).max(20)).safeParse(raw);
  if (!parsed.success) throw new Error("Private judge-data has invalid structure or case limits.");
  const slugs = new Set(problems.map((problem) => problem.slug));
  if (Object.keys(parsed.data).length !== slugs.size ||
      Object.keys(parsed.data).some((slug) => !slugs.has(slug))) {
    throw new Error("Private judge-data must contain exactly the active seed problem slugs.");
  }
  for (const problem of problems) {
    const seen = new Set([...problem.publicCases, ...problem.hiddenCases].map((c) => c.input.trim()));
    for (const c of parsed.data[problem.slug]) {
      const input = c.input.trim();
      if (seen.has(input)) throw new Error(`Private judge data reuses known or duplicate input for ${problem.slug}.`);
      seen.add(input);
    }
  }
  return new Map(Object.entries(parsed.data));
}

export function loadProductionJudgeCases(problems: readonly ProblemSeedSpec[]) {
  const file = process.env.CTRLHELL_PRIVATE_JUDGE_DATA_FILE?.trim();
  if (!file) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("Production seeding requires a privately provisioned CTRLHELL_PRIVATE_JUDGE_DATA_FILE.");
    }
    return null;
  }
  if (statSync(file).size > 100 * 1024 * 1024) throw new Error("Private judge-data file exceeds size limit.");
  return validatePrivateJudgeCases(JSON.parse(readFileSync(file, "utf8")), problems);
}

export function resolveSeedAdmin(env: NodeJS.ProcessEnv = process.env) {
  const password = env.SEED_ADMIN_PASSWORD;
  if (!password) {
    if (env.NODE_ENV === "production") throw new Error("Explicit SEED_ADMIN_PASSWORD required for production seed.");
    return null;
  }
  // The old known demo password must never be accepted, even locally.
  if (password.length < 16 || password === "ChangeMe!CtrlHell2026" ||
      password.toLowerCase().includes("replace-with")) throw new Error("Supply a unique seed admin password (16+ characters).");
  const email = (env.SEED_ADMIN_EMAIL || "admin@ctrlhell.dev").toLowerCase();
  const username = (env.SEED_ADMIN_USERNAME || "hell_architect").toLowerCase();
  if (!z.string().email().safeParse(email).success ||
      !/^[a-z0-9_]{3,24}$/.test(username)) throw new Error("Invalid seed admin email or username.");
  return { email, username, password, rotate: env.SEED_ADMIN_ROTATE_PASSWORD === "true" };
}
