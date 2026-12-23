"use client";

import { useState } from "react";
import Link from "next/link";
import type { Difficulty } from "@prisma/client";
import { ArrowRight, CheckCircle2, Circle } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { cn } from "@/lib/utils";

export interface RoadmapDetailItem {
  id: string;
  orderIndex: number;
  title: string;
  lessonMarkdown: string;
  solvedViaJudge: boolean;
  manuallyDone: boolean;
  problem: {
    slug: string;
    title: string;
    difficulty: Difficulty;
    xpReward: number;
  } | null;
}

export function RoadmapDetailClient({
  slug,
  initialEnrolled,
  initialItems,
  isAuthenticated,
}: {
  slug: string;
  initialEnrolled: boolean;
  initialItems: RoadmapDetailItem[];
  isAuthenticated: boolean;
}) {
  const { pushToast } = useToast();
  const [enrolled, setEnrolled] = useState(initialEnrolled);
  const [items, setItems] = useState<RoadmapDetailItem[]>(initialItems);
  const [enrolling, setEnrolling] = useState(false);

  const completedCount = items.filter(
    (it) => it.solvedViaJudge || it.manuallyDone,
  ).length;
  const pct = items.length > 0 ? Math.round((completedCount / items.length) * 100) : 0;

  async function handleEnroll() {
    if (!isAuthenticated) {
      pushToast({
        variant: "info",
        title: "Sign in required",
        description: "Sign in to enroll and track roadmap progress.",
      });
      return;
    }
    setEnrolling(true);
    try {
      const res = await fetch(`/api/roadmaps/${slug}/enroll`, {
        method: "POST",
      });
      if (res.ok) {
        setEnrolled(true);
        pushToast({
          variant: "success",
          title: "Enrolled in roadmap",
          description: "Your progress will sync automatically as you solve problems.",
        });
      }
    } finally {
      setEnrolling(false);
    }
  }

  async function handleToggleItem(itemId: string) {
    if (!isAuthenticated) {
      pushToast({
        variant: "info",
        title: "Sign in required",
        description: "Sign in to save roadmap progress.",
      });
      return;
    }
    const res = await fetch(`/api/roadmaps/${slug}/items/${itemId}/toggle`, {
      method: "POST",
    });
    if (!res.ok) return;
    const data = (await res.json()) as { completed: boolean };
    setEnrolled(true);
    setItems((prev) =>
      prev.map((it) =>
        it.id === itemId ? { ...it, manuallyDone: data.completed } : it,
      ),
    );
  }

  return (
    <div className="space-y-6">
      {/* Progress Bar & Enroll Action */}
      <div className="flex flex-col justify-between gap-4 rounded-lg border border-line bg-surface p-5 sm:flex-row sm:items-center">
        <div className="flex-1 space-y-2">
          <div className="flex items-center justify-between font-mono text-xs">
            <span className="text-ink-secondary">
              Progress: {completedCount}/{items.length} lessons
            </span>
            <span className="font-semibold text-crimson">{pct}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-code border border-line">
            <div
              className="h-full bg-crimson transition-all"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        {!enrolled ? (
          <Button onClick={handleEnroll} loading={enrolling} className="shrink-0">
            Enroll in Track
          </Button>
        ) : (
          <Badge variant="success" className="shrink-0">
            ENROLLED
          </Badge>
        )}
      </div>

      {/* Ordered Lessons */}
      <div className="space-y-3">
        {items.map((item) => {
          const isDone = item.solvedViaJudge || item.manuallyDone;
          return (
            <div
              key={item.id}
              className={cn(
                "flex flex-col justify-between gap-4 rounded-lg border bg-surface p-5 sm:flex-row sm:items-center",
                isDone ? "border-emerald-500/40" : "border-line",
              )}
            >
              <div className="flex items-start gap-3.5">
                <button
                  type="button"
                  aria-label={`Toggle completion for ${item.title}`}
                  disabled={item.solvedViaJudge}
                  onClick={() => void handleToggleItem(item.id)}
                  className="mt-0.5 shrink-0 cursor-pointer disabled:cursor-default"
                  title={
                    item.solvedViaJudge
                      ? "Automatically completed via Accepted submission"
                      : "Mark lesson reviewed"
                  }
                >
                  {isDone ? (
                    <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                  ) : (
                    <Circle className="h-5 w-5 text-ink-muted hover:text-ink" />
                  )}
                </button>

                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-semibold text-ink">
                      {item.title}
                    </h2>
                    {item.solvedViaJudge && (
                      <Badge variant="success">SOLVED</Badge>
                    )}
                  </div>
                  <p className="text-sm text-ink-secondary">
                    {item.lessonMarkdown}
                  </p>
                </div>
              </div>

              {item.problem && (
                <Link
                  href={`/problems/${item.problem.slug}`}
                  className="inline-flex h-9 shrink-0 items-center gap-2 rounded-md border border-line-strong bg-code px-3.5 font-mono text-xs font-medium text-ink transition-colors hover:border-crimson hover:text-crimson"
                >
                  <span>{item.problem.title}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
