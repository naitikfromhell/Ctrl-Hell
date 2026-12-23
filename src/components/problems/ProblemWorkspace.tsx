"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import type { Monaco } from "@monaco-editor/react";
import type { editor } from "monaco-editor";
import type {
  AssistantLanguage,
  Difficulty,
  ProblemProgressStatus,
  ProgrammingLanguage,
  SubmissionVerdict,
} from "@prisma/client";
import {
  ArrowLeft,
  Bookmark,
  Clock,
  Cpu,
  Download,
  EyeOff,
  History,
  Lightbulb,
  Lock,
  Maximize2,
  Minimize2,
  Play,
  RotateCcw,
  Send,
  Timer,
  Undo2,
  Wand2,
} from "lucide-react";
import { SUPPORTED_LANGUAGES, getLanguageConfig } from "@/lib/languages";
import type {
  JudgeStreamSnapshot,
  ProblemRunResult,
} from "@/lib/queue";
import { useTheme } from "@/components/theme/ThemeProvider";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { CodeBlock } from "@/components/ui/CodeBlock";
import { Select } from "@/components/ui/Select";
import { Skeleton } from "@/components/ui/Skeleton";
import { Textarea } from "@/components/ui/Textarea";
import { useToast } from "@/components/ui/Toast";
import { ProblemDiscussionsTab } from "@/components/problems/ProblemDiscussionsTab";
import { ProblemNotesTab } from "@/components/problems/ProblemNotesTab";
import { SaveToPlaylistMenu } from "@/components/problems/SaveToPlaylistMenu";
import { HellBotPanel } from "@/components/hellbot/HellBotPanel";
import type { HellBotExecutionContext } from "@/lib/hellbot/types";
import { cn } from "@/lib/utils";

const MonacoEditor = dynamic(
  () => import("@monaco-editor/react").then((mod) => mod.default),
  {
    ssr: false,
    loading: () => <Skeleton className="h-[420px] w-full rounded-md" />,
  },
);

export interface ProblemDetailPayload {
  id: string;
  slug: string;
  title: string;
  statement: string;
  inputFormat: string;
  outputFormat: string;
  constraints: string;
  difficulty: Difficulty;
  topics: string[];
  examples: Array<{ input: string; output: string; explanation: string }>;
  hints: string[];
  timeComplexity: string;
  spaceComplexity: string;
  timeLimitMs: number;
  memoryLimitMb: number;
  xpReward: number;
  starterCodes: Array<{ language: ProgrammingLanguage; code: string }>;
  testCases: Array<{
    id: string;
    input: string;
    expectedOutput: string;
    explanation: string | null;
    orderIndex: number;
  }>;
  progress: {
    status: ProblemProgressStatus;
    isBookmarked: boolean;
    savedCode: Record<string, string> | null;
    attemptsCount: number;
  };
  recentSubmissions: Array<{
    id: string;
    language: string;
    verdict: SubmissionVerdict;
    passedCount: number;
    totalCount: number;
    executionTimeMs: number | null;
    peakMemoryKb: number | null;
    createdAt: string;
  }>;
}

interface EditorialResponse {
  editorial: string;
  timeComplexity: string;
  spaceComplexity: string;
  solutionUnlocked: boolean;
  referenceLanguage: ProgrammingLanguage | null;
  referenceSolution: string | null;
}

function verdictVariant(v?: SubmissionVerdict) {
  if (v === "ACCEPTED") return "success";
  if (v === "QUEUED" || v === "RUNNING") return "orange";
  if (
    v === "TIME_LIMIT_EXCEEDED" ||
    v === "MEMORY_LIMIT_EXCEEDED" ||
    v === "OUTPUT_LIMIT_EXCEEDED"
  ) {
    return "warning";
  }
  return "danger";
}

function defineThemes(monaco: Monaco) {
  monaco.editor.defineTheme("ctrlhell-obsidian", {
    base: "vs-dark",
    inherit: true,
    rules: [
      { token: "comment", foreground: "6B7280", fontStyle: "italic" },
      { token: "keyword", foreground: "F43F5E", fontStyle: "bold" },
      { token: "string", foreground: "FB923C" },
      { token: "number", foreground: "38BDF8" },
    ],
    colors: {
      "editor.background": "#0A0B0E",
      "editor.foreground": "#F4F5F7",
      "editor.lineHighlightBackground": "#14161D",
      "editorLineNumber.activeForeground": "#E11D48",
      "editor.selectionBackground": "#E11D4833",
      "editorCursor.foreground": "#F97316",
    },
  });
  monaco.editor.defineTheme("ctrlhell-alabaster", {
    base: "vs",
    inherit: true,
    rules: [
      { token: "comment", foreground: "6C7385", fontStyle: "italic" },
      { token: "keyword", foreground: "C8102E", fontStyle: "bold" },
      { token: "string", foreground: "EA580C" },
    ],
    colors: {
      "editor.background": "#F8FAFC",
      "editor.foreground": "#0B0D12",
      "editor.lineHighlightBackground": "#ECEEF2",
    },
  });
}

