import { Queue } from "bullmq";
import type { ProgrammingLanguage, SubmissionVerdict } from "@prisma/client";
import type { CompilerDiagnostic } from "./languages";

export const COMPILER_RUN_QUEUE_NAME = "ctrlhell-compiler-run";
export const JUDGE_QUEUE_NAME = "ctrlhell-judge";

export interface CompilerJobPayload {
  jobId: string;
  userId: string | null;
  language: ProgrammingLanguage;
  files: Array<{ name: string; content: string }>;
  entryFile: string;
  stdin: string;
  timeoutMs: number;
  createdAt: string;
}

export interface CompilerJobResult {
  jobId: string;
  status: "QUEUED" | "RUNNING" | "COMPLETED";
  verdict?: SubmissionVerdict;
  stdout?: string;
  stderr?: string;
  compileOutput?: string;
  diagnostics?: CompilerDiagnostic[];
  exitCode?: number | null;
  executionTimeMs?: number | null;
  peakMemoryKb?: number | null;
  updatedAt: string;
}

export interface JudgeSubmissionJobPayload {
  submissionId: string;
}

export interface ProblemRunJobPayload {
  jobId: string;
  userId: string | null;
  problemId: string;
  language: ProgrammingLanguage;
  code: string;
  customStdin?: string;
  useCustomInput: boolean;
  createdAt: string;
}

export interface ProblemRunCaseOutcome {
  orderIndex: number;
  label: string;
  input: string;
  expectedOutput?: string;
  actualOutput: string;
  stderr: string;
  verdict: SubmissionVerdict;
  executionTimeMs: number | null;
  peakMemoryKb: number | null;
}

export interface ProblemRunResult {
  jobId: string;
  status: "QUEUED" | "RUNNING" | "COMPLETED";
  verdict?: SubmissionVerdict;
  compileOutput?: string;
  diagnostics?: CompilerDiagnostic[];
  cases?: ProblemRunCaseOutcome[];
  errorMessage?: string;
  updatedAt: string;
}

export interface JudgeStreamSnapshot {
  submissionId: string;
  status: "QUEUED" | "RUNNING" | "COMPLETED";
  verdict: SubmissionVerdict;
  passedCount: number;
  totalCount: number;
  executionTimeMs: number | null;
  peakMemoryKb: number | null;
  compileOutput?: string | null;
  runtimeError?: string | null;
  diagnostics?: CompilerDiagnostic[];
  testResults?: Array<{
    orderIndex: number;
    isPublic: boolean;
    verdict: SubmissionVerdict;
    executionTimeMs: number | null;
    peakMemoryKb: number | null;
    input?: string;
    expectedOutput?: string;
    actualOutput?: string | null;
    errorOutput?: string | null;
  }>;
  updatedAt: string;
}

export function compilerJobKey(jobId: string): string {
  return `compiler:job:${jobId}`;
}

export function compilerEventChannel(jobId: string): string {
  return `compiler:events:${jobId}`;
}

export function problemRunJobKey(jobId: string): string {
  return `problem-run:job:${jobId}`;
}

export function problemRunEventChannel(jobId: string): string {
  return `problem-run:events:${jobId}`;
}

export function judgeEventChannel(submissionId: string): string {
  return `judge:events:${submissionId}`;
}

export function getBullMqConnectionConfig(worker = true) {
  const raw = process.env.REDIS_URL || "redis://localhost:6379";
  const parsed = new URL(raw);
  return {
    host: parsed.hostname || "localhost",
    port: parsed.port ? Number(parsed.port) : 6379,
    username: parsed.username ? decodeURIComponent(parsed.username) : undefined,
    password: parsed.password ? decodeURIComponent(parsed.password) : undefined,
    db: parsed.pathname.length > 1 ? Number(parsed.pathname.slice(1)) : 0,
    ...(parsed.protocol === "rediss:" ? { tls: {} } : {}),
    maxRetriesPerRequest: worker ? null : 1,
    connectTimeout: 5000,
  };
}

const globalForQueue = globalThis as unknown as {
  compilerQueue: Queue<CompilerJobPayload> | undefined;
  judgeQueue: Queue<JudgeSubmissionJobPayload | ProblemRunJobPayload> | undefined;
};

export function getCompilerRunQueue(): Queue<CompilerJobPayload> {
  if (!globalForQueue.compilerQueue) {
    globalForQueue.compilerQueue = new Queue<CompilerJobPayload>(
      COMPILER_RUN_QUEUE_NAME,
      {
        connection: getBullMqConnectionConfig(false),
        defaultJobOptions: {
          attempts: 1,
          removeOnComplete: 100,
          removeOnFail: 100,
        },
      },
    );
  }
  return globalForQueue.compilerQueue;
}

export function getJudgeQueue(): Queue<
  JudgeSubmissionJobPayload | ProblemRunJobPayload
> {
  if (!globalForQueue.judgeQueue) {
    globalForQueue.judgeQueue = new Queue<
      JudgeSubmissionJobPayload | ProblemRunJobPayload
    >(JUDGE_QUEUE_NAME, {
      connection: getBullMqConnectionConfig(false),
      defaultJobOptions: {
        attempts: 1,
        removeOnComplete: 200,
        removeOnFail: 200,
      },
    });
  }
  return globalForQueue.judgeQueue;
}
