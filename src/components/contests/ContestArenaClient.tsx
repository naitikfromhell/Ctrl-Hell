"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Lock,
  RefreshCw,
  ShieldCheck,
  Trophy,
  Users,
} from "lucide-react";
import type { Difficulty, SubmissionVerdict } from "@prisma/client";
import type { ContestPhase } from "@/lib/contests";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { useToast } from "@/components/ui/Toast";

export interface ContestArenaDetail {
  id: string;
  slug: string;
  title: string;
  description: string;
  rules: string;
  startsAt: string;
  endsAt: string;
  isRated: boolean;
  penaltyMinutes: number;
  ratingProcessedAt: string | null;
  phase: ContestPhase;
  revealProblems: boolean;
  participantCount: number;
  lockedProblemCount: number;
  myParticipation: {
    score: number;
    penalty: number;
    rank: number | null;
    ratingBefore: number | null;
    ratingAfter: number | null;
    registeredAt: string;
  } | null;
  problems: Array<{
    orderLabel: string;
    points: number;
    slug: string;
    title: string;
    difficulty: Difficulty;
    topics: string[];
    solvedInContest: boolean;
  }>;
  standings: Array<{
    rank: number;
    username: string | null;
    name: string | null;
    contestRating: number;
    score: number;
    penalty: number;
    ratingBefore: number | null;
    ratingAfter: number | null;
  }>;
  mySubmissions: Array<{
    id: string;
    problemSlug: string;
    problemTitle: string;
    language: string;
    verdict: SubmissionVerdict;
    passedCount: number;
    totalCount: number;
    executionTimeMs: number | null;
    isFlagged: boolean;
    createdAt: string;
  }>;
}

