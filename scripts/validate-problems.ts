import { ALL_PROBLEMS, DSA_TOPICS } from "../prisma/problems";
import { getLanguageConfig } from "../src/lib/languages";
import { normalizeJudgeOutput } from "../src/lib/judge-utils";
import { executeBatchInSandbox } from "../worker/sandbox";

async function validateAll() {
  console.log(`[validate] Checking metadata for ${ALL_PROBLEMS.length} problems...`);
  if (ALL_PROBLEMS.length < 100) {
    throw new Error(`Expected >= 100 problems, got ${ALL_PROBLEMS.length}`);
  }

  const slugs = new Set<string>();
  const topicCounts = new Map<string, number>();
  for (const topic of DSA_TOPICS) topicCounts.set(topic, 0);

  for (const p of ALL_PROBLEMS) {
    if (slugs.has(p.slug)) {
      throw new Error(`Duplicate problem slug: ${p.slug}`);
    }
    slugs.add(p.slug);
    if (p.publicCases.length < 1 || p.hiddenCases.length < 4) {
      throw new Error(
        `Problem ${p.slug} has insufficient test cases (public=${p.publicCases.length}, hidden=${p.hiddenCases.length})`,
      );
    }
    for (const t of p.topics) {
      topicCounts.set(t, (topicCounts.get(t) ?? 0) + 1);
    }
  }

  for (const topic of DSA_TOPICS) {
    const cnt = topicCounts.get(topic) ?? 0;
    if (cnt === 0) {
      throw new Error(`Topic "${topic}" has 0 problems!`);
    }
  }

  console.log("[validate] All 21 DSA topics covered. Running Docker sandbox tests...");

  const failures: Array<{ slug: string; reason: string }> = [];
  let completed = 0;
  const concurrency = 6;
  let nextIdx = 0;

  async function workerLoop() {
    while (nextIdx < ALL_PROBLEMS.length) {
      const idx = nextIdx++;
      const problem = ALL_PROBLEMS[idx];
      const langCfg = getLanguageConfig(problem.referenceLanguage);

      const allCases = [
        ...problem.examples.map((ex, i) => ({
          id: `ex-${i}`,
          input: ex.input,
          expected: ex.output,
        })),
        ...problem.publicCases.map((tc, i) => ({
          id: `pub-${i}`,
          input: tc.input,
          expected: tc.expectedOutput,
        })),
        ...problem.hiddenCases.map((tc, i) => ({
          id: `hid-${i}`,
          input: tc.input,
          expected: tc.expectedOutput,
        })),
      ];

      const batch = await executeBatchInSandbox({
        language: problem.referenceLanguage,
        files: [{ name: langCfg.defaultFilename, content: problem.referenceSolution }],
        entryFile: langCfg.defaultFilename,
        testCases: allCases.map((c) => ({ id: c.id, input: c.input })),
        timeoutMs: problem.timeLimitMs ?? 2000,
        memoryLimitMb: problem.memoryLimitMb ?? 256,
        stopOnError: false,
      });

      if (batch.verdict !== "ACCEPTED") {
        failures.push({
          slug: problem.slug,
          reason: `${batch.verdict}: ${batch.compileOutput || batch.stderr}`,
        });
      } else {
        for (let i = 0; i < allCases.length; i += 1) {
          const tc = allCases[i];
          const res = batch.results[i];
          if (!res || res.verdict !== "ACCEPTED") {
            failures.push({
              slug: problem.slug,
              reason: `Case ${tc.id} failed with ${res?.verdict ?? "MISSING"}: ${res?.stderr ?? ""}`,
            });
            break;
          }
          const actual = normalizeJudgeOutput(res.stdout);
          const expected = normalizeJudgeOutput(tc.expected);
          if (actual !== expected) {
            failures.push({
              slug: problem.slug,
              reason: `Case ${tc.id} mismatch:\n  expected: ${JSON.stringify(expected)}\n  actual:   ${JSON.stringify(actual)}`,
            });
            break;
          }
        }
      }

      completed += 1;
      if (completed % 15 === 0 || completed === ALL_PROBLEMS.length) {
        console.log(`[validate] Verified ${completed}/${ALL_PROBLEMS.length} problems...`);
      }
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => workerLoop()));

  if (failures.length > 0) {
    console.error(`\n[validate] ${failures.length} problem(s) failed verification:`);
    for (const f of failures) {
      console.error(` - ${f.slug}: ${f.reason}`);
    }
    process.exit(1);
  }

  console.log(
    `\n[validate] SUCCESS: All ${ALL_PROBLEMS.length} problems passed 100% of examples, public cases, and hidden cases inside Docker!`,
  );
}

validateAll().catch((err) => {
  console.error("[validate] Fatal:", err);
  process.exit(1);
});
