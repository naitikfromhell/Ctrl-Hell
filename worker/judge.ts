import type { SubmissionVerdict } from "@prisma/client";
import type Redis from "ioredis";
import { prisma } from "../src/lib/prisma";
import { getLanguageConfig } from "../src/lib/languages";
import { normalizeJudgeOutput } from "../src/lib/judge-utils";
import { applyAcceptedGamification } from "../src/lib/gamification";
import { recalculateContestStandings } from "../src/lib/contests";
import {
  judgeEventChannel,
  problemRunEventChannel,
  problemRunJobKey,
  type JudgeStreamSnapshot,
  type ProblemRunCaseOutcome,
  type ProblemRunJobPayload,
  type ProblemRunResult,
} from "../src/lib/queue";
import { executeBatchInSandbox } from "./sandbox";

async function publishJudgeSnapshot(
  publisher: Redis,
  snapshot: JudgeStreamSnapshot,
) {
  await publisher.publish(
    judgeEventChannel(snapshot.submissionId),
    JSON.stringify(snapshot),
  );
}

async function publishProblemRunResult(
  publisher: Redis,
  result: ProblemRunResult,
) {
  const serialized = JSON.stringify(result);
  await publisher.set(problemRunJobKey(result.jobId), serialized, "EX", 1800);
  await publisher.publish(problemRunEventChannel(result.jobId), serialized);
}

export async function processProblemRunJob(
  publisher: Redis,
  payload: ProblemRunJobPayload,
): Promise<ProblemRunResult> {
  await publishProblemRunResult(publisher, {
    jobId: payload.jobId,
    status: "RUNNING",
    updatedAt: new Date().toISOString(),
  });

  const problem = await prisma.problem.findUnique({
    where: { id: payload.problemId },
    select: {
      id: true,
      timeLimitMs: true,
      memoryLimitMb: true,
      testCases: {
        where: { isPublic: true },
        orderBy: { orderIndex: "asc" },
        select: {
          id: true,
          input: true,
          expectedOutput: true,
          orderIndex: true,
        },
      },
    },
  });

  if (!problem) {
    const missing: ProblemRunResult = {
      jobId: payload.jobId,
      status: "COMPLETED",
      verdict: "INTERNAL_JUDGE_ERROR",
      errorMessage: "Problem not found.",
      updatedAt: new Date().toISOString(),
    };
    await publishProblemRunResult(publisher, missing);
    return missing;
  }

  const langCfg = getLanguageConfig(payload.language);
  const casesToRun = payload.useCustomInput
    ? [{ id: "custom-0", input: payload.customStdin ?? "", expectedOutput: undefined, orderIndex: 0 }]
    : problem.testCases.map((tc, idx) => ({
        id: tc.id,
        input: tc.input,
        expectedOutput: tc.expectedOutput,
        orderIndex: idx,
      }));

  if (casesToRun.length === 0) {
    const emptyErr: ProblemRunResult = {
      jobId: payload.jobId,
      status: "COMPLETED",
      verdict: "INTERNAL_JUDGE_ERROR",
      errorMessage: "No public test cases available for this problem.",
      updatedAt: new Date().toISOString(),
    };
    await publishProblemRunResult(publisher, emptyErr);
    return emptyErr;
  }

  const batch = await executeBatchInSandbox({
    language: payload.language,
    files: [{ name: langCfg.defaultFilename, content: payload.code }],
    entryFile: langCfg.defaultFilename,
    testCases: casesToRun.map((c) => ({ id: c.id, input: c.input })),
    timeoutMs: problem.timeLimitMs,
    memoryLimitMb: problem.memoryLimitMb,
    stopOnError: false,
  });

  if (batch.verdict === "COMPILATION_ERROR") {
    const ce: ProblemRunResult = {
      jobId: payload.jobId,
      status: "COMPLETED",
      verdict: "COMPILATION_ERROR",
      compileOutput: batch.compileOutput,
      diagnostics: batch.diagnostics,
      cases: [],
      updatedAt: new Date().toISOString(),
    };
    await publishProblemRunResult(publisher, ce);
    return ce;
  }

  if (batch.verdict !== "ACCEPTED") {
    const errRes: ProblemRunResult = {
      jobId: payload.jobId,
      status: "COMPLETED",
      verdict: batch.verdict,
      errorMessage: batch.stderr,
      cases: [],
      updatedAt: new Date().toISOString(),
    };
    await publishProblemRunResult(publisher, errRes);
    return errRes;
  }

  let overallVerdict: SubmissionVerdict = "ACCEPTED";
  const outcomes: ProblemRunCaseOutcome[] = casesToRun.map((tc, idx) => {
    const res = batch.results[idx];
    if (!res) {
      overallVerdict = "INTERNAL_JUDGE_ERROR";
      return {
        orderIndex: idx,
        label: payload.useCustomInput ? "Custom Input" : `Sample #${idx + 1}`,
        input: tc.input,
        expectedOutput: tc.expectedOutput,
        actualOutput: "",
        stderr: "Case did not execute.",
        verdict: "INTERNAL_JUDGE_ERROR",
        executionTimeMs: null,
        peakMemoryKb: null,
      };
    }

    let caseVerdict: SubmissionVerdict = res.verdict;
    if (caseVerdict === "ACCEPTED" && tc.expectedOutput !== undefined) {
      if (
        normalizeJudgeOutput(res.stdout) !==
        normalizeJudgeOutput(tc.expectedOutput)
      ) {
        caseVerdict = "WRONG_ANSWER";
      }
    }

    if (caseVerdict !== "ACCEPTED" && overallVerdict === "ACCEPTED") {
      overallVerdict = caseVerdict;
    }

    return {
      orderIndex: idx,
      label: payload.useCustomInput ? "Custom Input" : `Sample #${idx + 1}`,
      input: tc.input,
      expectedOutput: tc.expectedOutput,
      actualOutput: res.stdout,
      stderr: res.stderr,
      verdict: caseVerdict,
      executionTimeMs: res.executionTimeMs,
      peakMemoryKb: res.peakMemoryKb,
    };
  });

  const finalResult: ProblemRunResult = {
    jobId: payload.jobId,
    status: "COMPLETED",
    verdict: overallVerdict,
    cases: outcomes,
    updatedAt: new Date().toISOString(),
  };

  await publishProblemRunResult(publisher, finalResult);
  return finalResult;
}

