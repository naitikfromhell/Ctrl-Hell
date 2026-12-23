"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { Code2, MessageSquare, ThumbsUp, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { CodeBlock } from "@/components/ui/CodeBlock";
import { Input } from "@/components/ui/Input";
import { Skeleton } from "@/components/ui/Skeleton";
import { Switch } from "@/components/ui/Switch";
import { Textarea } from "@/components/ui/Textarea";
import { useToast } from "@/components/ui/Toast";

interface DiscussionReply {
  id: string;
  body: string;
  codeSnippet: string | null;
  language: string | null;
  upvotes: number;
  hasVoted: boolean;
  createdAt: string;
  author: {
    id: string;
    username: string;
    name: string | null;
    hellRankLevel: number;
  };
}

interface DiscussionThread extends DiscussionReply {
  title: string | null;
  isSolutionPost: boolean;
  replies: DiscussionReply[];
}

export function ProblemDiscussionsTab({
  slug,
  isAuthenticated,
  currentUserId,
}: {
  slug: string;
  isAuthenticated: boolean;
  currentUserId?: string;
}) {
  const { pushToast } = useToast();
  const [threads, setThreads] = useState<DiscussionThread[]>([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [isSolutionPost, setIsSolutionPost] = useState(false);
  const [codeSnippet, setCodeSnippet] = useState("");
  const [language, setLanguage] = useState("CPP20");
  const [posting, setPosting] = useState(false);
  const [replyTargetId, setReplyTargetId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");

  const loadThreads = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/problems/${slug}/discussions`, {
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json();
        setThreads(data.discussions ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/problems/${slug}/discussions`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data) {
          setThreads(data.discussions ?? []);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  async function handlePost(e: FormEvent) {
    e.preventDefault();
    if (!body.trim()) return;
    setPosting(true);
    try {
      const res = await fetch(`/api/problems/${slug}/discussions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim() || null,
          body,
          isSolutionPost,
          codeSnippet: isSolutionPost ? codeSnippet : null,
          language: isSolutionPost ? language : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        pushToast({
          variant: "error",
          title: "Post failed",
          description: data.error ?? "Unable to publish post.",
        });
        return;
      }
      setThreads((prev) => [data.discussion, ...prev]);
      setTitle("");
      setBody("");
      setCodeSnippet("");
      setIsSolutionPost(false);
      pushToast({ variant: "success", title: "Discussion published" });
    } finally {
      setPosting(false);
    }
  }

  async function handleReply(parentId: string) {
    if (!replyText.trim()) return;
    const res = await fetch(`/api/problems/${slug}/discussions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ parentId, body: replyText }),
    });
    if (res.ok) {
      setReplyTargetId(null);
      setReplyText("");
      await loadThreads();
    }
  }

  async function toggleVote(id: string) {
    if (!isAuthenticated) {
      pushToast({ variant: "error", title: "Sign in to upvote posts" });
      return;
    }
    const res = await fetch(`/api/discussions/${id}/vote`, { method: "POST" });
    if (res.ok) {
      await loadThreads();
    }
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/discussions/${id}`, { method: "DELETE" });
    if (res.ok) {
      await loadThreads();
      pushToast({ variant: "success", title: "Post deleted" });
    }
  }

  return (
    <div className="space-y-5">
      {isAuthenticated ? (
        <form
          onSubmit={handlePost}
          className="space-y-3 rounded-md border border-line bg-code p-3.5"
        >
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Thread title (optional)"
          />
          <Textarea
            rows={3}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Share complexity insights, edge cases, or ask a question..."
            required
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="flex items-center gap-2 font-mono text-xs text-ink-secondary">
              <Switch
                checked={isSolutionPost}
                onCheckedChange={setIsSolutionPost}
                aria-label="Share Solution Code"
              />
              <Code2 className="h-3.5 w-3.5 text-orange" />
              Attach Solution Code
            </label>
            <Button type="submit" size="sm" disabled={posting}>
              {posting ? "Posting..." : "Publish"}
            </Button>
          </div>
          {isSolutionPost && (
            <div className="space-y-2 border-t border-line pt-2">
              <Input
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                placeholder="Language (e.g. CPP20, PYTHON)"
                className="font-mono text-xs"
              />
              <Textarea
                rows={4}
                value={codeSnippet}
                onChange={(e) => setCodeSnippet(e.target.value)}
                placeholder="Paste your clean reference implementation..."
                className="font-mono text-xs"
              />
            </div>
          )}
        </form>
      ) : (
        <div className="rounded-md border border-line bg-code p-4 text-center text-xs text-ink-secondary">
          <Link href="/login" className="font-mono text-crimson hover:underline">
            Sign in
          </Link>{" "}
          to start discussions, reply, or share solutions.
        </div>
      )}

      {loading ? (
        <Skeleton className="h-32 w-full" />
      ) : threads.length === 0 ? (
        <div className="py-8 text-center font-mono text-xs text-ink-muted">
          <MessageSquare className="mx-auto mb-2 h-5 w-5" />
          No community posts for this problem yet.
        </div>
      ) : (
        <div className="space-y-3">
          {threads.map((t) => (
            <div
              key={t.id}
              className="space-y-2.5 rounded-md border border-line bg-code p-3.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-ink">
                      @{t.author.username}
                    </span>
                    {t.isSolutionPost && (
                      <Badge variant="orange">SOLUTION</Badge>
                    )}
                    <span className="font-mono text-[10px] text-ink-muted">
                      {new Date(t.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  {t.title && (
                    <h3 className="mt-1 text-sm font-semibold text-ink">
                      {t.title}
                    </h3>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void toggleVote(t.id)}
                    className={`inline-flex items-center gap-1 rounded border px-2 py-1 font-mono text-[11px] cursor-pointer ${
                      t.hasVoted
                        ? "border-crimson text-crimson bg-crimson/10"
                        : "border-line text-ink-secondary hover:text-ink"
                    }`}
                  >
                    <ThumbsUp className="h-3 w-3" />
                    {t.upvotes}
                  </button>
                  {currentUserId === t.author.id && (
                    <button
                      type="button"
                      aria-label="Delete discussion"
                      onClick={() => void handleDelete(t.id)}
                      className="text-ink-muted hover:text-crimson cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <p className="whitespace-pre-line text-xs text-ink-secondary leading-relaxed">
                {t.body}
              </p>

              {t.codeSnippet && (
                <CodeBlock
                  code={t.codeSnippet}
                  filename={`solution.${(t.language || "txt").toLowerCase()}`}
                />
              )}

              {isAuthenticated && (
                <button
                  type="button"
                  onClick={() =>
                    setReplyTargetId((prev) => (prev === t.id ? null : t.id))
                  }
                  className="font-mono text-[11px] text-orange hover:underline cursor-pointer"
                >
                  Reply ({t.replies.length})
                </button>
              )}

              {replyTargetId === t.id && (
                <div className="flex gap-2 pt-1">
                  <Input
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Write a reply..."
                    className="h-8 text-xs"
                  />
                  <Button size="sm" onClick={() => void handleReply(t.id)}>
                    Send
                  </Button>
                </div>
              )}

              {t.replies.length > 0 && (
                <div className="mt-2 space-y-2 border-l-2 border-line-strong pl-3">
                  {t.replies.map((r) => (
                    <div key={r.id} className="text-xs">
                      <span className="font-mono font-semibold text-ink">
                        @{r.author.username}
                      </span>{" "}
                      <span className="text-ink-secondary">{r.body}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
