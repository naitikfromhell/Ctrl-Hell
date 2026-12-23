import type Redis from "ioredis";
import { prisma } from "../src/lib/prisma";
import { getJudgeQueue, judgeEventChannel, type JudgeStreamSnapshot } from "../src/lib/queue";
import { releaseExecutionSlot } from "../src/lib/execution-admission";

/** Atomic conditional terminal transition; retries cannot overwrite a real verdict. */
export async function markSubmissionFailed(publisher: Redis, submissionId: string) {
  const completedAt = new Date();
  const result = await prisma.submission.updateMany({
    where: { id: submissionId, verdict: { in: ["QUEUED", "RUNNING"] } },
    data: { verdict: "INTERNAL_JUDGE_ERROR", runtimeError: "Judge could not complete this submission. Please retry.", completedAt },
  });
  if (!result.count) return;
  const submission = await prisma.submission.findUnique({ where: { id: submissionId },
    select: { totalCount: true, passedCount: true } });
  const event: JudgeStreamSnapshot = {
    submissionId, status: "COMPLETED", verdict: "INTERNAL_JUDGE_ERROR",
    passedCount: submission?.passedCount ?? 0, totalCount: submission?.totalCount ?? 0,
    executionTimeMs: null, peakMemoryKb: null, runtimeError: "Judge could not complete this submission. Please retry.",
    updatedAt: completedAt.toISOString(),
  };
  await publisher.publish(judgeEventChannel(submissionId), JSON.stringify(event));
}

/** The persisted submission row is a durable dispatch record (outbox).
 * BullMQ job IDs are deterministic; missing dispatches can be recovered safely.
 */
export function startSubmissionReconciler(publisher: Redis): () => void {
  let busy = false;
  let stopped = false;
  async function reconcile() {
    if (busy || stopped) return;
    busy = true;
    try {
      const queue = getJudgeQueue();
      const pending = await prisma.submission.findMany({
        where: { verdict: { in: ["QUEUED", "RUNNING"] }, createdAt: { lt: new Date(Date.now() - 30_000) } },
        orderBy: { createdAt: "asc" }, take: 200,
        select: { id: true, createdAt: true, verdict: true },
      });
      for (const row of pending) {
        if (stopped) break;
        const job = await queue.getJob(row.id);
        const state = job ? await job.getState() : "missing";
        if (state === "failed" || state === "completed") {
          await markSubmissionFailed(publisher, row.id);
          await releaseExecutionSlot(row.id).catch(() => {});
          continue;
        }
        if (state !== "missing" && state !== "unknown") continue;
        if (Date.now() - row.createdAt.getTime() > 30 * 60_000) {
          await markSubmissionFailed(publisher, row.id);
          await releaseExecutionSlot(row.id).catch(() => {});
        } else {
          await queue.add("judge-submission", { submissionId: row.id }, { jobId: row.id });
        }
      }
    } catch (error) {
      console.error("[ctrlhell-worker] submission recovery failed", error);
    } finally { busy = false; }
  }
  const timer = setInterval(() => void reconcile(), 15_000);
  void reconcile();
  return () => { stopped = true; clearInterval(timer); };
}
