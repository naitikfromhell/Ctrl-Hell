"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Bot,
  Bug,
  Clock,
  Code2,
  FlaskConical,
  HelpCircle,
  Lightbulb,
  MessageCircle,
  Send,
  Sparkles,
  Zap,
} from "lucide-react";
import type { AssistantLanguage, ProgrammingLanguage } from "@prisma/client";
import type {
  HellBotExecutionContext,
  HellBotMode,
  HellBotStatus,
} from "@/lib/hellbot/types";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import { cn } from "@/lib/utils";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  mode?: HellBotMode;
  providerLabel?: string;
}

export function HellBotPanel({
  programmingLanguage,
  code,
  problemSlug,
  executionContext,
  isAuthenticated,
  defaultLanguage = "ENGLISH",
  disabledReason,
}: {
  programmingLanguage: ProgrammingLanguage;
  code: string;
  problemSlug?: string | null;
  executionContext?: HellBotExecutionContext | null;
  isAuthenticated: boolean;
  defaultLanguage?: AssistantLanguage;
  disabledReason?: string | null;
}) {
  const { pushToast } = useToast();
  const [status, setStatus] = useState<HellBotStatus | null>(null);
  const [assistantLanguage, setAssistantLanguage] =
    useState<AssistantLanguage>(defaultLanguage);
  const [hintLevel, setHintLevel] = useState<number>(1);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [promptInput, setPromptInput] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/hellbot/status", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: HellBotStatus | null) => {
        if (!cancelled && data) setStatus(data);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  async function runAssist(mode: HellBotMode, customPrompt?: string) {
    if (!isAuthenticated) {
      pushToast({
        variant: "info",
        title: "Sign in required",
        description: "Sign in to query HellBot AI mentor.",
      });
      return;
    }
    if (disabledReason || !status?.available || sending) return;

    const actionLabels: Record<HellBotMode, string> = {
      explain_error: "Explain compilation / runtime error",
      detect_bugs: "Detect logical bugs in my code",
      progressive_hint: `Give Hint Level ${hintLevel}/3`,
      explain_line_by_line: "Explain my code line by line",
      optimize: "Suggest an optimized approach",
      complexity: "Analyze time and space complexity",
      generate_tests: "Generate edge test cases",
      explain_failed_test: "Explain why the failed test case differs",
      interview_coach: "Ask interview follow-up questions",
      free_chat: customPrompt?.trim() || "Analyze my code",
    };

    const outgoingUserText = customPrompt?.trim() || actionLabels[mode];
    const nextHistory = [
      ...messages,
      { role: "user" as const, content: outgoingUserText, mode },
    ];
    setMessages(nextHistory);
    setPromptInput("");
    setSending(true);

    try {
      const res = await fetch("/api/hellbot/assist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          assistantLanguage,
          programmingLanguage,
          code: code || "// empty buffer",
          problemSlug: problemSlug ?? null,
          userMessage: customPrompt?.trim() || undefined,
          hintLevel: mode === "progressive_hint" ? hintLevel : undefined,
          executionContext: executionContext ?? undefined,
          history: messages
            .slice(-6)
            .map((m) => ({ role: m.role, content: m.content })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        pushToast({
          variant: "error",
          title: "HellBot unavailable",
          description: data.error ?? "Unable to reach AI provider.",
        });
        setMessages((prev) => prev.slice(0, -1));
        return;
      }

      if (mode === "progressive_hint") {
        setHintLevel((lvl) => Math.min(3, lvl + 1));
      }

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: data.reply,
          mode: data.mode,
          providerLabel: `${data.provider}/${data.model}`,
        },
      ]);
    } catch {
      setMessages((prev) => prev.slice(0, -1));
      pushToast({
        variant: "error",
        title: "Network error",
        description: "Could not contact HellBot API.",
      });
    } finally {
      setSending(false);
    }
  }

  function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    if (!promptInput.trim()) return;
    void runAssist("free_chat", promptInput);
  }

  const actionsDisabled =
    !isAuthenticated || Boolean(disabledReason) || !status?.available || sending;

  const quickActions: Array<{
    mode: HellBotMode;
    label: string;
    icon: typeof Bug;
    show?: boolean;
  }> = [
    { mode: "explain_error", label: "Explain Error", icon: AlertTriangle },
    { mode: "detect_bugs", label: "Detect Bugs", icon: Bug },
    {
      mode: "progressive_hint",
      label: `Hint L${hintLevel}`,
      icon: Lightbulb,
      show: Boolean(problemSlug),
    },
    { mode: "explain_line_by_line", label: "Line-by-Line", icon: Code2 },
    { mode: "optimize", label: "Optimize", icon: Zap },
    { mode: "complexity", label: "Complexity", icon: Clock },
    {
      mode: "generate_tests",
      label: "Edge Cases",
      icon: FlaskConical,
      show: Boolean(problemSlug),
    },
    {
      mode: "explain_failed_test",
      label: "Failed Case",
      icon: HelpCircle,
      show: Boolean(executionContext?.failedCase),
    },
    { mode: "interview_coach", label: "Interview Coach", icon: MessageCircle },
  ];

  return (
    <div className="space-y-4">
      {/* Header + Language Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
        <div className="flex items-center gap-2">
          <Bot className="h-4 w-4 text-crimson" aria-hidden="true" />
          <span className="font-mono text-xs font-semibold uppercase tracking-wider text-ink">
            HellBot Mentor
          </span>
          {status ? (
            status.available ? (
              <Badge variant="success">
                {status.provider?.toUpperCase()} · {status.model}
              </Badge>
            ) : (
              <Badge variant="warning">UNAVAILABLE</Badge>
            )
          ) : (
            <Badge variant="outline">CHECKING</Badge>
          )}
        </div>

        <div
          role="group"
          aria-label="HellBot Teaching Language"
          className="inline-flex rounded-md border border-line bg-code p-0.5 font-mono text-[11px]"
        >
          {(["ENGLISH", "HINGLISH"] as const).map((lang) => (
            <button
              key={lang}
              type="button"
              onClick={() => setAssistantLanguage(lang)}
              className={cn(
                "rounded px-2 py-1 transition-colors cursor-pointer",
                assistantLanguage === lang
                  ? "bg-elevated text-ink font-semibold"
                  : "text-ink-muted hover:text-ink",
              )}
            >
              {lang === "ENGLISH" ? "English" : "Hinglish"}
            </button>
          ))}
        </div>
      </div>

      {/* Explicit Unconfigured Provider Notice — never fabricate AI output */}
      {status && !status.available && (
        <div
          role="status"
          className="rounded-md border border-amber-500/40 bg-amber-500/10 p-3.5 text-xs space-y-1.5"
        >
          <p className="font-mono font-semibold text-amber-400">
            HellBot AI Functionality Unavailable
          </p>
          <p className="text-ink-secondary leading-relaxed">
            {status.reason ??
              "No server-side AI provider API key is configured."}
          </p>
          <p className="font-mono text-[11px] text-ink-muted">
            Configure <code className="text-ink">OPENAI_API_KEY</code>,{" "}
            <code className="text-ink">ANTHROPIC_API_KEY</code>, or{" "}
            <code className="text-ink">GEMINI_API_KEY</code> on the server to
            enable live mentoring. No simulated replies are generated.
          </p>
        </div>
      )}

      {disabledReason && (
        <div className="rounded-md border border-crimson/40 bg-crimson/10 p-3 font-mono text-xs text-crimson">
          {disabledReason}
        </div>
      )}

      {!isAuthenticated && (
        <div className="rounded-md border border-line bg-code p-3.5 text-center text-xs text-ink-secondary">
          <Link href="/login" className="font-mono text-crimson hover:underline">
            Sign in
          </Link>{" "}
          to consult HellBot on errors, hints, complexity, and interview prep.
        </div>
      )}

      {/* Quick Action Bar */}
      <div className="flex flex-wrap gap-1.5">
        {quickActions
          .filter((a) => a.show !== false)
          .map((action) => {
            const Icon = action.icon;
            return (
              <button
                key={action.mode}
                type="button"
                disabled={actionsDisabled}
                onClick={() => void runAssist(action.mode)}
                className="inline-flex items-center gap-1.5 rounded border border-line-strong bg-code px-2.5 py-1.5 font-mono text-[11px] text-ink-secondary transition-colors hover:border-crimson/50 hover:text-ink disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <Icon className="h-3 w-3 text-orange" aria-hidden="true" />
                {action.label}
              </button>
            );
          })}
      </div>

      {/* Conversation Feed */}
      <div className="max-h-72 overflow-y-auto space-y-2.5 rounded-md border border-line bg-code p-3">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center gap-1.5 py-6 text-center font-mono text-xs text-ink-muted">
            <Sparkles className="h-4 w-4 text-crimson" />
            <span>
              Select a diagnostic action above or ask HellBot a question in{" "}
              {assistantLanguage === "HINGLISH" ? "Hinglish" : "English"}.
            </span>
          </div>
        ) : (
          messages.map((m, idx) => (
            <div
              key={idx}
              className={cn(
                "rounded-md p-2.5 text-xs leading-relaxed",
                m.role === "user"
                  ? "border border-line-strong bg-surface text-ink"
                  : "border border-crimson/25 bg-[var(--accent-crimson-soft)] text-ink",
              )}
            >
              <div className="mb-1 flex items-center justify-between font-mono text-[10px] uppercase text-ink-muted">
                <span>{m.role === "user" ? "You" : "HellBot"}</span>
                {m.providerLabel && <span>{m.providerLabel}</span>}
              </div>
              <div className="whitespace-pre-wrap">{m.content}</div>
            </div>
          ))
        )}
      </div>

      {/* Prompt Input */}
      <form onSubmit={handleFormSubmit} className="flex gap-2">
        <Input
          value={promptInput}
          onChange={(e) => setPromptInput(e.target.value)}
          disabled={actionsDisabled}
          placeholder={
            assistantLanguage === "HINGLISH"
              ? "Ask HellBot in English or Hinglish..."
              : "Ask HellBot about your code or approach..."
          }
          className="h-9 text-xs"
        />
        <Button
          type="submit"
          size="sm"
          disabled={actionsDisabled || !promptInput.trim()}
          loading={sending}
        >
          <Send className="h-3.5 w-3.5" />
          Ask
        </Button>
      </form>
    </div>
  );
}
