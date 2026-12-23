import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { Worker } from "bullmq";
import Redis from "ioredis";
import {
  COMPILER_RUN_QUEUE_NAME,
  JUDGE_QUEUE_NAME,
  compilerEventChannel,
  compilerJobKey,
  getBullMqConnectionConfig,
  type CompilerJobPayload,
  type CompilerJobResult,
  type JudgeSubmissionJobPayload,
  type ProblemRunJobPayload,
} from "../src/lib/queue";
import { executeInSandbox } from "./sandbox";
import { processProblemRunJob, processSubmissionJob } from "./judge";

function loadEnvFile() {
  const envPath = path.resolve(process.cwd(), ".env");
  if (!existsSync(envPath)) return;
  const lines = readFileSync(envPath, "utf8").split("\n");
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (process.env[key] === undefined) {
      process.env[key] = val;
    }
  }
}

loadEnvFile();

const redisUrl = process.env.REDIS_URL || "redis://localhost:6379";
const publisher = new Redis(redisUrl, { maxRetriesPerRequest: null });
const concurrency = Number(process.env.JUDGE_CONCURRENCY || 4);

async function publishUpdate(result: CompilerJobResult) {
  const serialized = JSON.stringify(result);
  await publisher.set(compilerJobKey(result.jobId), serialized, "EX", 600);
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
      const failed: CompilerJobResult = {
        jobId,
        status: "COMPLETED",
        verdict: "INTERNAL_JUDGE_ERROR",
        stderr:
          err instanceof Error ? err.message : "Unexpected judge worker error.",
        updatedAt: new Date().toISOString(),
      };
      await publishUpdate(failed);
      return failed;
    }
  },
  {
    connection: getBullMqConnectionConfig(),
    concurrency,
  },
);

const judgeWorker = new Worker<JudgeSubmissionJobPayload | ProblemRunJobPayload>(
  JUDGE_QUEUE_NAME,
  async (job) => {
    if ("submissionId" in job.data) {
      await processSubmissionJob(publisher, job.data.submissionId);
      return { submissionId: job.data.submissionId };
    }
    await processProblemRunJob(publisher, job.data);
    return { jobId: job.data.jobId };
  },
  {
    connection: getBullMqConnectionConfig(),
    concurrency,
  },
);

compilerWorker.on("ready", () => {
  console.log(
    `[ctrlhell-worker] Compiler queue "${COMPILER_RUN_QUEUE_NAME}" ready (concurrency=${concurrency})`,
  );
});

judgeWorker.on("ready", () => {
  console.log(
    `[ctrlhell-worker] Judge queue "${JUDGE_QUEUE_NAME}" ready (concurrency=${concurrency})`,
  );
});

compilerWorker.on("failed", (job, err) => {
  console.error(`[ctrlhell-worker] Compiler job ${job?.id ?? "unknown"} failed:`, err);
});

judgeWorker.on("failed", (job, err) => {
  console.error(`[ctrlhell-worker] Judge job ${job?.id ?? "unknown"} failed:`, err);
});

async function shutdown(signal: string) {
  console.log(`[ctrlhell-worker] Received ${signal}, shutting down...`);
  await Promise.all([compilerWorker.close(), judgeWorker.close()]);
  publisher.disconnect();
  process.exit(0);
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
