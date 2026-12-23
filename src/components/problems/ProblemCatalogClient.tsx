"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Difficulty, ProblemProgressStatus } from "@prisma/client";
import {
  Bookmark,
  CheckCircle2,
  Circle,
  Clock,
  Search,
  Shuffle,
  Sparkles,
} from "lucide-react";
import { DSA_TOPICS } from "../../../prisma/problems/types";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { useToast } from "@/components/ui/Toast";
import { cn } from "@/lib/utils";

export interface CatalogItem {
  id: string;
  slug: string;
  title: string;
  difficulty: Difficulty;
  topics: string[];
  xpReward: number;
  timeLimitMs: number;
  memoryLimitMb: number;
  status: ProblemProgressStatus;
  isBookmarked: boolean;
}

export interface RecommendedProblem {
  slug: string;
  title: string;
  difficulty: Difficulty;
  topics: string[];
  xpReward: number;
}

function getDifficultyBadgeVariant(d: Difficulty) {
  if (d === "EASY") return "success";
  if (d === "MEDIUM") return "orange";
  return "crimson";
}

export function ProblemCatalogClient({
  initialItems,
  initialTotal,
  initialTotalPages,
  initialRecommendations,
  isAuthenticated,
}: {
  initialItems: CatalogItem[];
  initialTotal: number;
  initialTotalPages: number;
  initialRecommendations: RecommendedProblem[];
  isAuthenticated: boolean;
}) {
  const router = useRouter();
  const { pushToast } = useToast();

  const [items, setItems] = useState<CatalogItem[]>(initialItems);
  const [total, setTotal] = useState(initialTotal);
  const [totalPages, setTotalPages] = useState(initialTotalPages);
  const [recommendations, setRecommendations] = useState<RecommendedProblem[]>(
    initialRecommendations,
  );
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);

  const [q, setQ] = useState("");
  const [topic, setTopic] = useState("");
  const [difficulty, setDifficulty] = useState<"" | Difficulty>("");
  const [status, setStatus] = useState<"" | ProblemProgressStatus>("");
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);

  const fetchCatalog = useCallback(
    async (targetPage: number) => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (q.trim()) params.set("q", q.trim());
        if (topic) params.set("topic", topic);
        if (difficulty) params.set("difficulty", difficulty);
        if (status) params.set("status", status);
        if (bookmarkedOnly) params.set("bookmarked", "true");
        params.set("page", String(targetPage));
        params.set("pageSize", "20");

        const res = await fetch(`/api/problems?${params.toString()}`);
        if (!res.ok) return;
        const data = await res.json();
        setItems(data.items);
        setTotal(data.total);
        setTotalPages(data.totalPages);
        setPage(data.page);
        if (Array.isArray(data.recommendations)) {
          setRecommendations(data.recommendations);
        }
      } finally {
        setLoading(false);
      }
    },
    [q, topic, difficulty, status, bookmarkedOnly],
  );

  // Debounced refetch on filter change
  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchCatalog(1);
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchCatalog]);

  async function toggleBookmark(slug: string) {
    if (!isAuthenticated) {
      pushToast({
        variant: "info",
        title: "Sign in required",
        description: "Sign in to bookmark problems across sessions.",
      });
      return;
    }

    const res = await fetch(`/api/problems/${slug}/bookmark`, {
      method: "POST",
    });
    if (!res.ok) return;
    const data = (await res.json()) as { isBookmarked: boolean };
    setItems((prev) =>
      prev.map((item) =>
        item.slug === slug ? { ...item, isBookmarked: data.isBookmarked } : item,
      ),
    );
  }

  function handleRandomProblem() {
    if (items.length === 0) return;
    const pick = items[Math.floor(Math.random() * items.length)];
    router.push(`/problems/${pick.slug}`);
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-line pb-6 md:flex-row md:items-end">
        <div>
          <div className="mb-2 flex items-center gap-2">
            <Badge variant="crimson">PROBLEM ARCHIVE</Badge>
            <Badge variant="outline">{total} MATCHING PROBLEMS</Badge>
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-ink">
            Algorithmic Arena
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Original, sandbox-verified challenges across 21 data structure and
            algorithm domains.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/playlists"
            className="inline-flex h-9 items-center rounded-md border border-line-strong bg-surface px-3 font-mono text-xs text-ink hover:bg-elevated"
          >
            Playlists
          </Link>
          <Link
            href="/problems/custom"
            className="inline-flex h-9 items-center rounded-md border border-line-strong bg-surface px-3 font-mono text-xs text-ink hover:bg-elevated"
          >
            Custom Problem
          </Link>
          <Button
            variant="secondary"
            size="sm"
            onClick={handleRandomProblem}
            disabled={items.length === 0}
            className="font-mono text-xs"
          >
            <Shuffle className="h-3.5 w-3.5" />
            Random Challenge
          </Button>
        </div>
      </div>

      {/* Recommendations Strip */}
      {recommendations.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-orange">
            <Sparkles className="h-3.5 w-3.5" />
            <span>
              {isAuthenticated
                ? "Recommended Next For Your Weakest Topics"
                : "Starter Recommendations"}
            </span>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {recommendations.map((rec) => (
              <Link
                key={rec.slug}
                href={`/problems/${rec.slug}`}
                className="group rounded-lg border border-line bg-surface p-4 transition-colors hover:border-crimson/60"
              >
                <div className="flex items-center justify-between gap-2">
                  <Badge variant={getDifficultyBadgeVariant(rec.difficulty)}>
                    {rec.difficulty}
                  </Badge>
                  <span className="font-mono text-[11px] text-orange">
                    +{rec.xpReward} XP
                  </span>
                </div>
                <p className="mt-2 font-semibold text-ink group-hover:text-crimson transition-colors">
                  {rec.title}
                </p>
                <p className="mt-1 font-mono text-[11px] text-ink-muted">
                  {rec.topics.join(" · ")}
                </p>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Search & Filter Bar */}
      <Card>
        <CardContent className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative lg:col-span-2">
            <Search
              className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-ink-muted"
              aria-hidden="true"
            />
            <Input
              aria-label="Search problems"
              placeholder="Search title, slug, or topic..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="pl-9"
            />
          </div>

          <Select
            aria-label="Filter by topic"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
          >
            <option value="">All 21 Topics</option>
            {DSA_TOPICS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </Select>

          <Select
            aria-label="Filter by difficulty"
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value as "" | Difficulty)}
          >
            <option value="">All Difficulties</option>
            <option value="EASY">Easy</option>
            <option value="MEDIUM">Medium</option>
            <option value="HARD">Hard</option>
          </Select>

          <div className="flex items-center gap-2">
            <Select
              aria-label="Filter by status"
              value={status}
              onChange={(e) =>
                setStatus(e.target.value as "" | ProblemProgressStatus)
              }
              disabled={!isAuthenticated}
            >
              <option value="">
                {isAuthenticated ? "All Statuses" : "Sign in for Status"}
              </option>
              <option value="UNATTEMPTED">Unsolved</option>
              <option value="ATTEMPTED">Attempted</option>
              <option value="SOLVED">Solved</option>
            </Select>

            {isAuthenticated && (
              <button
                type="button"
                aria-label="Filter bookmarked"
                aria-pressed={bookmarkedOnly}
                onClick={() => setBookmarkedOnly((prev) => !prev)}
                className={cn(
                  "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md border transition-colors cursor-pointer",
                  bookmarkedOnly
                    ? "border-orange bg-[var(--accent-orange-soft)] text-orange"
                    : "border-line-strong bg-code text-ink-muted hover:text-ink",
                )}
                title="Bookmarked only"
              >
                <Bookmark className="h-4 w-4" />
              </button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Problem Table */}
      <div className="overflow-hidden rounded-lg border border-line bg-surface">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line bg-elevated/60 font-mono text-[11px] uppercase tracking-wider text-ink-muted">
              <tr>
                <th className="w-12 px-4 py-3 text-center">State</th>
                <th className="px-4 py-3">Challenge</th>
                <th className="hidden px-4 py-3 md:table-cell">Topics</th>
                <th className="px-4 py-3">Difficulty</th>
                <th className="hidden px-4 py-3 sm:table-cell">XP</th>
                <th className="w-14 px-4 py-3 text-center">Save</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {loading && items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center font-mono text-xs text-ink-muted">
                    Loading problems...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center font-mono text-xs text-ink-muted">
                    No matching challenges found. Adjust your search or filters.
                  </td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr
                    key={item.id}
                    className="transition-colors hover:bg-elevated/40"
                  >
                    <td className="px-4 py-3 text-center">
                      {item.status === "SOLVED" ? (
                        <CheckCircle2
                          className="mx-auto h-4 w-4 text-emerald-500"
                          aria-label="Solved"
                        />
                      ) : item.status === "ATTEMPTED" ? (
                        <Clock
                          className="mx-auto h-4 w-4 text-orange"
                          aria-label="Attempted"
                        />
                      ) : (
                        <Circle
                          className="mx-auto h-4 w-4 text-ink-muted/40"
                          aria-label="Unattempted"
                        />
                      )}
                    </td>

                    <td className="px-4 py-3">
                      <Link
                        href={`/problems/${item.slug}`}
                        className="font-medium text-ink hover:text-crimson transition-colors"
                      >
                        {item.title}
                      </Link>
                      <div className="mt-1 flex flex-wrap gap-1 md:hidden">
                        {item.topics.map((t) => (
                          <span
                            key={t}
                            className="font-mono text-[10px] text-ink-muted"
                          >
                            #{t}
                          </span>
                        ))}
                      </div>
                    </td>

                    <td className="hidden px-4 py-3 md:table-cell">
                      <div className="flex flex-wrap gap-1.5">
                        {item.topics.map((t) => (
                          <Badge key={t} variant="default">
                            {t}
                          </Badge>
                        ))}
                      </div>
                    </td>

                    <td className="px-4 py-3">
                      <Badge variant={getDifficultyBadgeVariant(item.difficulty)}>
                        {item.difficulty}
                      </Badge>
                    </td>

                    <td className="hidden px-4 py-3 font-mono text-xs text-ink-secondary sm:table-cell">
                      +{item.xpReward}
                    </td>

                    <td className="px-4 py-3 text-center">
                      <button
                        type="button"
                        aria-label={`Bookmark ${item.title}`}
                        onClick={() => void toggleBookmark(item.slug)}
                        className={cn(
                          "inline-flex h-8 w-8 items-center justify-center rounded transition-colors cursor-pointer",
                          item.isBookmarked
                            ? "text-orange"
                            : "text-ink-muted hover:text-ink",
                        )}
                      >
                        <Bookmark
                          className="h-4 w-4"
                          fill={item.isBookmarked ? "currentColor" : "none"}
                        />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between border-t border-line bg-elevated/30 px-4 py-3 font-mono text-xs text-ink-secondary">
          <span>
            Page {page} of {totalPages} ({total} total)
          </span>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={page <= 1 || loading}
              onClick={() => void fetchCatalog(page - 1)}
            >
              Prev
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={page >= totalPages || loading}
              onClick={() => void fetchCatalog(page + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
