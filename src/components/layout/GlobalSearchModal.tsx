"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { BookOpen, Code2, ListMusic, Search, Trophy, User, X } from "lucide-react";
import { Badge } from "@/components/ui/Badge";

interface SearchResults {
  problems: Array<{
    slug: string;
    title: string;
    difficulty: string;
    topics: string[];
  }>;
  contests: Array<{ slug: string; title: string }>;
  roadmaps: Array<{ slug: string; title: string; category: string }>;
  users: Array<{ username: string | null; name: string | null; xp: number }>;
  playlists: Array<{ id: string; title: string }>;
}

export function GlobalSearchModal() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResults | null>(null);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  useEffect(() => {
    const trimmed = query.trim();
    if (!open || trimmed.length < 2) {
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(trimmed)}`);
        if (res.ok) {
          setResults(await res.json());
        }
      } finally {
        setLoading(false);
      }
    }, 180);

    return () => clearTimeout(timer);
  }, [query, open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open global search"
        className="inline-flex h-9 items-center gap-2 rounded-md border border-line bg-surface px-2.5 font-mono text-xs text-ink-secondary transition-colors hover:border-line-strong hover:text-ink cursor-pointer"
      >
        <Search className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
        <span className="hidden lg:inline">Search</span>
        <kbd className="hidden xl:inline rounded border border-line px-1 py-0.5 text-[10px] text-ink-muted">
          ⌘K
        </kbd>
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Global platform search"
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 px-4 pt-20 backdrop-blur-xs"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-2xl overflow-hidden rounded-lg border border-line-strong bg-surface shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 border-b border-line px-4 py-3">
              <Search className="h-4 w-4 text-crimson" aria-hidden="true" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => {
                  const next = e.target.value;
                  setQuery(next);
                  if (next.trim().length < 2) {
                    setResults(null);
                  }
                }}
                placeholder="Search problems, topics, contests, roadmaps, @users..."
                className="w-full bg-transparent font-mono text-sm text-ink placeholder:text-ink-muted focus:outline-none"
              />
              <button
                type="button"
                aria-label="Close search"
                onClick={() => setOpen(false)}
                className="rounded p-1 text-ink-muted hover:bg-elevated hover:text-ink cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-96 overflow-y-auto p-3 space-y-4">
              {query.trim().length < 2 ? (
                <p className="py-6 text-center font-mono text-xs text-ink-muted">
                  Type at least 2 characters to search across Ctrl+Hell.
                </p>
              ) : loading && !results ? (
                <p className="py-6 text-center font-mono text-xs text-ink-muted">
                  Searching index...
                </p>
              ) : results ? (
                <>
                  {results.problems.length > 0 && (
                    <div>
                      <p className="px-2 pb-1 font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                        Problems
                      </p>
                      <div className="space-y-1">
                        {results.problems.map((p) => (
                          <Link
                            key={p.slug}
                            href={`/problems/${p.slug}`}
                            onClick={() => setOpen(false)}
                            className="flex items-center justify-between rounded-md px-2.5 py-2 hover:bg-elevated"
                          >
                            <span className="flex items-center gap-2 text-sm text-ink">
                              <Code2 className="h-3.5 w-3.5 text-crimson" />
                              {p.title}
                            </span>
                            <Badge variant="outline">{p.difficulty}</Badge>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}

                  {results.contests.length > 0 && (
                    <div>
                      <p className="px-2 pb-1 font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                        Contests
                      </p>
                      {results.contests.map((c) => (
                        <Link
                          key={c.slug}
                          href={`/contests/${c.slug}`}
                          onClick={() => setOpen(false)}
                          className="flex items-center gap-2 rounded-md px-2.5 py-2 text-sm text-ink hover:bg-elevated"
                        >
                          <Trophy className="h-3.5 w-3.5 text-orange" />
                          {c.title}
                        </Link>
                      ))}
                    </div>
                  )}

                  {results.roadmaps.length > 0 && (
                    <div>
                      <p className="px-2 pb-1 font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                        Roadmaps
                      </p>
                      {results.roadmaps.map((r) => (
                        <Link
                          key={r.slug}
                          href={`/roadmaps/${r.slug}`}
                          onClick={() => setOpen(false)}
                          className="flex items-center justify-between rounded-md px-2.5 py-2 text-sm text-ink hover:bg-elevated"
                        >
                          <span className="flex items-center gap-2">
                            <BookOpen className="h-3.5 w-3.5 text-crimson" />
                            {r.title}
                          </span>
                          <span className="font-mono text-xs text-ink-muted">{r.category}</span>
                        </Link>
                      ))}
                    </div>
                  )}

                  {results.playlists.length > 0 && (
                    <div>
                      <p className="px-2 pb-1 font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                        Public Playlists
                      </p>
                      {results.playlists.map((pl) => (
                        <Link
                          key={pl.id}
                          href={`/playlists/${pl.id}`}
                          onClick={() => setOpen(false)}
                          className="flex items-center gap-2 rounded-md px-2.5 py-2 text-sm text-ink hover:bg-elevated"
                        >
                          <ListMusic className="h-3.5 w-3.5 text-orange" />
                          {pl.title}
                        </Link>
                      ))}
                    </div>
                  )}

                  {results.users.length > 0 && (
                    <div>
                      <p className="px-2 pb-1 font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                        Coders
                      </p>
                      {results.users.map((u) =>
                        u.username ? (
                          <Link
                            key={u.username}
                            href={`/u/${u.username}`}
                            onClick={() => setOpen(false)}
                            className="flex items-center justify-between rounded-md px-2.5 py-2 text-sm text-ink hover:bg-elevated"
                          >
                            <span className="flex items-center gap-2">
                              <User className="h-3.5 w-3.5 text-ink-secondary" />
                              @{u.username}
                            </span>
                            <span className="font-mono text-xs text-orange">{u.xp} XP</span>
                          </Link>
                        ) : null,
                      )}
                    </div>
                  )}

                  {results.problems.length === 0 &&
                    results.contests.length === 0 &&
                    results.roadmaps.length === 0 &&
                    results.playlists.length === 0 &&
                    results.users.length === 0 && (
                      <p className="py-6 text-center font-mono text-xs text-ink-muted">
                        No matches found for &ldquo;{query.trim()}&rdquo;.
                      </p>
                    )}
                </>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
