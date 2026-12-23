"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import type { Monaco } from "@monaco-editor/react";
import type { editor } from "monaco-editor";
import type {
  AssistantLanguage,
  ProgrammingLanguage,
  SubmissionVerdict,
} from "@prisma/client";
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  Clock,
  Cpu,
  Download,
  FileCode2,
  Maximize2,
  Minimize2,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Undo2,
  Wand2,
} from "lucide-react";
import {
  SUPPORTED_LANGUAGES,
  getLanguageConfig,
} from "@/lib/languages";
import type { CompilerJobResult } from "@/lib/queue";
import { useTheme } from "@/components/theme/ThemeProvider";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Keycap } from "@/components/ui/Keycap";
import { Select } from "@/components/ui/Select";
import { Skeleton } from "@/components/ui/Skeleton";
import { Textarea } from "@/components/ui/Textarea";
import { useToast } from "@/components/ui/Toast";
import { HellBotPanel } from "@/components/hellbot/HellBotPanel";
import { cn } from "@/lib/utils";

const MonacoEditor = dynamic(
  () => import("@monaco-editor/react").then((mod) => mod.default),
  {
    ssr: false,
    loading: () => <Skeleton className="h-[460px] w-full rounded-md" />,
  },
);

interface WorkspaceFile {
  name: string;
  content: string;
}

interface SavedWorkspace {
  files: WorkspaceFile[];
  entryFile: string;
  stdin: string;
}

const STORAGE_PREFIX = "ctrlhell-compiler-ws:v1:";

function createDefaultWorkspace(lang: ProgrammingLanguage): SavedWorkspace {
  const cfg = getLanguageConfig(lang);
  return {
    files: [{ name: cfg.defaultFilename, content: cfg.starterCode }],
    entryFile: cfg.defaultFilename,
    stdin: "10",
  };
}

