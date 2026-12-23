"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { NotebookPen, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Skeleton } from "@/components/ui/Skeleton";
import { Textarea } from "@/components/ui/Textarea";
import { useToast } from "@/components/ui/Toast";

interface NoteEntry {
  id: string;
  title: string;
  content: string;
  updatedAt: string;
}

export function ProblemNotesTab({
  slug,
  isAuthenticated,
}: {
  slug: string;
  isAuthenticated: boolean;
}) {
  const { pushToast } = useToast();
  const [notes, setNotes] = useState<NoteEntry[]>([]);
  const [loading, setLoading] = useState(isAuthenticated);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) return;
    let cancelled = false;
    fetch(`/api/problems/${slug}/notes`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data) {
          setNotes(data.notes ?? []);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, slug]);

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/problems/${slug}/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, content }),
      });
      const data = await res.json();
      if (!res.ok) {
        pushToast({
          variant: "error",
          title: "Save failed",
          description: data.error ?? "Unable to save note.",
        });
        return;
      }
      setNotes((prev) => [data.note, ...prev]);
      setTitle("");
      setContent("");
      pushToast({ variant: "success", title: "Personal note saved" });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/notes/${id}`, { method: "DELETE" });
    if (res.ok) {
      setNotes((prev) => prev.filter((n) => n.id !== id));
    }
  }

  if (!isAuthenticated) {
    return (
      <div className="rounded-md border border-line bg-code p-5 text-center text-xs text-ink-secondary">
        <Link href="/login" className="font-mono text-crimson hover:underline">
          Sign in
        </Link>{" "}
        to keep private problem notes and key takeaway snippets.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <form
        onSubmit={handleSave}
        className="space-y-2.5 rounded-md border border-line bg-code p-3.5"
      >
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Note title (e.g. Invariant & edge case reminder)"
          required
        />
        <Textarea
          rows={3}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Write private algorithm notes..."
          required
        />
        <Button type="submit" size="sm" disabled={saving}>
          {saving ? "Saving..." : "Save Note"}
        </Button>
      </form>

      {loading ? (
        <Skeleton className="h-24 w-full" />
      ) : notes.length === 0 ? (
        <div className="py-6 text-center font-mono text-xs text-ink-muted">
          <NotebookPen className="mx-auto mb-2 h-5 w-5" />
          No personal notes saved for this problem yet.
        </div>
      ) : (
        <div className="space-y-2.5">
          {notes.map((n) => (
            <div
              key={n.id}
              className="rounded-md border border-line bg-code p-3.5 space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-ink">{n.title}</h3>
                <button
                  type="button"
                  aria-label="Delete note"
                  onClick={() => void handleDelete(n.id)}
                  className="text-ink-muted hover:text-crimson cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <p className="whitespace-pre-line text-xs text-ink-secondary">
                {n.content}
              </p>
              <p className="font-mono text-[10px] text-ink-muted">
                Updated {new Date(n.updatedAt).toLocaleString()}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
