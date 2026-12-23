import { execFile, spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import path from "node:path";
import type { ProgrammingLanguage, SubmissionVerdict } from "@prisma/client";
import { parseCompilerDiagnostics, type CompilerDiagnostic } from "../src/lib/languages";
import type { CompilerJobPayload, CompilerJobResult } from "../src/lib/queue";

const SANDBOX_IMAGE =
  process.env.JUDGE_SANDBOX_IMAGE || process.env.JUDGE_DOCKER_IMAGE || "ctrlhell-judge-sandbox:latest";
const SECCOMP_PROFILE = path.resolve(
  process.cwd(),
  "docker/judge/seccomp-judge.json",
);
const RESULT_PREFIX = "__CTRLHELL_RESULT__:";

interface RawContainerCaseOutput {
  id?: string;
  verdict: SubmissionVerdict;
  stdout?: string;
  stderr?: string;
  compileOutput?: string;
  exitCode?: number;
  executionTimeMs?: number;
  peakMemoryKb?: number;
}

export interface BatchSandboxCaseInput {
  id: string;
  input: string;
}

export interface BatchSandboxCaseResult {
  id: string;
  verdict: SubmissionVerdict;
  stdout: string;
  stderr: string;
  exitCode: number | null;
  executionTimeMs: number | null;
  peakMemoryKb: number | null;
}

export interface BatchSandboxOutcome {
  verdict: SubmissionVerdict;
  compileOutput: string;
  diagnostics: CompilerDiagnostic[];
  stderr: string;
  results: BatchSandboxCaseResult[];
}

function assertSafeRelativeName(name: string): string {
  const base = path.basename(name);
  if (
    base !== name ||
    name.includes("..") ||
    !/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(name)
  ) {
    throw new Error(`Unsafe filename rejected: ${name}`);
  }
  return base;
}

async function runContainerizedJob(
  serializedJob: string,
  hardTimeoutMs: number,
  runtimeMemoryMb = 256,
): Promise<{
  code: number | null;
  stdout: string;
  stderr: string;
  killedByWatchdog: boolean;
}> {
  const containerName = `ctrlhell-job-${randomUUID().slice(0, 12)}`;
  // Compiler toolchains (g++ with <bits/stdc++.h>, rustc, javac) require >256MB during
  // compilation, while the compiled user binary is strictly constrained to runtimeMemoryMb.
  const containerMemMb = Math.min(Math.max(runtimeMemoryMb + 512, 768), 1024);
  const memFlag = `${containerMemMb}m`;

  const runtime = process.env.JUDGE_RUNTIME?.trim();
  // Public deployments must run on a dedicated isolated judge node; the runtime
  // name is configured by the operator and never taken from user input.
  const runArgs = [
    "run",
    "-i",
    "--rm",
    "--name",
    containerName,
    "--label",
    "ctrlhell.sandbox=true",
    ...(runtime ? ["--runtime", runtime] : []),
    "--network=none",
    "--read-only",
    "--tmpfs",
    "/workspace:rw,exec,nosuid,nodev,size=64m,uid=10001,gid=10001",
    "--tmpfs",
    "/tmp:rw,noexec,nosuid,nodev,size=128m,uid=10001,gid=10001",
    "--user",
    "10001:10001",
    "--cap-drop=ALL",
    "--security-opt=no-new-privileges:true",
    `--security-opt=seccomp=${SECCOMP_PROFILE}`,
    "--cpus=1",
    `--memory=${memFlag}`,
    `--memory-swap=${memFlag}`,
    "--pids-limit=64",
    SANDBOX_IMAGE,
  ];

  return await new Promise((resolve, reject) => {
    const child = spawn("docker", runArgs, { stdio: ["pipe", "pipe", "pipe"] });
    const stdout: Buffer[] = [];
    const stderr: Buffer[] = [];
    let outSize = 0;
    let errSize = 0;
    let killedByWatchdog = false;
    let settled = false;
    let cleanupPromise: Promise<void> | null = null;
    const MAX_CAPTURE = 512 * 1024;

    function cleanupContainer(): Promise<void> {
      if (!cleanupPromise) cleanupPromise = new Promise((done) => {
        execFile("docker", ["rm", "-f", containerName], { timeout: 5000 }, () => done());
      });
      return cleanupPromise;
    }

    function abort() {
      void cleanupContainer();
      child.kill("SIGKILL");
    }

    child.stdout.on("data", (chunk: Buffer) => {
      const keep = chunk.subarray(0, Math.max(0, MAX_CAPTURE - outSize));
      stdout.push(keep); outSize += keep.length;
      if (keep.length !== chunk.length) abort();
    });
    child.stderr.on("data", (chunk: Buffer) => {
      const keep = chunk.subarray(0, Math.max(0, MAX_CAPTURE - errSize));
      stderr.push(keep); errSize += keep.length;
      if (keep.length !== chunk.length) abort();
    });

    const timer = setTimeout(() => { killedByWatchdog = true; abort(); }, hardTimeoutMs);

    child.on("error", (error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      void cleanupContainer();
      reject(error);
    });
    // Closing a container early can cause EPIPE; it must not crash the worker.
    child.stdin.on("error", () => { if (!settled && !killedByWatchdog) abort(); });

    child.on("close", (code) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      // Explicitly remove after termination as well, including failed starts.
      void (async () => { await cleanupPromise; cleanupPromise = null; await cleanupContainer(); })().then(() => {
        resolve({ code, stdout: Buffer.concat(stdout).toString("utf8"),
          stderr: Buffer.concat(stderr).toString("utf8"), killedByWatchdog });
      });
    });
    child.stdin.end(serializedJob, "utf8");
  });

}