function loadSavedWorkspace(lang: ProgrammingLanguage): SavedWorkspace {
  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${lang}`);
      if (raw) {
        const parsed = JSON.parse(raw) as SavedWorkspace;
        if (Array.isArray(parsed.files) && parsed.files.length > 0) {
          return {
            files: parsed.files,
            entryFile: parsed.entryFile || parsed.files[0].name,
            stdin: parsed.stdin ?? "",
          };
        }
      }
    } catch {
      // Ignore storage error
    }
  }
  return createDefaultWorkspace(lang);
}

function getVerdictBadgeVariant(verdict?: SubmissionVerdict) {
  switch (verdict) {
    case "ACCEPTED":
      return "success";
    case "COMPILATION_ERROR":
    case "RUNTIME_ERROR":
    case "INTERNAL_JUDGE_ERROR":
      return "danger";
    case "TIME_LIMIT_EXCEEDED":
    case "MEMORY_LIMIT_EXCEEDED":
    case "OUTPUT_LIMIT_EXCEEDED":
      return "warning";
    default:
      return "default";
  }
}

function defineCtrlHellThemes(monaco: Monaco) {
  monaco.editor.defineTheme("ctrlhell-obsidian", {
    base: "vs-dark",
    inherit: true,
    rules: [
      { token: "comment", foreground: "6B7280", fontStyle: "italic" },
      { token: "keyword", foreground: "F43F5E", fontStyle: "bold" },
      { token: "string", foreground: "FB923C" },
      { token: "number", foreground: "38BDF8" },
      { token: "type", foreground: "E2E8F0" },
    ],
    colors: {
      "editor.background": "#0A0B0E",
      "editor.foreground": "#F4F5F7",
      "editor.lineHighlightBackground": "#14161D",
      "editorLineNumber.foreground": "#4B5563",
      "editorLineNumber.activeForeground": "#E11D48",
      "editor.selectionBackground": "#E11D4833",
      "editorCursor.foreground": "#F97316",
      "editorBracketMatch.background": "#F9731622",
      "editorBracketMatch.border": "#F97316",
    },
  });

  monaco.editor.defineTheme("ctrlhell-alabaster", {
    base: "vs",
    inherit: true,
    rules: [
      { token: "comment", foreground: "6C7385", fontStyle: "italic" },
      { token: "keyword", foreground: "C8102E", fontStyle: "bold" },
      { token: "string", foreground: "EA580C" },
      { token: "number", foreground: "0284C7" },
    ],
    colors: {
      "editor.background": "#F8FAFC",
      "editor.foreground": "#0B0D12",
      "editor.lineHighlightBackground": "#ECEEF2",
      "editorLineNumber.foreground": "#94A3B8",
      "editorLineNumber.activeForeground": "#C8102E",
      "editor.selectionBackground": "#C8102E22",
      "editorCursor.foreground": "#C8102E",
    },
  });
}

export function CompilerWorkspace({
  initialLanguage = "CPP20",
  initialFontSize = 14,
  initialTabSize = 2,
  isAuthenticated = false,
  defaultHellbotLanguage = "ENGLISH",
}: {
  initialLanguage?: ProgrammingLanguage;
  initialFontSize?: number;
  initialTabSize?: number;
  isAuthenticated?: boolean;
  defaultHellbotLanguage?: AssistantLanguage;
}) {
  const { resolvedTheme } = useTheme();
  const { pushToast } = useToast();

  const [language, setLanguage] = useState<ProgrammingLanguage>(initialLanguage);
  const [files, setFiles] = useState<WorkspaceFile[]>(
    () => createDefaultWorkspace(initialLanguage).files,
  );
  const [entryFile, setEntryFile] = useState<string>(
    () => createDefaultWorkspace(initialLanguage).entryFile,
  );
  const [activeFile, setActiveFile] = useState<string>(
    () => createDefaultWorkspace(initialLanguage).entryFile,
  );
  const [stdin, setStdin] = useState<string>("10");
  const [fontSize, setFontSize] = useState<number>(initialFontSize);
  const [editorThemeOverride, setEditorThemeOverride] = useState<
    "auto" | "ctrlhell-obsidian" | "ctrlhell-alabaster"
  >("auto");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [savedNotice, setSavedNotice] = useState<"saved" | "saving">("saved");
  const [restoreSnapshot, setRestoreSnapshot] = useState<SavedWorkspace | null>(
    null,
  );

  // Add-file inline state
  const [addingFile, setAddingFile] = useState(false);
  const [newFileName, setNewFileName] = useState("");

  // Execution state
  const [isRunning, setIsRunning] = useState(false);
  const [jobState, setJobState] = useState<CompilerJobResult | null>(null);
  const [timeoutMs, setTimeoutMs] = useState(2500);
  const [showHellBot, setShowHellBot] = useState(false);

  const editorRef = useRef<editor.IStandaloneCodeEditor | null>(null);
  const monacoRef = useRef<Monaco | null>(null);
  const eventSourceRef = useRef<EventSource | null>(null);

  const langConfig = useMemo(() => getLanguageConfig(language), [language]);
  const currentFile = useMemo(
    () => files.find((f) => f.name === activeFile) ?? files[0],
    [files, activeFile],
  );

  const activeMonacoTheme =
    editorThemeOverride !== "auto"
      ? editorThemeOverride
      : resolvedTheme === "dark"
        ? "ctrlhell-obsidian"
        : "ctrlhell-alabaster";

  // Auto-save workspace debounced
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        window.localStorage.setItem(
          `${STORAGE_PREFIX}${language}`,
          JSON.stringify({ files, entryFile, stdin }),
        );
      } catch {
        // Ignore storage quota error
      }
      setSavedNotice("saved");
    }, 300);
    return () => clearTimeout(timer);
  }, [language, files, entryFile, stdin]);

  function handleLanguageChange(nextLang: ProgrammingLanguage) {
    const ws = loadSavedWorkspace(nextLang);
    setLanguage(nextLang);
    setFiles(ws.files);
    setEntryFile(ws.entryFile);
    setActiveFile(ws.entryFile);
    setStdin(ws.stdin);
    setRestoreSnapshot(null);
    setJobState(null);
  }

  // Sync compilation error markers to Monaco
  useEffect(() => {
    const monaco = monacoRef.current;
    const ed = editorRef.current;
    if (!monaco || !ed) return;
    const model = ed.getModel();
    if (!model) return;

    const diagnostics = jobState?.diagnostics ?? [];
    const matching = diagnostics.filter(
      (d) =>
        d.file === activeFile ||
        d.file === "main" ||
        d.file.endsWith(`.${langConfig.extension}`),
    );

    const markers: editor.IMarkerData[] = matching.map((d) => ({
      severity: monaco.MarkerSeverity.Error,
      startLineNumber: Math.max(1, d.line),
      startColumn: Math.max(1, d.column),
      endLineNumber: Math.max(1, d.line),
      endColumn: Math.max(2, d.column + 12),
      message: d.message,
    }));

    monaco.editor.setModelMarkers(model, "ctrlhell-compiler", markers);
  }, [jobState, activeFile, langConfig.extension]);

  // Cleanup EventSource on unmount
  useEffect(() => {
    return () => {
      eventSourceRef.current?.close();
    };
  }, []);

  const handleRun = useCallback(async () => {
    if (isRunning) return;
    eventSourceRef.current?.close();
    setIsRunning(true);
    setJobState({
      jobId: "pending",
      status: "QUEUED",
      updatedAt: new Date().toISOString(),
    });

    try {
      const response = await fetch("/api/compiler/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          language,
          files,
          entryFile,
          stdin,
          timeoutMs,
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        setIsRunning(false);
        setJobState({
          jobId: "error",
          status: "COMPLETED",
          verdict: "INTERNAL_JUDGE_ERROR",
          stderr: payload.error || "Failed to enqueue execution.",
          updatedAt: new Date().toISOString(),
        });
        pushToast({
          variant: "error",
          title: "Execution rejected",
          description: payload.error || "Check your code and try again.",
        });
        return;
      }

      const { jobId } = payload as { jobId: string };
      const es = new EventSource(`/api/compiler/stream/${jobId}`);
      eventSourceRef.current = es;

      es.onmessage = (event) => {
        try {
          const update = JSON.parse(event.data) as CompilerJobResult;
          setJobState(update);
          if (update.status === "COMPLETED") {
            setIsRunning(false);
            es.close();
          }
        } catch {
          // Ignore malformed chunk
        }
      };

      es.onerror = async () => {
        es.close();
        try {
          const statusRes = await fetch(`/api/compiler/status/${jobId}`);
          if (statusRes.ok) {
            const latest = (await statusRes.json()) as CompilerJobResult;
            setJobState(latest);
          }
        } catch {
          // Ignore fallback poll failure
        } finally {
          setIsRunning(false);
        }
      };
    } catch {
      setIsRunning(false);
      pushToast({
        variant: "error",
        title: "Network error",
        description: "Unable to reach the compiler service.",
      });
    }
  }, [isRunning, language, files, entryFile, stdin, timeoutMs, pushToast]);

  const handleFormat = useCallback(async () => {
    const ed = editorRef.current;
    if (!ed) return;
    const action = ed.getAction("editor.action.formatDocument");
    if (action) {
      await action.run();
    } else {
      // Clean trailing whitespace on every line for languages without built-in Monaco formatter
      setFiles((prev) =>
        prev.map((f) =>
          f.name === activeFile
            ? {
                ...f,
                content: f.content
                  .split("\n")
                  .map((line) => line.replace(/\s+$/, ""))
                  .join("\n"),
              }
            : f,
        ),
      );
    }
    pushToast({
      variant: "info",
      title: "Formatted",
      description: `Cleaned formatting for ${activeFile}.`,
    });
  }, [activeFile, pushToast]);

  // Global keyboard shortcuts
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        e.preventDefault();
        void handleRun();
      } else if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === "f") {
        e.preventDefault();
        void handleFormat();
      } else if (e.key === "Escape" && isFullscreen) {
        setIsFullscreen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleRun, handleFormat, isFullscreen]);

  function handleCodeChange(value: string | undefined) {
    const nextContent = value ?? "";
    setSavedNotice("saving");
    setFiles((prev) =>
      prev.map((f) => (f.name === activeFile ? { ...f, content: nextContent } : f)),
    );
  }

  function handleReset() {
    setRestoreSnapshot({ files, entryFile, stdin });
    const def = createDefaultWorkspace(language);
    setFiles(def.files);
    setEntryFile(def.entryFile);
    setActiveFile(def.entryFile);
    setStdin(def.stdin);
    setJobState(null);
    pushToast({
      variant: "info",
      title: "Workspace reset",
      description: "Restored starter template. Click Restore to undo.",
    });
  }

  function handleRestore() {
    if (!restoreSnapshot) return;
    setFiles(restoreSnapshot.files);
    setEntryFile(restoreSnapshot.entryFile);
    setActiveFile(restoreSnapshot.entryFile);
    setStdin(restoreSnapshot.stdin);
    setRestoreSnapshot(null);
    pushToast({
      variant: "success",
      title: "Previous code restored",
    });
  }

  function handleDownload() {
    if (!currentFile) return;
    const blob = new Blob([currentFile.content], {
      type: "text/plain;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = currentFile.name;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleAddFile() {
    const trimmed = newFileName.trim();
    if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(trimmed) || trimmed.includes("..")) {
      pushToast({
        variant: "error",
        title: "Invalid filename",
        description: "Use letters, numbers, dots, underscores, or hyphens.",
      });
      return;
    }
    if (files.some((f) => f.name === trimmed)) {
      pushToast({
        variant: "error",
        title: "Duplicate filename",
        description: `${trimmed} already exists.`,
      });
      return;
    }
    if (files.length >= 10) {
      pushToast({
        variant: "error",
        title: "File limit reached",
        description: "Maximum 10 files per workspace.",
      });
      return;
    }
    setFiles((prev) => [...prev, { name: trimmed, content: "" }]);
    setActiveFile(trimmed);
    setNewFileName("");
    setAddingFile(false);
  }

  function handleRemoveFile(name: string) {
    if (files.length <= 1 || name === entryFile) return;
    const remaining = files.filter((f) => f.name !== name);
    setFiles(remaining);
    if (activeFile === name) {
      setActiveFile(remaining[0].name);
    }
  }

  function jumpToLine(line: number, column = 1) {
    const ed = editorRef.current;
    if (!ed) return;
    ed.revealLineInCenter(line);
    ed.setPosition({ lineNumber: line, column });
    ed.focus();
  }

  return (
    <div
      className={cn(
        "mx-auto flex w-full flex-col gap-4 px-4 py-6 sm:px-6 lg:px-8",
        isFullscreen
          ? "fixed inset-0 z-50 max-w-none bg-canvas overflow-y-auto"
          : "max-w-7xl",
      )}
    >
      {/* Top Toolbar */}
      <div className="flex flex-col justify-between gap-3 rounded-lg border border-line bg-surface p-3.5 lg:flex-row lg:items-center">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <FileCode2 className="h-4 w-4 text-crimson" aria-hidden="true" />
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-ink">
              Sandbox IDE
            </span>
          </div>

          <div className="w-48">
            <Select
              aria-label="Programming Language"
              value={language}
              onChange={(e) =>
                handleLanguageChange(e.target.value as ProgrammingLanguage)
              }
              className="h-9 text-xs"
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang.id} value={lang.id}>
                  {lang.label}
                </option>
              ))}
            </Select>
          </div>

          <div className="w-24">
            <Select
              aria-label="Editor Font Size"
              value={String(fontSize)}
              onChange={(e) => setFontSize(Number(e.target.value))}
              className="h-9 text-xs"
            >
              {[12, 13, 14, 15, 16, 18, 20, 22].map((sz) => (
                <option key={sz} value={sz}>
                  {sz}px
                </option>
              ))}
            </Select>
          </div>

          <div className="w-36">
            <Select
              aria-label="Editor Theme"
              value={editorThemeOverride}
              onChange={(e) =>
                setEditorThemeOverride(
                  e.target.value as
                    | "auto"
                    | "ctrlhell-obsidian"
                    | "ctrlhell-alabaster",
                )
              }
              className="h-9 text-xs"
            >
              <option value="auto">Theme: Sync</option>
              <option value="ctrlhell-obsidian">Obsidian</option>
              <option value="ctrlhell-alabaster">Alabaster</option>
            </Select>
          </div>

          <Badge variant="outline" className="hidden sm:inline-flex">
            {savedNotice === "saving" ? "Saving..." : "Auto-saved"}
          </Badge>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleFormat}
            title="Format Code (Ctrl/Cmd+Shift+F)"
          >
            <Wand2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Format</span>
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleDownload}
            title="Download Active File"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Download</span>
          </Button>

          {restoreSnapshot ? (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleRestore}
            >
              <Undo2 className="h-3.5 w-3.5" />
              Restore
            </Button>
          ) : (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleReset}
              title="Reset to Starter Code"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Reset</span>
            </Button>
          )}

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setIsFullscreen((prev) => !prev)}
            aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
          >
            {isFullscreen ? (
              <Minimize2 className="h-3.5 w-3.5" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" />
            )}
          </Button>

          <Button
            type="button"
            variant="primary"
            size="sm"
            loading={isRunning}
            onClick={handleRun}
            className="font-mono text-xs uppercase tracking-wider"
          >
            <Play className="h-3.5 w-3.5" />
            <span>{isRunning ? "Running..." : "Run Code"}</span>
          </Button>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left: Multi-file Tabs + Monaco Editor */}
        <div className="flex flex-col overflow-hidden rounded-lg border border-line bg-surface lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-elevated/50 px-3 py-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {files.map((file) => {
                const isActive = file.name === activeFile;
                const isEntry = file.name === entryFile;
                return (
                  <div
                    key={file.name}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded border px-2.5 py-1 font-mono text-xs transition-colors",
                      isActive
                        ? "border-crimson/60 bg-code text-ink"
                        : "border-transparent text-ink-secondary hover:bg-code/60 hover:text-ink",
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => setActiveFile(file.name)}
                      className="cursor-pointer"
                    >
                      {file.name}
                    </button>
                    {isEntry && (
                      <span className="text-[10px] text-orange" title="Entry file">
                        *
                      </span>
                    )}
                    {!isEntry && files.length > 1 && (
                      <button
                        type="button"
                        aria-label={`Remove ${file.name}`}
                        onClick={() => handleRemoveFile(file.name)}
                        className="text-ink-muted hover:text-crimson cursor-pointer"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                );
              })}

              {addingFile ? (
                <div className="inline-flex items-center gap-1">
                  <input
                    type="text"
                    aria-label="New filename"
                    placeholder={`helper.${langConfig.extension}`}
                    value={newFileName}
                    onChange={(e) => setNewFileName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleAddFile();
                      if (e.key === "Escape") setAddingFile(false);
                    }}
                    className="h-7 w-36 rounded border border-line-strong bg-code px-2 font-mono text-xs text-ink focus:border-crimson focus:outline-none"
                    autoFocus
                  />
                  <Button size="sm" variant="secondary" onClick={handleAddFile} className="h-7 px-2">
                    Add
                  </Button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setAddingFile(true)}
                  className="inline-flex items-center gap-1 rounded border border-dashed border-line-strong px-2 py-1 font-mono text-[11px] text-ink-muted hover:border-ink-secondary hover:text-ink cursor-pointer"
                >
                  <Plus className="h-3 w-3" />
                  File
                </button>
              )}
            </div>

            <div className="hidden items-center gap-2 font-mono text-[11px] text-ink-muted xl:flex">
              <Keycap>Ctrl</Keycap> + <Keycap accent="crimson">Enter</Keycap>
              <span>Run</span>
            </div>
          </div>

          <div className={isFullscreen ? "h-[60vh]" : "h-[460px]"}>
            <MonacoEditor
              height="100%"
              path={currentFile?.name}
              language={langConfig.monacoLanguage}
              value={currentFile?.content ?? ""}
              theme={activeMonacoTheme}
              beforeMount={defineCtrlHellThemes}
              onMount={(ed, monaco) => {
                editorRef.current = ed;
                monacoRef.current = monaco;
              }}
              onChange={handleCodeChange}
              options={{
                fontSize,
                tabSize: initialTabSize,
                fontFamily: "var(--font-jetbrains-mono), monospace",
                fontLigatures: true,
                minimap: { enabled: false },
                autoIndent: "full",
                matchBrackets: "always",
                autoClosingBrackets: "always",
                quickSuggestions: true,
                suggestOnTriggerCharacters: true,
                scrollBeyondLastLine: false,
                automaticLayout: true,
                padding: { top: 12, bottom: 12 },
              }}
            />
          </div>
        </div>

        {/* Right: Custom Stdin + Execution Telemetry */}
        <div className="flex flex-col gap-4 lg:col-span-4">
          <div className="rounded-lg border border-line bg-surface p-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-ink-secondary">
                Custom Standard Input (stdin)
              </span>
              <Select
                aria-label="Execution Timeout"
                value={String(timeoutMs)}
                onChange={(e) => setTimeoutMs(Number(e.target.value))}
                className="h-7 w-24 text-[11px]"
              >
                <option value="1500">1.5s limit</option>
                <option value="2500">2.5s limit</option>
                <option value="5000">5.0s limit</option>
              </Select>
            </div>
            <Textarea
              aria-label="Standard Input"
              mono
              placeholder="Enter custom stdin..."
              value={stdin}
              onChange={(e) => setStdin(e.target.value)}
              className="min-h-[110px] text-xs"
            />
          </div>

          {/* Execution Result Panel */}
          <div className="flex flex-1 flex-col rounded-lg border border-line bg-surface p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2.5">
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-ink-secondary">
                Sandbox Output
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowHellBot((v) => !v)}
                  className={cn(
                    "inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-[11px] cursor-pointer transition-colors",
                    showHellBot
                      ? "border-crimson bg-crimson/10 text-crimson"
                      : "border-line text-ink-secondary hover:text-ink",
                  )}
                >
                  <Bot className="h-3 w-3" />
                  HellBot AI
                </button>
                {jobState?.verdict ? (
                  <Badge variant={getVerdictBadgeVariant(jobState.verdict)}>
                    {jobState.verdict}
                  </Badge>
                ) : jobState?.status ? (
                  <Badge variant="orange">{jobState.status}</Badge>
                ) : (
                  <Badge variant="outline">IDLE</Badge>
                )}
              </div>
            </div>

            {/* Telemetry Bar */}
            {jobState?.status === "COMPLETED" && (
              <div className="mb-3 grid grid-cols-2 gap-2 font-mono text-xs">
                <div className="flex items-center gap-1.5 rounded border border-line bg-code px-2.5 py-1.5">
                  <Clock className="h-3.5 w-3.5 text-orange" />
                  <span className="text-ink-muted">Time:</span>
                  <span className="text-ink font-semibold">
                    {jobState.executionTimeMs != null
                      ? `${jobState.executionTimeMs} ms`
                      : "—"}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 rounded border border-line bg-code px-2.5 py-1.5">
                  <Cpu className="h-3.5 w-3.5 text-crimson" />
                  <span className="text-ink-muted">Mem:</span>
                  <span className="text-ink font-semibold">
                    {jobState.peakMemoryKb != null
                      ? jobState.peakMemoryKb >= 1024
                        ? `${(jobState.peakMemoryKb / 1024).toFixed(1)} MB`
                        : `${jobState.peakMemoryKb} KB`
                      : "—"}
                  </span>
                </div>
              </div>
            )}

            {/* Compilation Diagnostics */}
            {jobState?.diagnostics && jobState.diagnostics.length > 0 && (
              <div className="mb-3 space-y-1.5 rounded-md border border-crimson/40 bg-[var(--accent-crimson-soft)] p-2.5">
                <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold text-crimson">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  <span>Line Diagnostics (click to jump)</span>
                </div>
                <ul className="space-y-1 font-mono text-[11px]">
                  {jobState.diagnostics.map((d, idx) => (
                    <li key={idx}>
                      <button
                        type="button"
                        onClick={() => jumpToLine(d.line, d.column)}
                        className="text-left text-ink hover:underline cursor-pointer"
                      >
                        <span className="text-crimson font-semibold">
                          {d.file}:{d.line}:{d.column}
                        </span>{" "}
                        — {d.message}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Output Streams */}
            <div className="flex-1 overflow-auto rounded-md border border-line bg-code p-3 font-mono text-xs leading-relaxed">
              {!jobState && (
                <div className="flex h-full min-h-[160px] flex-col items-center justify-center gap-2 text-center text-ink-muted">
                  <Sparkles className="h-4 w-4 text-orange" />
                  <span>
                    Press <strong>Run Code</strong> or{" "}
                    <code className="text-ink-secondary">Ctrl+Enter</code> to
                    execute in an isolated Docker sandbox.
                  </span>
                </div>
              )}

              {jobState && jobState.status !== "COMPLETED" && (
                <div className="flex items-center gap-2 text-orange">
                  <span className="h-2 w-2 rounded-full bg-orange animate-ping" />
                  <span>
                    {jobState.status === "QUEUED"
                      ? "Queued in BullMQ..."
                      : "Executing inside ephemeral container..."}
                  </span>
                </div>
              )}

              {jobState?.status === "COMPLETED" && (
                <div className="space-y-3">
                  {jobState.compileOutput && (
                    <div>
                      <p className="mb-1 text-[11px] font-semibold uppercase text-crimson">
                        Compiler Output
                      </p>
                      <pre className="whitespace-pre-wrap break-words text-crimson">
                        {jobState.compileOutput}
                      </pre>
                    </div>
                  )}

                  {jobState.stdout ? (
                    <div>
                      <p className="mb-1 flex items-center gap-1 text-[11px] font-semibold uppercase text-emerald-500">
                        <CheckCircle2 className="h-3 w-3" /> stdout
                      </p>
                      <pre className="whitespace-pre-wrap break-words text-ink">
                        {jobState.stdout}
                      </pre>
                    </div>
                  ) : !jobState.compileOutput && !jobState.stderr ? (
                    <p className="text-ink-muted">(empty stdout)</p>
                  ) : null}

                  {jobState.stderr && (
                    <div>
                      <p className="mb-1 text-[11px] font-semibold uppercase text-orange">
                        stderr
                      </p>
                      <pre className="whitespace-pre-wrap break-words text-orange">
                        {jobState.stderr}
                      </pre>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {showHellBot && (
            <div className="rounded-lg border border-line bg-surface p-4">
              <HellBotPanel
                programmingLanguage={language}
                code={files.map((f) => `// === ${f.name} ===\n${f.content}`).join("\n\n")}
                isAuthenticated={isAuthenticated}
                defaultLanguage={defaultHellbotLanguage}
                executionContext={
                  jobState
                    ? {
                        verdict: jobState.verdict ?? null,
                        compileOutput: jobState.compileOutput ?? null,
                        stderr: jobState.stderr ?? null,
                      }
                    : null
                }
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