export async function processSubmissionJob(
  publisher: Redis,
  submissionId: string,
): Promise<void> {
  const submission = await prisma.submission.findUnique({
    where: { id: submissionId },
    include: {
      problem: {
        select: {
          id: true,
          timeLimitMs: true,
          memoryLimitMb: true,
          testCases: {
            orderBy: { orderIndex: "asc" },
            select: {
              id: true,
              input: true,
              expectedOutput: true,
              isPublic: true,
              orderIndex: true,
            },
          },
        },
      },
    },
  });

  if (!submission || !["QUEUED", "RUNNING"].includes(submission.verdict)) return;

  const totalCount = submission.problem.testCases.length;

  const started = await prisma.submission.updateMany({
    where: { id: submission.id, verdict: { in: ["QUEUED", "RUNNING"] } },
    data: { verdict: "RUNNING", totalCount },
  });
  if (!started.count) return;

  await publishJudgeSnapshot(publisher, {
    submissionId: submission.id,
    status: "RUNNING",
    verdict: "RUNNING",
    passedCount: 0,
    totalCount,
    executionTimeMs: null,
    peakMemoryKb: null,
    updatedAt: new Date().toISOString(),
  });

  const langCfg = getLanguageConfig(submission.language);
  const testCases = submission.problem.testCases;

  const batch = await executeBatchInSandbox({
    language: submission.language,
    files: [{ name: langCfg.defaultFilename, content: submission.code }],
    entryFile: langCfg.defaultFilename,
    testCases: testCases.map((tc) => ({ id: tc.id, input: tc.input })),
    timeoutMs: submission.problem.timeLimitMs,
    memoryLimitMb: submission.problem.memoryLimitMb,
    stopOnError: true,
  });

  let finalVerdict: SubmissionVerdict = totalCount ? "ACCEPTED" : "INTERNAL_JUDGE_ERROR";
  let passedCount = 0;
  let maxTimeMs: number | null = null;
  let maxMemKb: number | null = null;
  let compileOutput: string | null = null;
  let runtimeError: string | null = null;

  const testResultRows: Array<{
    submissionId: string;
    testCaseId: string;
    orderIndex: number;
    isPublic: boolean;
    verdict: SubmissionVerdict;
    executionTimeMs: number | null;
    peakMemoryKb: number | null;
    actualOutput: string | null;
    errorOutput: string | null;
    input?: string;
    expectedOutput?: string;
  }> = [];

  if (batch.verdict === "COMPILATION_ERROR") {
    finalVerdict = "COMPILATION_ERROR";
    compileOutput = batch.compileOutput;
  } else if (batch.verdict !== "ACCEPTED") {
    finalVerdict = batch.verdict;
    runtimeError = batch.stderr;
  } else {
    for (let i = 0; i < testCases.length; i += 1) {
      const tc = testCases[i];
      const res = batch.results[i];
      if (!res) {
        finalVerdict = "INTERNAL_JUDGE_ERROR";
        runtimeError = "Sandbox stopped before evaluating remaining test cases.";
        break;
      }

      if (res.executionTimeMs != null) {
        maxTimeMs =
          maxTimeMs == null
            ? res.executionTimeMs
            : Math.max(maxTimeMs, res.executionTimeMs);
      }
      if (res.peakMemoryKb != null) {
        maxMemKb =
          maxMemKb == null
            ? res.peakMemoryKb
            : Math.max(maxMemKb, res.peakMemoryKb);
      }

      let caseVerdict: SubmissionVerdict = res.verdict;
      if (caseVerdict === "ACCEPTED") {
        if (
          normalizeJudgeOutput(res.stdout) !==
          normalizeJudgeOutput(tc.expectedOutput)
        ) {
          caseVerdict = "WRONG_ANSWER";
        }
      }

      testResultRows.push({
        submissionId: submission.id,
        testCaseId: tc.id,
        orderIndex: i,
        isPublic: tc.isPublic,
        verdict: caseVerdict,
        executionTimeMs: res.executionTimeMs,
        peakMemoryKb: res.peakMemoryKb,
        // Never persist or emit actual outputs for hidden test cases
        actualOutput: tc.isPublic ? res.stdout : null,
        errorOutput: tc.isPublic ? res.stderr || null : null,
        ...(tc.isPublic
          ? { input: tc.input, expectedOutput: tc.expectedOutput }
          : {}),
      });

      if (caseVerdict === "ACCEPTED") {
        passedCount += 1;
      } else {
        finalVerdict = caseVerdict;
        if (res.stderr) {
          runtimeError = tc.isPublic
            ? res.stderr
            : `Runtime diagnostics redacted on hidden test case #${i + 1}.`;
        }
        break;
      }
    }
  }

  const completedAt = new Date();

  const committed = await prisma.$transaction(async (tx) => {
    if (submission.contestId) {
      await tx.$queryRaw`SELECT id FROM "Contest" WHERE id = ${submission.contestId} FOR UPDATE`;
    }
    // Serialize XP, progress and achievements for every submission by this user.
    await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${submission.userId} FOR UPDATE`;
    await tx.$queryRaw`SELECT id FROM "Submission" WHERE id = ${submission.id} FOR UPDATE`;
    const current = await tx.submission.findUnique({
      where: { id: submission.id }, select: { verdict: true, isFlagged: true },
    });
    if (!current || !["QUEUED", "RUNNING"].includes(current.verdict)) return false;

    await tx.submission.update({
      where: { id: submission.id },
      data: {
        verdict: finalVerdict,
        passedCount,
        totalCount,
        executionTimeMs: maxTimeMs,
        peakMemoryKb: maxMemKb,
        compileOutput,
        runtimeError,
        completedAt,
      },
    });

    if (testResultRows.length > 0) {
      await tx.submissionTestResult.createMany({
        data: testResultRows.map((row) => ({
          submissionId: row.submissionId,
          testCaseId: row.testCaseId,
          orderIndex: row.orderIndex,
          isPublic: row.isPublic,
          verdict: row.verdict,
          executionTimeMs: row.executionTimeMs,
          peakMemoryKb: row.peakMemoryKb,
          actualOutput: row.actualOutput,
          errorOutput: row.errorOutput,
        })),
      });
    }

    const existingProgress = await tx.userProblemProgress.findUnique({
      where: {
        userId_problemId: {
          userId: submission.userId,
          problemId: submission.problemId,
        },
      },
      select: { status: true, firstSolvedAt: true },
    });

    const alreadySolved = existingProgress?.status === "SOLVED";
    const nextStatus =
      alreadySolved || finalVerdict === "ACCEPTED" ? "SOLVED" : "ATTEMPTED";

    await tx.userProblemProgress.upsert({
      where: {
        userId_problemId: {
          userId: submission.userId,
          problemId: submission.problemId,
        },
      },
      update: {
        status: nextStatus,
        bestVerdict:
          alreadySolved || finalVerdict === "ACCEPTED"
            ? "ACCEPTED"
            : finalVerdict,
        firstSolvedAt:
          existingProgress?.firstSolvedAt ??
          (finalVerdict === "ACCEPTED" ? completedAt : null),
        lastAttemptAt: completedAt,
        attemptsCount: { increment: 1 },
      },
      create: {
        userId: submission.userId,
        problemId: submission.problemId,
        status: nextStatus,
        bestVerdict: finalVerdict,
        firstSolvedAt: finalVerdict === "ACCEPTED" ? completedAt : null,
        lastAttemptAt: completedAt,
        attemptsCount: 1,
      },
    });

    if (finalVerdict === "ACCEPTED") {
      await applyAcceptedGamification(tx, {
        userId: submission.userId,
        problemId: submission.problemId,
        submissionId: submission.id,
        wasAlreadySolved: alreadySolved,
        now: completedAt,
      });
    }

    if (submission.contestId && !current.isFlagged) {
      await recalculateContestStandings(tx, submission.contestId);
    }
    return true;
  }, { timeout: 30_000, maxWait: 10_000 });
  if (!committed) return;

  await publishJudgeSnapshot(publisher, {
    submissionId: submission.id,
    status: "COMPLETED",
    verdict: finalVerdict,
    passedCount,
    totalCount,
    executionTimeMs: maxTimeMs,
    peakMemoryKb: maxMemKb,
    compileOutput,
    runtimeError,
    diagnostics: batch.diagnostics,
    testResults: testResultRows.map((row) => ({
      orderIndex: row.orderIndex,
      isPublic: row.isPublic,
      verdict: row.verdict,
      executionTimeMs: row.executionTimeMs,
      peakMemoryKb: row.peakMemoryKb,
      ...(row.isPublic
        ? {
            input: row.input,
            expectedOutput: row.expectedOutput,
            actualOutput: row.actualOutput,
            errorOutput: row.errorOutput,
          }
        : {}),
    })),
    updatedAt: completedAt.toISOString(),
  });
}