export function ProblemWorkspace({
  problem,
  initialLanguage = "CPP20",
  initialFontSize = 14,
  initialTabSize = 2,
  isAuthenticated,
  currentUserId,
  defaultHellbotLanguage = "ENGLISH",
  contestSlug,
}: {
  problem: ProblemDetailPayload;
  initialLanguage?: ProgrammingLanguage;
  initialFontSize?: number;
  initialTabSize?: number;
  isAuthenticated: boolean;
  currentUserId?: string;
  defaultHellbotLanguage?: AssistantLanguage;
  contestSlug?: string;
}) {
  const { resolvedTheme } = useTheme();
  const { pushToast } = useToast();

  const starterMap = useMemo(() => {
    const map = new Map<ProgrammingLanguage, string>();
    for (const sc of problem.starterCodes) map.set(sc.language, sc.code);
    return map;
  }, [problem.starterCodes]);

  const getInitialCode = useCallback(
    (lang: ProgrammingLanguage) => {
      const dbDraft = problem.progress.savedCode?.[lang];
      if (dbDraft) return dbDraft;
      if (typeof window !== "undefined") {
        try {
          const local = window.localStorage.getItem(
            `ctrlhell-prob:${problem.slug}:${lang}`,
          );
          if (local) return local;
        } catch {
          // Ignore storage error
        }
      }
      return starterMap.get(lang) ?? getLanguageConfig(lang).starterCode;
    },
    [problem.progress.savedCode, problem.slug, starterMap],
  );

  const [leftTab, setLeftTab] = useState<
    "description" | "editorial" | "submissions" | "discussions" | "notes" | "hellbot"
  >("description");
  const [language, setLanguage] = useState<ProgrammingLanguage>(initialLanguage);
  const [code, setCode] = useState<string>(() => getInitialCode(initialLanguage));
  const [fontSize, setFontSize] = useState<number>(initialFontSize);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [interviewSecondsLeft, setInterviewSecondsLeft] = useState<number | null>(
    null,
  );
  const [restoreCode, setRestoreCode] = useState<string | null>(null);

  const [isBookmarked, setIsBookmarked] = useState(problem.progress.isBookmarked);
  const [solveStatus, setSolveStatus] = useState<ProblemProgressStatus>(
    problem.progress.status,
  );
  const [revealedHints, setRevealedHints] = useState<number>(0);

  // Editorial & Submissions
  const [editorialData, setEditorialData] = useState<EditorialResponse | null>(null);
  const [editorialLoading, setEditorialLoading] = useState(false);
  const [submissions, setSubmissions] = useState(problem.recentSubmissions);

  // Run / Submit Console
  const [ioMode, setIoMode] = useState<"samples" | "custom">("samples");
  const [customStdin, setCustomStdin] = useState<string>(
    problem.testCases[0]?.input ?? "",
  );
  const [isExecuting, setIsExecuting] = useState(false);
  const [runOutcome, setRunOutcome] = useState<ProblemRunResult | null>(null);
  const [judgeOutcome, setJudgeOutcome] = useState<JudgeStreamSnapshot | null>(
    null,
  );

  const editorRef = useRef<editor.IStandaloneCodeEditor | null>(null);
  const monacoRef = useRef<Monaco | null>(null);
  const streamRef = useRef<EventSource | null>(null);

  const langCfg = useMemo(() => getLanguageConfig(language), [language]);

  // Auto-save locally and to DB (if authenticated)
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        window.localStorage.setItem(
          `ctrlhell-prob:${problem.slug}:${language}`,
          code,
        );
      } catch {
        // Ignore storage error
      }
      if (isAuthenticated) {
        void fetch(`/api/problems/${problem.slug}/draft`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ language, code }),
        }).catch(() => {});
      }
    }, 600);
    return () => clearTimeout(timer);
  }, [code, language, problem.slug, isAuthenticated]);

  // Sync compiler diagnostics to Monaco markers
  useEffect(() => {
    const monaco = monacoRef.current;
    const ed = editorRef.current;
    if (!monaco || !ed) return;
    const model = ed.getModel();
    if (!model) return;

    const diagnostics =
      judgeOutcome?.diagnostics ?? runOutcome?.diagnostics ?? [];
    const markers: editor.IMarkerData[] = diagnostics.map((d) => ({
      severity: monaco.MarkerSeverity.Error,
      startLineNumber: Math.max(1, d.line),
      startColumn: Math.max(1, d.column),
      endLineNumber: Math.max(1, d.line),
      endColumn: Math.max(2, d.column + 12),
      message: d.message,
    }));
    monaco.editor.setModelMarkers(model, "ctrlhell-judge", markers);
  }, [judgeOutcome, runOutcome]);

  useEffect(() => {
    return () => {
      streamRef.current?.close();
    };
  }, []);

  useEffect(() => {
    if (interviewSecondsLeft === null || interviewSecondsLeft <= 0) return;
    const interval = setInterval(() => {
      setInterviewSecondsLeft((prev) =>
        prev !== null && prev > 0 ? prev - 1 : 0,
      );
    }, 1000);
    return () => clearInterval(interval);
  }, [interviewSecondsLeft]);

  function toggleInterviewMode() {
    if (interviewSecondsLeft !== null) {
      setInterviewSecondsLeft(null);
      pushToast({
        variant: "info",
        title: "Interview simulation ended",
      });
      return;
    }
    const mins =
      problem.difficulty === "EASY"
        ? 25
        : problem.difficulty === "MEDIUM"
          ? 40
          : 55;
    setInterviewSecondsLeft(mins * 60);
    setLeftTab("description");
    pushToast({
      variant: "info",
      title: `Interview Simulation Started (${mins}m)`,
      description: "Hints and editorial are hidden while the timer runs.",
    });
  }

  function formatTimer(secs: number): string {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function handleLanguageSwitch(nextLang: ProgrammingLanguage) {
    setLanguage(nextLang);
    setCode(getInitialCode(nextLang));
    setRestoreCode(null);
  }

  async function handleToggleBookmark() {
    if (!isAuthenticated) {
      pushToast({
        variant: "info",
        title: "Sign in required",
        description: "Sign in to bookmark challenges.",
      });
      return;
    }
    const res = await fetch(`/api/problems/${problem.slug}/bookmark`, {
      method: "POST",
    });
    if (res.ok) {
      const payload = (await res.json()) as { isBookmarked: boolean };
      setIsBookmarked(payload.isBookmarked);
    }
  }

  async function loadEditorial() {
    setLeftTab("editorial");
    if (!isAuthenticated || editorialData) return;
    setEditorialLoading(true);
    try {
      const res = await fetch(`/api/problems/${problem.slug}/editorial`);
      if (res.ok) {
        const data = (await res.json()) as EditorialResponse;
        setEditorialData(data);
      }
    } finally {
      setEditorialLoading(false);
    }
  }

  const handleRunSamples = useCallback(async () => {
    if (isExecuting) return;
    streamRef.current?.close();
    setIsExecuting(true);
    setJudgeOutcome(null);
    setRunOutcome({
      jobId: "pending",
      status: "QUEUED",
      updatedAt: new Date().toISOString(),
    });

    try {
      const res = await fetch(`/api/problems/${problem.slug}/run`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          language,
          code,
          useCustomInput: ioMode === "custom",
          customStdin,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setIsExecuting(false);
        pushToast({
          variant: "error",
          title: "Run rejected",
          description: data.error || "Check your code.",
        });
        return;
      }

      const es = new EventSource(`/api/problems/run/stream/${data.jobId}`);
      streamRef.current = es;
      es.onmessage = (ev) => {
        const snap = JSON.parse(ev.data) as ProblemRunResult;
        setRunOutcome(snap);
        if (snap.status === "COMPLETED") {
          setIsExecuting(false);
          es.close();
        }
      };
      es.onerror = () => {
        es.close();
        setIsExecuting(false);
      };
    } catch {
      setIsExecuting(false);
    }
  }, [isExecuting, problem.slug, language, code, ioMode, customStdin, pushToast]);

  const handleSubmitOfficial = useCallback(async () => {
    if (!isAuthenticated) {
      pushToast({
        variant: "info",
        title: "Sign in to submit",
        description: "Official submissions require an authenticated account.",
      });
      return;
    }
    if (isExecuting) return;
    streamRef.current?.close();
    setIsExecuting(true);
    setRunOutcome(null);
    setJudgeOutcome({
      submissionId: "pending",
      status: "QUEUED",
      verdict: "QUEUED",
      passedCount: 0,
      totalCount: problem.testCases.length,
      executionTimeMs: null,
      peakMemoryKb: null,
      updatedAt: new Date().toISOString(),
    });

    try {
      const res = await fetch(`/api/problems/${problem.slug}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          language,
          code,
          ...(contestSlug ? { contestSlug } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setIsExecuting(false);
        pushToast({
          variant: "error",
          title: "Submission rejected",
          description: data.error || "Try again shortly.",
        });
        return;
      }

      const submissionId = data.submissionId as string;
      const es = new EventSource(`/api/submissions/${submissionId}/stream`);
      streamRef.current = es;

      es.onmessage = (ev) => {
        const snap = JSON.parse(ev.data) as JudgeStreamSnapshot;
        setJudgeOutcome(snap);
        if (snap.status === "COMPLETED") {
          setIsExecuting(false);
          es.close();
          if (snap.verdict === "ACCEPTED") {
            setSolveStatus("SOLVED");
            setEditorialData(null); // Allow reference solution unlock
          } else if (solveStatus === "UNATTEMPTED") {
            setSolveStatus("ATTEMPTED");
          }
          setSubmissions((prev) => [
            {
              id: snap.submissionId,
              language,
              verdict: snap.verdict,
              passedCount: snap.passedCount,
              totalCount: snap.totalCount,
              executionTimeMs: snap.executionTimeMs,
              peakMemoryKb: snap.peakMemoryKb,
              createdAt: snap.updatedAt,
            },
            ...prev.filter((s) => s.id !== snap.submissionId),
          ]);
        }
      };

      es.onerror = async () => {
        es.close();
        try {
          const poll = await fetch(`/api/submissions/${submissionId}`);
          if (poll.ok) {
            const payload = await poll.json();
            const sub = payload.submission;
            setJudgeOutcome({
              submissionId: sub.id,
              status: "COMPLETED",
              verdict: sub.verdict,
              passedCount: sub.passedCount,
              totalCount: sub.totalCount,
              executionTimeMs: sub.executionTimeMs,
              peakMemoryKb: sub.peakMemoryKb,
              compileOutput: sub.compileOutput,
              runtimeError: sub.runtimeError,
              testResults: sub.testResults,
              updatedAt: sub.completedAt ?? sub.createdAt,
            });
          }
        } finally {
          setIsExecuting(false);
        }
      };
    } catch {
      setIsExecuting(false);
    }
  }, [
    isAuthenticated,
    isExecuting,
    problem.slug,
    problem.testCases.length,
    language,
    code,
    contestSlug,
    solveStatus,
    pushToast,
  ]);

  async function inspectSubmission(id: string) {
    const res = await fetch(`/api/submissions/${id}`);
    if (!res.ok) return;
    const { submission: sub } = await res.json();
    setRunOutcome(null);
    setJudgeOutcome({
      submissionId: sub.id,
      status:
        sub.verdict === "QUEUED" || sub.verdict === "RUNNING"
          ? sub.verdict
          : "COMPLETED",
      verdict: sub.verdict,
      passedCount: sub.passedCount,
      totalCount: sub.totalCount,
      executionTimeMs: sub.executionTimeMs,
      peakMemoryKb: sub.peakMemoryKb,
      compileOutput: sub.compileOutput,
      runtimeError: sub.runtimeError,
      testResults: sub.testResults,
      updatedAt: sub.completedAt ?? sub.createdAt,
    });
  }

  function jumpToLine(line: number, col = 1) {
    const ed = editorRef.current;
    if (!ed) return;
    ed.revealLineInCenter(line);
    ed.setPosition({ lineNumber: line, column: col });
    ed.focus();
  }

  function handleFormat() {
    const ed = editorRef.current;
    const action = ed?.getAction("editor.action.formatDocument");
    if (action) {
      void action.run();
    } else {
      setCode((prev) =>
        prev
          .split("\n")
          .map((l) => l.replace(/\s+$/, ""))
          .join("\n"),
      );
    }
  }

  function handleDownload() {
    const blob = new Blob([code], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${problem.slug}.${langCfg.extension}`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleReset() {
    setRestoreCode(code);
    setCode(starterMap.get(language) ?? langCfg.starterCode);
  }

  return (
    <div
      className={cn(
        "mx-auto flex w-full flex-col gap-4 px-4 py-5 sm:px-6 lg:px-8",
        isFullscreen || focusMode
          ? "fixed inset-0 z-50 max-w-none bg-canvas overflow-y-auto"
          : "max-w-[1480px]",
      )}
    >
      {/* Top Problem Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-surface px-4 py-3">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/problems"
            className="inline-flex items-center gap-1 font-mono text-xs text-ink-secondary hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Archive
          </Link>
          <span className="text-line-strong">|</span>
          <h1 className="text-base font-bold text-ink sm:text-lg">
            {problem.title}
          </h1>
          <Badge
            variant={
              problem.difficulty === "EASY"
                ? "success"
                : problem.difficulty === "MEDIUM"
                  ? "orange"
                  : "crimson"
            }
          >
            {problem.difficulty}
          </Badge>
          {solveStatus === "SOLVED" && (
            <Badge variant="success">SOLVED</Badge>
          )}
          {contestSlug && (
            <Link href={`/contests/${contestSlug}`}>
              <Badge variant="crimson">CONTEST MODE</Badge>
            </Link>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-ink-muted">
          <span>{problem.timeLimitMs}ms</span>
          <span>·</span>
          <span>{problem.memoryLimitMb}MB</span>
          <SaveToPlaylistMenu
            problemId={problem.id}
            isAuthenticated={isAuthenticated}
          />
          <button
            type="button"
            aria-label="Toggle Focus Mode"
            onClick={() => setFocusMode((prev) => !prev)}
            className={cn(
              "ml-1 inline-flex h-8 items-center gap-1 rounded border px-2.5 transition-colors cursor-pointer",
              focusMode
                ? "border-crimson bg-[var(--accent-crimson-soft)] text-crimson"
                : "border-line-strong bg-code text-ink-secondary hover:text-ink",
            )}
          >
            <EyeOff className="h-3.5 w-3.5" />
            <span>{focusMode ? "Exit Focus" : "Focus"}</span>
          </button>
          <button
            type="button"
            aria-label="Toggle Interview Simulation"
            onClick={toggleInterviewMode}
            className={cn(
              "inline-flex h-8 items-center gap-1 rounded border px-2.5 transition-colors cursor-pointer",
              interviewSecondsLeft !== null
                ? "border-orange bg-[var(--accent-orange-soft)] text-orange"
                : "border-line-strong bg-code text-ink-secondary hover:text-ink",
            )}
          >
            <Timer className="h-3.5 w-3.5" />
            <span>
              {interviewSecondsLeft !== null
                ? formatTimer(interviewSecondsLeft)
                : "Interview"}
            </span>
          </button>
          <button
            type="button"
            aria-label="Toggle bookmark"
            onClick={() => void handleToggleBookmark()}
            className={cn(
              "inline-flex h-8 items-center gap-1 rounded border px-2.5 transition-colors cursor-pointer",
              isBookmarked
                ? "border-orange/50 bg-[var(--accent-orange-soft)] text-orange"
                : "border-line-strong bg-code text-ink-secondary hover:text-ink",
            )}
          >
            <Bookmark
              className="h-3.5 w-3.5"
              fill={isBookmarked ? "currentColor" : "none"}
            />
            <span>{isBookmarked ? "Saved" : "Save"}</span>
          </button>
        </div>
      </div>

      {/* Main Split View */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left: Description / Editorial / Submissions */}
        <div className="flex flex-col overflow-hidden rounded-lg border border-line bg-surface lg:col-span-5 lg:max-h-[82vh]">
          <div className="flex flex-wrap border-b border-line bg-elevated/40 px-2 pt-1">
            {[
              { id: "description", label: "Description" },
              ...(interviewSecondsLeft === null
                ? [{ id: "editorial", label: "Editorial" }]
                : []),
              { id: "submissions", label: `Submissions (${submissions.length})` },
              ...(interviewSecondsLeft === null && !contestSlug
                ? [
                    { id: "discussions", label: "Discussions" },
                    { id: "notes", label: "Notes" },
                  ]
                : []),
              ...(!contestSlug ? [{ id: "hellbot", label: "HellBot" }] : []),
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  if (tab.id === "editorial") void loadEditorial();
                  else setLeftTab(tab.id as typeof leftTab);
                }}
                className={cn(
                  "relative px-3 py-2.5 font-mono text-xs font-medium cursor-pointer",
                  leftTab === tab.id
                    ? "text-ink after:absolute after:right-0 after:bottom-0 after:left-0 after:h-0.5 after:bg-crimson"
                    : "text-ink-muted hover:text-ink-secondary",
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex-1 space-y-5 overflow-y-auto p-5 text-sm leading-relaxed">
            {leftTab === "description" && (
              <>
                <div className="flex flex-wrap gap-1.5">
                  {problem.topics.map((t) => (
                    <Badge key={t}>{t}</Badge>
                  ))}
                  <Badge variant="orange">+{problem.xpReward} XP</Badge>
                </div>

                <p className="whitespace-pre-line text-ink">
                  {problem.statement}
                </p>

                <div className="space-y-1.5">
                  <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-ink-secondary">
                    Input Format
                  </h2>
                  <p className="whitespace-pre-line text-xs text-ink-secondary">
                    {problem.inputFormat}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-ink-secondary">
                    Output Format
                  </h2>
                  <p className="whitespace-pre-line text-xs text-ink-secondary">
                    {problem.outputFormat}
                  </p>
                </div>

                <div className="space-y-3">
                  <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-ink-secondary">
                    Examples
                  </h2>
                  {problem.examples.map((ex, idx) => (
                    <div
                      key={idx}
                      className="space-y-2 rounded-md border border-line bg-code p-3.5 font-mono text-xs"
                    >
                      <p className="font-semibold text-orange">
                        Example {idx + 1}
                      </p>
                      <div>
                        <span className="text-ink-muted">Input:</span>
                        <pre className="mt-0.5 whitespace-pre-wrap text-ink">
                          {ex.input}
                        </pre>
                      </div>
                      <div>
                        <span className="text-ink-muted">Output:</span>
                        <pre className="mt-0.5 whitespace-pre-wrap text-emerald-500">
                          {ex.output}
                        </pre>
                      </div>
                      <p className="font-sans text-xs text-ink-secondary">
                        {ex.explanation}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="space-y-1.5">
                  <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-ink-secondary">
                    Constraints
                  </h2>
                  <pre className="rounded border border-line bg-code p-3 font-mono text-xs whitespace-pre-wrap text-ink-secondary">
                    {problem.constraints}
                  </pre>
                </div>

                {/* Progressive Hints */}
                {problem.hints.length > 0 && interviewSecondsLeft === null && (
                  <div className="space-y-2 border-t border-line pt-4">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase text-orange">
                        <Lightbulb className="h-3.5 w-3.5" />
                        Progressive Hints ({revealedHints}/{problem.hints.length})
                      </span>
                      {revealedHints < problem.hints.length && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setRevealedHints((h) => h + 1)}
                        >
                          Reveal Next Hint
                        </Button>
                      )}
                    </div>
                    {problem.hints.slice(0, revealedHints).map((hint, i) => (
                      <div
                        key={i}
                        className="rounded-md border border-orange/30 bg-[var(--accent-orange-soft)] p-3 text-xs text-ink"
                      >
                        <strong className="font-mono text-orange">
                          Hint {i + 1}:
                        </strong>{" "}
                        {hint}
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}

            {leftTab === "editorial" && (
              <div className="space-y-4">
                {!isAuthenticated ? (
                  <div className="rounded-md border border-line bg-code p-5 text-center space-y-3">
                    <Lock className="mx-auto h-5 w-5 text-orange" />
                    <p className="text-sm font-medium text-ink">
                      Sign in to read the editorial
                    </p>
                    <Link
                      href={`/login?callbackUrl=/problems/${problem.slug}`}
                      className="inline-flex h-9 items-center rounded-md bg-crimson px-4 font-mono text-xs text-white"
                    >
                      Sign In
                    </Link>
                  </div>
                ) : editorialLoading ? (
                  <Skeleton className="h-36 w-full" />
                ) : editorialData ? (
                  <>
                    <div className="flex flex-wrap gap-2">
                      <Badge variant="outline">
                        Time: {editorialData.timeComplexity}
                      </Badge>
                      <Badge variant="outline">
                        Space: {editorialData.spaceComplexity}
                      </Badge>
                    </div>
                    <div className="space-y-2">
                      <h2 className="font-mono text-xs font-semibold uppercase text-ink-secondary">
                        Algorithmic Approach
                      </h2>
                      <p className="whitespace-pre-line text-sm text-ink">
                        {editorialData.editorial}
                      </p>
                    </div>
                    <div className="space-y-2 border-t border-line pt-4">
                      <h2 className="font-mono text-xs font-semibold uppercase text-ink-secondary">
                        Reference Solution
                      </h2>
                      {editorialData.solutionUnlocked &&
                      editorialData.referenceSolution ? (
                        <CodeBlock
                          code={editorialData.referenceSolution}
                          filename={`reference.${getLanguageConfig(editorialData.referenceLanguage ?? "CPP20").extension}`}
                        />
                      ) : (
                        <div className="flex items-start gap-2.5 rounded-md border border-line bg-code p-4 text-xs text-ink-secondary">
                          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-crimson" />
                          <span>
                            Reference solution is locked. Achieve an{" "}
                            <strong className="text-ink">Accepted</strong>{" "}
                            verdict on this problem to unlock the verified
                            reference implementation.
                          </span>
                        </div>
                      )}
                    </div>
                  </>
                ) : (
                  <p className="text-xs text-ink-muted">
                    Unable to load editorial.
                  </p>
                )}
              </div>
            )}

            {leftTab === "submissions" && (
              <div className="space-y-2.5">
                {!isAuthenticated ? (
                  <p className="text-xs text-ink-secondary">
                    Sign in to view your official submission history.
                  </p>
                ) : submissions.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-10 text-center text-xs text-ink-muted">
                    <History className="mb-2 h-5 w-5" />
                    <span>No official submissions yet.</span>
                  </div>
                ) : (
                  submissions.map((sub) => (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => void inspectSubmission(sub.id)}
                      className="flex w-full items-center justify-between rounded-md border border-line bg-code px-3.5 py-2.5 text-left transition-colors hover:border-crimson/50 cursor-pointer"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <Badge variant={verdictVariant(sub.verdict)}>
                            {sub.verdict}
                          </Badge>
                          <span className="font-mono text-[11px] text-ink-secondary">
                            {sub.language}
                          </span>
                        </div>
                        <p className="font-mono text-[11px] text-ink-muted">
                          {sub.passedCount}/{sub.totalCount} cases ·{" "}
                          {new Date(sub.createdAt).toLocaleString()}
                        </p>
                      </div>
                      <div className="text-right font-mono text-[11px] text-ink-secondary">
                        <div>
                          {sub.executionTimeMs != null
                            ? `${sub.executionTimeMs}ms`
                            : "—"}
                        </div>
                        <div className="text-ink-muted">
                          {sub.peakMemoryKb != null
                            ? `${(sub.peakMemoryKb / 1024).toFixed(1)}MB`
                            : "—"}
                        </div>
                      </div>
                    </button>
                  ))
                )}
              </div>
            )}

            {leftTab === "discussions" && (
              <ProblemDiscussionsTab
                slug={problem.slug}
                isAuthenticated={isAuthenticated}
                currentUserId={currentUserId}
              />
            )}

            {leftTab === "notes" && (
              <ProblemNotesTab
                slug={problem.slug}
                isAuthenticated={isAuthenticated}
              />
            )}

            {leftTab === "hellbot" && (
              <HellBotPanel
                programmingLanguage={language}
                code={code}
                problemSlug={problem.slug}
                isAuthenticated={isAuthenticated}
                defaultLanguage={defaultHellbotLanguage}
                executionContext={(() => {
                  if (judgeOutcome) {
                    const failedPublic = judgeOutcome.testResults?.find(
                      (tr) => tr.isPublic && tr.verdict !== "ACCEPTED",
                    );
                    return {
                      verdict: judgeOutcome.verdict,
                      compileOutput: judgeOutcome.compileOutput,
                      runtimeError: judgeOutcome.runtimeError,
                      failedCase: failedPublic
                        ? {
                            input: failedPublic.input ?? "",
                            expectedOutput: failedPublic.expectedOutput ?? null,
                            actualOutput: failedPublic.actualOutput ?? null,
                          }
                        : null,
                    } satisfies HellBotExecutionContext;
                  }
                  if (runOutcome) {
                    const failedRun = runOutcome.cases?.find(
                      (c) => c.verdict !== "ACCEPTED",
                    );
                    return {
                      verdict: runOutcome.verdict ?? null,
                      compileOutput: runOutcome.compileOutput ?? null,
                      stderr: failedRun?.stderr ?? runOutcome.errorMessage ?? null,
                      failedCase: failedRun
                        ? {
                            input: failedRun.input,
                            expectedOutput: failedRun.expectedOutput ?? null,
                            actualOutput: failedRun.actualOutput,
                          }
                        : null,
                    } satisfies HellBotExecutionContext;
                  }
                  return null;
                })()}
              />
            )}
          </div>
        </div>

        {/* Right: Code Editor + Judge Output */}
        <div className="flex flex-col gap-4 lg:col-span-7">
          {/* Editor Card */}
          <div className="flex flex-col overflow-hidden rounded-lg border border-line bg-surface">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-elevated/40 px-3 py-2">
              <div className="flex flex-wrap items-center gap-2">
                <div className="w-44">
                  <Select
                    aria-label="Solution Language"
                    value={language}
                    onChange={(e) =>
                      handleLanguageSwitch(e.target.value as ProgrammingLanguage)
                    }
                    className="h-8 text-xs"
                  >
                    {SUPPORTED_LANGUAGES.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.label}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="w-20">
                  <Select
                    aria-label="Editor Font Size"
                    value={String(fontSize)}
                    onChange={(e) => setFontSize(Number(e.target.value))}
                    className="h-8 text-xs"
                  >
                    {[12, 13, 14, 15, 16, 18].map((sz) => (
                      <option key={sz} value={sz}>
                        {sz}px
                      </option>
                    ))}
                  </Select>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <Button size="sm" variant="ghost" onClick={handleFormat} title="Format">
                  <Wand2 className="h-3.5 w-3.5" />
                </Button>
                <Button size="sm" variant="ghost" onClick={handleDownload} title="Download">
                  <Download className="h-3.5 w-3.5" />
                </Button>
                {restoreCode ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setCode(restoreCode);
                      setRestoreCode(null);
                    }}
                  >
                    <Undo2 className="h-3.5 w-3.5" />
                    Restore
                  </Button>
                ) : (
                  <Button size="sm" variant="ghost" onClick={handleReset} title="Reset">
                    <RotateCcw className="h-3.5 w-3.5" />
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="ghost"
                  aria-label="Toggle fullscreen"
                  onClick={() => setIsFullscreen((p) => !p)}
                >
                  {isFullscreen ? (
                    <Minimize2 className="h-3.5 w-3.5" />
                  ) : (
                    <Maximize2 className="h-3.5 w-3.5" />
                  )}
                </Button>
              </div>
            </div>

            <div className={isFullscreen ? "h-[52vh]" : "h-[400px]"}>
              <MonacoEditor
                height="100%"
                language={langCfg.monacoLanguage}
                value={code}
                theme={
                  resolvedTheme === "dark"
                    ? "ctrlhell-obsidian"
                    : "ctrlhell-alabaster"
                }
                beforeMount={defineThemes}
                onMount={(ed, monaco) => {
                  editorRef.current = ed;
                  monacoRef.current = monaco;
                }}
                onChange={(v) => setCode(v ?? "")}
                options={{
                  fontSize,
                  tabSize: initialTabSize,
                  fontFamily: "var(--font-jetbrains-mono), monospace",
                  minimap: { enabled: false },
                  autoIndent: "full",
                  matchBrackets: "always",
                  autoClosingBrackets: "always",
                  scrollBeyondLastLine: false,
                  automaticLayout: true,
                  padding: { top: 10, bottom: 10 },
                }}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-elevated/30 px-3 py-2.5">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setIoMode("samples")}
                  className={cn(
                    "rounded px-2.5 py-1 font-mono text-xs cursor-pointer",
                    ioMode === "samples"
                      ? "bg-surface text-ink border border-line-strong"
                      : "text-ink-muted hover:text-ink",
                  )}
                >
                  Public Cases ({problem.testCases.length})
                </button>
                <button
                  type="button"
                  onClick={() => setIoMode("custom")}
                  className={cn(
                    "rounded px-2.5 py-1 font-mono text-xs cursor-pointer",
                    ioMode === "custom"
                      ? "bg-surface text-ink border border-line-strong"
                      : "text-ink-muted hover:text-ink",
                  )}
                >
                  Custom Input
                </button>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  loading={isExecuting && Boolean(runOutcome)}
                  disabled={isExecuting}
                  onClick={() => void handleRunSamples()}
                  className="font-mono text-xs"
                >
                  <Play className="h-3.5 w-3.5 text-orange" />
                  Run
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  loading={isExecuting && Boolean(judgeOutcome)}
                  disabled={isExecuting}
                  onClick={() => void handleSubmitOfficial()}
                  className="font-mono text-xs uppercase tracking-wider"
                >
                  <Send className="h-3.5 w-3.5" />
                  Submit
                </Button>
              </div>
            </div>
          </div>

          {/* Custom Stdin (when Custom Input mode selected) */}
          {ioMode === "custom" && (
            <div className="rounded-lg border border-line bg-surface p-3.5">
              <Textarea
                aria-label="Custom stdin"
                label="Custom Test Input"
                mono
                value={customStdin}
                onChange={(e) => setCustomStdin(e.target.value)}
                className="min-h-[84px] text-xs"
              />
            </div>
          )}

          {/* Judge & Run Verdict Panel */}
          {(runOutcome || judgeOutcome) && (
            <div className="space-y-3 rounded-lg border border-line bg-surface p-4">
              {judgeOutcome && (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2.5">
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-xs font-semibold uppercase text-ink-secondary">
                        Official Judge Verdict
                      </span>
                      <Badge variant={verdictVariant(judgeOutcome.verdict)}>
                        {judgeOutcome.verdict}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-3 font-mono text-xs text-ink-secondary">
                      <span>
                        {judgeOutcome.passedCount}/{judgeOutcome.totalCount}{" "}
                        passed
                      </span>
                      {judgeOutcome.executionTimeMs != null && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-orange" />
                          {judgeOutcome.executionTimeMs}ms
                        </span>
                      )}
                      {judgeOutcome.peakMemoryKb != null && (
                        <span className="inline-flex items-center gap-1">
                          <Cpu className="h-3.5 w-3.5 text-crimson" />
                          {(judgeOutcome.peakMemoryKb / 1024).toFixed(1)}MB
                        </span>
                      )}
                    </div>
                  </div>

                  {judgeOutcome.compileOutput && (
                    <pre className="max-h-44 overflow-auto rounded border border-crimson/40 bg-[var(--accent-crimson-soft)] p-3 font-mono text-xs whitespace-pre-wrap text-crimson">
                      {judgeOutcome.compileOutput}
                    </pre>
                  )}

                  {judgeOutcome.diagnostics &&
                    judgeOutcome.diagnostics.length > 0 && (
                      <div className="space-y-1 font-mono text-xs">
                        {judgeOutcome.diagnostics.map((d, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => jumpToLine(d.line, d.column)}
                            className="block text-left text-crimson hover:underline cursor-pointer"
                          >
                            Line {d.line}:{d.column} — {d.message}
                          </button>
                        ))}
                      </div>
                    )}

                  {judgeOutcome.runtimeError && (
                    <pre className="max-h-36 overflow-auto rounded border border-orange/40 bg-[var(--accent-orange-soft)] p-3 font-mono text-xs whitespace-pre-wrap text-orange">
                      {judgeOutcome.runtimeError}
                    </pre>
                  )}

                  {judgeOutcome.testResults &&
                    judgeOutcome.testResults.length > 0 && (
                      <div className="space-y-2">
                        {judgeOutcome.testResults.map((tr) => (
                          <div
                            key={tr.orderIndex}
                            className="rounded-md border border-line bg-code p-3 font-mono text-xs"
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-semibold text-ink">
                                {tr.isPublic
                                  ? `Public Case #${tr.orderIndex + 1}`
                                  : `Hidden Test Case #${tr.orderIndex + 1}`}
                              </span>
                              <div className="flex items-center gap-2">
                                {tr.executionTimeMs != null && (
                                  <span className="text-ink-muted">
                                    {tr.executionTimeMs}ms
                                  </span>
                                )}
                                <Badge variant={verdictVariant(tr.verdict)}>
                                  {tr.verdict}
                                </Badge>
                              </div>
                            </div>
                            {tr.isPublic && tr.verdict !== "ACCEPTED" && (
                              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
                                <div>
                                  <p className="text-[10px] text-ink-muted">
                                    INPUT
                                  </p>
                                  <pre className="mt-0.5 whitespace-pre-wrap text-ink">
                                    {tr.input}
                                  </pre>
                                </div>
                                <div>
                                  <p className="text-[10px] text-ink-muted">
                                    EXPECTED
                                  </p>
                                  <pre className="mt-0.5 whitespace-pre-wrap text-emerald-500">
                                    {tr.expectedOutput}
                                  </pre>
                                </div>
                                <div>
                                  <p className="text-[10px] text-ink-muted">
                                    ACTUAL
                                  </p>
                                  <pre className="mt-0.5 whitespace-pre-wrap text-crimson">
                                    {tr.actualOutput ?? "(empty)"}
                                  </pre>
                                </div>
                              </div>
                            )}
                            {!tr.isPublic && tr.verdict !== "ACCEPTED" && (
                              <p className="mt-1.5 font-sans text-xs text-ink-muted">
                                Hidden test case details are protected. Check
                                edge cases, bounds, and complexity constraints.
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                </>
              )}

              {runOutcome && (
                <>
                  <div className="flex items-center justify-between border-b border-line pb-2.5">
                    <span className="font-mono text-xs font-semibold uppercase text-ink-secondary">
                      Sample / Custom Run
                    </span>
                    <Badge
                      variant={
                        runOutcome.verdict
                          ? verdictVariant(runOutcome.verdict)
                          : "orange"
                      }
                    >
                      {runOutcome.verdict ?? runOutcome.status}
                    </Badge>
                  </div>

                  {runOutcome.compileOutput && (
                    <pre className="max-h-40 overflow-auto rounded border border-crimson/40 bg-[var(--accent-crimson-soft)] p-3 font-mono text-xs whitespace-pre-wrap text-crimson">
                      {runOutcome.compileOutput}
                    </pre>
                  )}

                  {runOutcome.cases?.map((c) => (
                    <div
                      key={c.orderIndex}
                      className="space-y-2 rounded-md border border-line bg-code p-3 font-mono text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-ink">
                          {c.label}
                        </span>
                        <div className="flex items-center gap-2">
                          {c.executionTimeMs != null && (
                            <span className="text-ink-muted">
                              {c.executionTimeMs}ms
                            </span>
                          )}
                          <Badge variant={verdictVariant(c.verdict)}>
                            {c.verdict}
                          </Badge>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                        <div>
                          <p className="text-[10px] text-ink-muted">INPUT</p>
                          <pre className="mt-0.5 whitespace-pre-wrap text-ink">
                            {c.input}
                          </pre>
                        </div>
                        {c.expectedOutput !== undefined && (
                          <div>
                            <p className="text-[10px] text-ink-muted">
                              EXPECTED
                            </p>
                            <pre className="mt-0.5 whitespace-pre-wrap text-emerald-500">
                              {c.expectedOutput}
                            </pre>
                          </div>
                        )}
                        <div>
                          <p className="text-[10px] text-ink-muted">ACTUAL</p>
                          <pre className="mt-0.5 whitespace-pre-wrap text-ink">
                            {c.actualOutput || "(empty)"}
                          </pre>
                        </div>
                      </div>
                      {c.stderr && (
                        <pre className="whitespace-pre-wrap text-orange">
                          {c.stderr}
                        </pre>
                      )}
                    </div>
                  ))}
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
