import "./env";
import { releaseExecutionSlot } from "../src/lib/execution-admission";
import { prisma } from "../src/lib/prisma";
import { markSubmissionFailed, startSubmissionReconciler } from "./recovery";
import { Worker } from "bullmq";
import Redis from "ioredis";
import {
  COMPILER_RUN_QUEUE_NAME,
  JUDGE_QUEUE_NAME,
  compilerEventChannel,
  compilerJobKey,
  problemRunJobKey,
  problemRunEventChannel,
  getBullMqConnectionConfig,
  type CompilerJobPayload,
  type CompilerJobResult,
  type JudgeSubmissionJobPayload,
  type ProblemRunJobPayload,
} from "../src/lib/queue";
import { executeInSandbox } from "./sandbox";
import { processProblemRunJob, processSubmissionJob } from "./judge";


const redisUrl = process.env.REDIS_URL || "redis://localhost:6379";
const publisher = new Redis(redisUrl, { maxRetriesPerRequest: null });
function concurrencyLimit(raw: string | undefined, fallback: number) {
  const value = Number(raw);
  return Number.isInteger(value) && value >= 1 && value <= 16 ? value : fallback;
}
const judgeConcurrency = concurrencyLimit(process.env.JUDGE_CONCURRENCY, 2);
const compilerConcurrency = concurrencyLimit(process.env.COMPILER_CONCURRENCY, 2);

async function publishUpdate(result: CompilerJobResult) {
  const serialized = JSON.stringify(result);
  await publisher.set(compilerJobKey(result.jobId), serialized, "EX", 1800);
  await publisher.publish(compilerEventChannel(result.jobId), serialized);
}

const compilerWorker = new Worker<CompilerJobPayload>(
  COMPILER_RUN_QUEUE_NAME,
  async (job) => {
    const { jobId } = job.data;

    await publishUpdate({
      jobId,
      status: "RUNNING",
      updatedAt: new Date().toISOString(),
    });

    try {
      const outcome = await executeInSandbox(job.data);
      const completed: CompilerJobResult = {
        jobId,
        status: "COMPLETED",
        ...outcome,
        updatedAt: new Date().toISOString(),
      };
      await publishUpdate(completed);
      return completed;
    } catch (err) {
      console.error("[ctrlhell-worker] compiler execution failed", err);
      const failed: CompilerJobResult = {
        jobId,
        status: "COMPLETED",
        verdict: "INTERNAL_JUDGE_ERROR",
        stderr: "Execution worker could not complete the job. Please retry.",
        updatedAt: new Date().toISOString(),
      };
      await publishUpdate(failed);
      return failed;
    } finally {
      await releaseExecutionSlot(jobId).catch(() => {});
    }
  },
  {
    connection: getBullMqConnectionConfig(),
    concurrency: compilerConcurrency,
  },
);

const judgeWorker = new Worker<JudgeSubmissionJobPayload | ProblemRunJobPayload>(
  JUDGE_QUEUE_NAME,
  async (job) => {
    const id = "submissionId" in job.data ? job.data.submissionId : job.data.jobId;
    try {
      if ("submissionId" in job.data) {
        await processSubmissionJob(publisher, id);
        return { submissionId: id };
      }
      await processProblemRunJob(publisher, job.data);
      return { jobId: id };
    } catch (err) {
      console.error("[ctrlhell-worker] judge execution failed", err);
      if ("submissionId" in job.data) {
        await markSubmissionFailed(publisher, id);
      } else {
        await publishProblemFailure(id);
      }
      throw err;
    } finally {
      await releaseExecutionSlot(id).catch(() => {});
    }
  },
  {
    connection: getBullMqConnectionConfig(),
    concurrency: judgeConcurrency,
  },
);

compilerWorker.on("ready", () => {
  console.log(
    `[ctrlhell-worker] Compiler queue "${COMPILER_RUN_QUEUE_NAME}" ready (concurrency=${compilerConcurrency})`,
  );
});

judgeWorker.on("ready", () => {
  console.log(
    `[ctrlhell-worker] Judge queue "${JUDGE_QUEUE_NAME}" ready (concurrency=${judgeConcurrency})`,
  );
});

async function publishProblemFailure(jobId: string) {
  const snapshot = JSON.stringify({
    jobId, status: "COMPLETED", verdict: "INTERNAL_JUDGE_ERROR",
    errorMessage: "Judge could not complete the run. Please retry.", updatedAt: new Date().toISOString(),
  });
  await publisher.set(problemRunJobKey(jobId), snapshot, "EX", 1800);
  await publisher.publish(problemRunEventChannel(jobId), snapshot);
}

compilerWorker.on("error", (error) => console.error("[ctrlhell-worker] compiler worker error", error));
judgeWorker.on("error", (error) => console.error("[ctrlhell-worker] judge worker error", error));
compilerWorker.on("failed", (job, err) => {
  console.error(`[ctrlhell-worker] Compiler job ${job?.id ?? "unknown"} failed:`, err);
  if (job) void publishUpdate({
    jobId: job.data.jobId, status: "COMPLETED", verdict: "INTERNAL_JUDGE_ERROR",
    stderr: "Execution worker failed.", updatedAt: new Date().toISOString(),
  }).catch(console.error);
  if (job?.id) void releaseExecutionSlot(job.id).catch(() => {});
});

judgeWorker.on("failed", (job, err) => {
  console.error(`[ctrlhell-worker] Judge job ${job?.id ?? "unknown"} failed:`, err);
  if (job) {
    const id = "submissionId" in job.data ? job.data.submissionId : job.data.jobId;
    void ("submissionId" in job.data ? markSubmissionFailed(publisher, id) : publishProblemFailure(id)).catch(console.error);
    void releaseExecutionSlot(id).catch(() => {});
  }
});

const stopReconciler = startSubmissionReconciler(publisher);

async function shutdown(signal: string) {
  stopReconciler();
  console.log(`[ctrlhell-worker] Received ${signal}, shutting down...`);
  await Promise.all([compilerWorker.close(), judgeWorker.close()]);
  publisher.disconnect();
  await prisma.$disconnect();
  process.exit(0);
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