async function executeSingleCase(
  payload: CompilerJobPayload,
  memoryLimitMb: number,
): Promise<Omit<CompilerJobResult, "jobId" | "status" | "updatedAt">> {
  const safeFiles = payload.files.map((file) => ({
    name: assertSafeRelativeName(file.name),
    content: file.content,
  }));
  const safeEntry = assertSafeRelativeName(payload.entryFile);
  const hardTimeoutMs = 15_000 + payload.timeoutMs;

  const runResult = await runContainerizedJob(
    JSON.stringify({
      mode: "single",
      language: payload.language,
      entryFile: safeEntry,
      files: safeFiles,
      stdin: payload.stdin,
      timeoutMs: payload.timeoutMs,
      memoryLimitMb,
    }),
    hardTimeoutMs,
    memoryLimitMb,
  );

  if (runResult.killedByWatchdog) {
    return {
      verdict: "TIME_LIMIT_EXCEEDED",
      stderr: `Container terminated after exceeding ${hardTimeoutMs}ms hard watchdog limit.`,
      executionTimeMs: payload.timeoutMs,
    };
  }

  const resultLine = runResult.stdout
    .split("\n")
    .find((line) => line.startsWith(RESULT_PREFIX));

  if (!resultLine) {
    if (runResult.code === 137) {
      return {
        verdict: "MEMORY_LIMIT_EXCEEDED",
        stderr: "Sandbox container killed (cgroup memory or resource limit exceeded).",
      };
    }
    return {
      verdict: "INTERNAL_JUDGE_ERROR",
      stderr:
        "Sandbox exited unexpectedly. Please retry.",
    };
  }

  const parsed = JSON.parse(
    resultLine.slice(RESULT_PREFIX.length),
  ) as RawContainerCaseOutput;

  const diagnostics =
    parsed.verdict === "COMPILATION_ERROR"
      ? parseCompilerDiagnostics(parsed.compileOutput, safeEntry)
      : [];

  return {
    verdict: parsed.verdict,
    stdout: parsed.stdout ?? "",
    stderr: parsed.stderr ?? "",
    compileOutput: parsed.compileOutput ?? "",
    diagnostics,
    exitCode: parsed.exitCode ?? null,
    executionTimeMs: parsed.executionTimeMs ?? null,
    peakMemoryKb: parsed.peakMemoryKb ?? null,
  };
}

export function executeInSandbox(payload: CompilerJobPayload) {
  return executeSingleCase(payload, 256);
}

export async function executeBatchInSandbox(params: {
  language: ProgrammingLanguage;
  files: Array<{ name: string; content: string }>;
  entryFile: string;
  testCases: BatchSandboxCaseInput[];
  timeoutMs: number;
  memoryLimitMb?: number;
  stopOnError?: boolean;
}): Promise<BatchSandboxOutcome> {
  const results: BatchSandboxCaseResult[] = [];
  // Deliberately trade compile-once speed for isolation: no other test case
  // input or mutable workspace is ever present in this container.
  for (const tc of params.testCases) {
    const result = await executeSingleCase({
      jobId: randomUUID(), userId: null, language: params.language,
      files: params.files, entryFile: params.entryFile, stdin: tc.input,
      timeoutMs: params.timeoutMs, createdAt: new Date().toISOString(),
    }, params.memoryLimitMb ?? 256);
    if (result.verdict === "COMPILATION_ERROR" || result.verdict === "INTERNAL_JUDGE_ERROR") {
      return { verdict: result.verdict, compileOutput: result.compileOutput ?? "",
        diagnostics: result.diagnostics ?? [], stderr: result.stderr ?? "", results };
    }
    results.push({
      id: tc.id, verdict: result.verdict ?? "INTERNAL_JUDGE_ERROR",
      stdout: result.stdout ?? "", stderr: result.stderr ?? "",
      exitCode: result.exitCode ?? null, executionTimeMs: result.executionTimeMs ?? null,
      peakMemoryKb: result.peakMemoryKb ?? null,
    });
    if ((params.stopOnError ?? true) && result.verdict !== "ACCEPTED") break;
  }
  return { verdict: "ACCEPTED", compileOutput: "", diagnostics: [], stderr: "", results };
}