function formatRemaining(targetMs: number, nowMs: number) {
  const diff = Math.max(0, Math.floor((targetMs - nowMs) / 1000));
  const d = Math.floor(diff / 86400);
  const h = Math.floor((diff % 86400) / 3600);
  const m = Math.floor((diff % 3600) / 60);
  const s = diff % 60;
  if (d > 0) return `${d}d ${h}h ${m}m`;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function ContestArenaClient({
  initialContest,
  isAuthenticated,
}: {
  initialContest: ContestArenaDetail;
  isAuthenticated: boolean;
}) {
  const router = useRouter();
  const { pushToast } = useToast();
  const [contest, setContest] = useState(initialContest);
  const [tab, setTab] = useState<"problems" | "standings" | "submissions">(
    "problems",
  );
  const [registering, setRegistering] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  async function refreshContest() {
    setRefreshing(true);
    try {
      const res = await fetch(`/api/contests/${contest.slug}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const payload = await res.json();
        setContest(payload.contest);
      }
    } finally {
      setRefreshing(false);
    }
  }

  async function handleRegister() {
    if (!isAuthenticated) {
      router.push(`/login?callbackUrl=${encodeURIComponent(`/contests/${contest.slug}`)}`);
      return;
    }
    setRegistering(true);
    try {
      const res = await fetch(`/api/contests/${contest.slug}/register`, {
        method: "POST",
      });
      const payload = await res.json();
      if (!res.ok) {
        pushToast({
          variant: "error",
          title: "Registration unavailable",
          description: payload.error ?? "Unable to register.",
        });
        return;
      }
      pushToast({
        variant: "success",
        title: "Registered for contest",
        description: `Entered ${contest.title}.`,
      });
      await refreshContest();
      router.refresh();
    } finally {
      setRegistering(false);
    }
  }

  const startMs = new Date(contest.startsAt).getTime();
  const endMs = new Date(contest.endsAt).getTime();
  const countdownText =
    contest.phase === "UPCOMING"
      ? `Starts in ${formatRemaining(startMs, nowMs)}`
      : contest.phase === "LIVE"
        ? `Ends in ${formatRemaining(endMs, nowMs)}`
        : "Contest Ended — Post-Contest Upsolving Open";

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="rounded-lg border border-line bg-surface p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                variant={
                  contest.phase === "LIVE"
                    ? "crimson"
                    : contest.phase === "UPCOMING"
                      ? "orange"
                      : "outline"
                }
              >
                {contest.phase}
              </Badge>
              {contest.isRated && <Badge variant="outline">RATED ELO</Badge>}
              <span className="inline-flex items-center gap-1.5 font-mono text-xs text-orange">
                <Clock className="h-3.5 w-3.5" />
                {countdownText}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink">
              {contest.title}
            </h1>
            <p className="text-sm text-ink-secondary">{contest.description}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {contest.myParticipation ? (
              <div className="rounded-md border border-emerald-500/40 bg-emerald-500/10 px-4 py-2 font-mono text-xs text-emerald-400">
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Registered · Score {contest.myParticipation.score} · Rank #
                  {contest.myParticipation.rank ?? "-"}
                </span>
              </div>
            ) : contest.phase !== "ENDED" ? (
              <Button
                onClick={handleRegister}
                disabled={registering}
                variant="primary"
              >
                {registering ? "Registering..." : "Register for Contest"}
              </Button>
            ) : null}

            <Button
              variant="outline"
              size="sm"
              onClick={refreshContest}
              disabled={refreshing}
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
              />
              Refresh
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4 font-mono text-xs text-ink-muted">
          <span>
            <ShieldCheck className="mr-1.5 inline h-3.5 w-3.5 text-crimson" />
            {contest.rules}
          </span>
          <span className="inline-flex items-center gap-1 shrink-0">
            <Users className="h-3.5 w-3.5" />
            {contest.participantCount} participants
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-b border-line pb-3">
        {(
          [
            { id: "problems" as const, label: "Contest Problems" },
            { id: "standings" as const, label: `Live Leaderboard (${contest.standings.length})` },
            ...(isAuthenticated
              ? [{ id: "submissions" as const, label: `My Submissions (${contest.mySubmissions.length})` }]
              : []),
          ]
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`rounded-md px-3.5 py-1.5 font-mono text-xs font-medium cursor-pointer transition-colors ${
              tab === item.id
                ? "bg-elevated border border-line-strong text-ink"
                : "text-ink-secondary hover:text-ink"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === "problems" && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {contest.revealProblems
                ? contest.phase === "ENDED"
                  ? "Problems (Upsolving Practice Mode)"
                  : "Official Problem Set"
                : "Problems Locked Until Start"}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {!contest.revealProblems ? (
              <div className="flex flex-col items-center gap-2 p-10 text-center">
                <Lock className="h-8 w-8 text-orange" />
                <p className="font-mono text-sm text-ink">
                  {contest.lockedProblemCount} problems are sealed until{" "}
                  {new Date(contest.startsAt).toUTCString()}.
                </p>
                <p className="text-xs text-ink-muted">
                  Register now to lock in your starting rating and compete live when the countdown ends.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-line">
                {contest.problems.map((p) => {
                  const href =
                    contest.phase === "LIVE"
                      ? `/problems/${p.slug}?contest=${contest.slug}`
                      : `/problems/${p.slug}`;
                  return (
                    <div
                      key={p.slug}
                      className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 hover:bg-elevated/40 transition-colors"
                    >
                      <div className="flex items-center gap-4">
                        <span className="flex h-8 w-8 items-center justify-center rounded border border-line-strong bg-code font-mono text-sm font-bold text-crimson">
                          {p.orderLabel}
                        </span>
                        <div>
                          <Link
                            href={href}
                            className="font-semibold text-ink hover:text-crimson transition-colors"
                          >
                            {p.title}
                          </Link>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5">
                            <Badge variant="outline">{p.difficulty}</Badge>
                            {p.topics.slice(0, 3).map((t) => (
                              <span
                                key={t}
                                className="font-mono text-[10px] text-ink-muted"
                              >
                                #{t}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="font-mono text-xs text-orange">
                          {p.points} pts
                        </span>
                        {p.solvedInContest && (
                          <Badge variant="success">SOLVED</Badge>
                        )}
                        <Link
                          href={href}
                          className="inline-flex h-8 items-center rounded-md border border-line-strong bg-surface px-3 font-mono text-xs text-ink hover:bg-elevated"
                        >
                          {contest.phase === "LIVE" ? "Solve in Contest" : "Upsolve"}
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {tab === "standings" && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-base">
              <Trophy className="h-4 w-4 text-orange" />
              Contest Standings
            </CardTitle>
            {contest.ratingProcessedAt && (
              <Badge variant="success">Ratings Finalized</Badge>
            )}
          </CardHeader>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-left font-mono text-xs">
              <thead className="border-y border-line bg-elevated/60 text-ink-muted">
                <tr>
                  <th className="px-4 py-3">Rank</th>
                  <th className="px-4 py-3">Coder</th>
                  <th className="px-4 py-3 text-right">Score</th>
                  <th className="px-4 py-3 text-right">Penalty</th>
                  <th className="px-4 py-3 text-right">Rating</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {contest.standings.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-ink-muted">
                      No participants registered yet.
                    </td>
                  </tr>
                ) : (
                  contest.standings.map((row, idx) => (
                    <tr key={`${row.username ?? idx}-${row.rank}`} className="hover:bg-elevated/30">
                      <td className="px-4 py-3 font-bold text-ink">#{row.rank}</td>
                      <td className="px-4 py-3">
                        {row.username ? (
                          <Link
                            href={`/u/${row.username}`}
                            className="text-ink hover:text-crimson"
                          >
                            @{row.username}
                          </Link>
                        ) : (
                          <span className="text-ink-muted">Anonymous</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-orange">
                        {row.score}
                      </td>
                      <td className="px-4 py-3 text-right text-ink-secondary">
                        {row.penalty}m
                      </td>
                      <td className="px-4 py-3 text-right">
                        {row.ratingAfter != null && row.ratingBefore != null ? (
                          <span>
                            {row.ratingBefore} →{" "}
                            <strong
                              className={
                                row.ratingAfter >= row.ratingBefore
                                  ? "text-emerald-400"
                                  : "text-crimson"
                              }
                            >
                              {row.ratingAfter}
                            </strong>
                          </span>
                        ) : (
                          <span className="text-ink-secondary">{row.contestRating}</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {tab === "submissions" && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">My Contest Submissions</CardTitle>
          </CardHeader>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-left font-mono text-xs">
              <thead className="border-y border-line bg-elevated/60 text-ink-muted">
                <tr>
                  <th className="px-4 py-3">Problem</th>
                  <th className="px-4 py-3">Language</th>
                  <th className="px-4 py-3">Verdict</th>
                  <th className="px-4 py-3 text-right">Cases</th>
                  <th className="px-4 py-3 text-right">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {contest.mySubmissions.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-ink-muted">
                      No contest submissions yet.
                    </td>
                  </tr>
                ) : (
                  contest.mySubmissions.map((s) => (
                    <tr key={s.id}>
                      <td className="px-4 py-3">
                        <Link
                          href={`/problems/${s.problemSlug}`}
                          className="text-ink hover:text-crimson"
                        >
                          {s.problemTitle}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-ink-secondary">{s.language}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <Badge
                            variant={s.verdict === "ACCEPTED" ? "success" : "danger"}
                          >
                            {s.verdict}
                          </Badge>
                          {s.isFlagged && (
                            <span
                              title="Flagged for integrity review"
                              className="inline-flex items-center gap-1 text-amber-400"
                            >
                              <AlertTriangle className="h-3.5 w-3.5" />
                              Flagged
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {s.passedCount}/{s.totalCount}
                      </td>
                      <td className="px-4 py-3 text-right text-ink-secondary">
                        {s.executionTimeMs != null ? `${s.executionTimeMs}ms` : "-"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
