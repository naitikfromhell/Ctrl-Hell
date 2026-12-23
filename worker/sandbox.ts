import { execFile, spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import path from "node:path";
import type { ProgrammingLanguage, SubmissionVerdict } from "@prisma/client";
import { parseCompilerDiagnostics, type CompilerDiagnostic } from "../src/lib/languages";
import type { CompilerJobPayload, CompilerJobResult } from "../src/lib/queue";

const SANDBOX_IMAGE =
  process.env.JUDGE_SANDBOX_IMAGE || "ctrlhell-judge-sandbox:latest";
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
  results?: RawContainerCaseOutput[];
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

  const runArgs = [
    "run",
    "-i",
    "--rm",
    "--name",
    containerName,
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

  return await new Promise((resolve) => {
    const child = spawn("docker", runArgs, {
      stdio: ["pipe", "pipe", "pipe"],
    });

    let stdout = "";
    let stderr = "";
    let killedByWatchdog = false;
    const MAX_CAPTURE = 512 * 1024;

    child.stdout.on("data", (chunk: Buffer) => {
      if (stdout.length < MAX_CAPTURE) {
        stdout += chunk.toString("utf8");
      }
    });

    child.stderr.on("data", (chunk: Buffer) => {
      if (stderr.length < MAX_CAPTURE) {
        stderr += chunk.toString("utf8");
      }
    });

    const timer = setTimeout(() => {
      killedByWatchdog = true;
      execFile("docker", ["kill", containerName], () => {});
    }, hardTimeoutMs);

    child.on("close", (code) => {
      clearTimeout(timer);
      resolve({ code, stdout, stderr, killedByWatchdog });
    });

    child.stdin.write(serializedJob, "utf8", () => {
      child.stdin.end();
    });
  });
}

export async function executeInSandbox(
  payload: CompilerJobPayload,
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
      memoryLimitMb: 256,
    }),
    hardTimeoutMs,
    256,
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
        runResult.stderr.trim() ||
        `Sandbox exited unexpectedly (code ${runResult.code ?? "unknown"}).`,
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

export async function executeBatchInSandbox(params: {
  language: ProgrammingLanguage;
  files: Array<{ name: string; content: string }>;
  entryFile: string;
  testCases: BatchSandboxCaseInput[];
  timeoutMs: number;
  memoryLimitMb?: number;
  stopOnError?: boolean;
}): Promise<BatchSandboxOutcome> {
  const safeFiles = params.files.map((file) => ({
    name: assertSafeRelativeName(file.name),
    content: file.content,
  }));
  const safeEntry = assertSafeRelativeName(params.entryFile);

  const hardTimeoutMs =
    18_000 + params.testCases.length * (params.timeoutMs + 500);

  const runResult = await runContainerizedJob(
    JSON.stringify({
      mode: "batch",
      language: params.language,
      entryFile: safeEntry,
      files: safeFiles,
      testCases: params.testCases,
      timeoutMs: params.timeoutMs,
      memoryLimitMb: params.memoryLimitMb ?? 256,
      stopOnError: params.stopOnError ?? true,
    }),
    hardTimeoutMs,
    params.memoryLimitMb ?? 256,
  );

  if (runResult.killedByWatchdog) {
    return {
      verdict: "TIME_LIMIT_EXCEEDED",
      compileOutput: "",
      diagnostics: [],
      stderr: `Batch container exceeded ${hardTimeoutMs}ms watchdog limit.`,
      results: [],
    };
  }

  const resultLine = runResult.stdout
    .split("\n")
    .find((line) => line.startsWith(RESULT_PREFIX));

  if (!resultLine) {
    if (runResult.code === 137) {
      return {
        verdict: "MEMORY_LIMIT_EXCEEDED",
        compileOutput: "",
        diagnostics: [],
        stderr: "Sandbox container terminated by cgroup memory limit.",
        results: [],
      };
    }
    return {
      verdict: "INTERNAL_JUDGE_ERROR",
      compileOutput: "",
      diagnostics: [],
      stderr:
        runResult.stderr.trim() ||
        `Batch sandbox exited unexpectedly (code ${runResult.code ?? "unknown"}).`,
      results: [],
    };
  }

  const parsed = JSON.parse(
    resultLine.slice(RESULT_PREFIX.length),
  ) as RawContainerCaseOutput;

  if (parsed.verdict === "COMPILATION_ERROR") {
    return {
      verdict: "COMPILATION_ERROR",
      compileOutput: parsed.compileOutput ?? "",
      diagnostics: parseCompilerDiagnostics(parsed.compileOutput, safeEntry),
      stderr: "",
      results: [],
    };
  }

  if (parsed.verdict === "INTERNAL_JUDGE_ERROR") {
    return {
      verdict: "INTERNAL_JUDGE_ERROR",
      compileOutput: "",
      diagnostics: [],
      stderr: parsed.stderr ?? "Internal judge error.",
      results: [],
    };
  }

  const mappedResults: BatchSandboxCaseResult[] = (parsed.results ?? []).map(
    (item, idx) => ({
      id: item.id ?? params.testCases[idx]?.id ?? String(idx),
      verdict: item.verdict,
      stdout: item.stdout ?? "",
      stderr: item.stderr ?? "",
      exitCode: item.exitCode ?? null,
      executionTimeMs: item.executionTimeMs ?? null,
      peakMemoryKb: item.peakMemoryKb ?? null,
    }),
  );

  return {
    verdict: "ACCEPTED",
    compileOutput: "",
    diagnostics: [],
    stderr: "",
    results: mappedResults,
  };
}
