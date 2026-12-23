import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Flame,
  Map as MapIcon,
  PlayCircle,
  Sparkles,
  Target,
  Trophy,
} from "lucide-react";
import { auth } from "@/lib/auth";
import { getDeveloperDashboardData } from "@/lib/analytics";
import { Badge } from "@/components/ui/Badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";

export const metadata: Metadata = {
  title: "Dashboard",
};

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login?callbackUrl=/dashboard");
  }

  const data = await getDeveloperDashboardData(session.user.id);
  const user = data.user;
  if (!user) {
    redirect("/login");
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-line pb-6 sm:flex-row sm:items-end">
        <div>
          <div className="mb-2 flex items-center gap-2">
            <Badge variant="crimson">COMMAND CENTER</Badge>
            <Badge variant="orange">
              TIER {data.rankProgress.current.level}: {data.rankProgress.current.name.toUpperCase()}
            </Badge>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            Welcome back, {user.name || `@${user.username}`}
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Focused daily progression across problems, study roadmaps, and weak topics.
          </p>
        </div>

        <Link
          href="/problems"
          className="inline-flex h-10 items-center gap-2 rounded-md bg-crimson px-4 font-mono text-xs font-semibold uppercase tracking-wider text-white hover:bg-crimson-hover"
        >
          <span>Browse Problems</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {data.practiceReminder?.shouldRemindNow && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-orange/40 bg-orange/10 px-4 py-3 font-mono text-xs">
          <div className="flex items-center gap-2 text-ink">
            <Sparkles className="h-4 w-4 text-orange shrink-0" />
            <span>
              Practice reminder ({data.practiceReminder.reminderTime} UTC): solve at least one problem today to preserve your coding streak.
            </span>
          </div>
          <Link href="/settings" className="text-orange hover:underline">
            Adjust reminder →
          </Link>
        </div>
      )}

      {/* Top 4 Essential Metrics */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <p className="font-mono text-[11px] uppercase text-ink-muted">
              Problems Solved
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-ink">
              {data.analytics.totalSolved}
              <span className="text-sm font-normal text-ink-muted">
                /{data.analytics.totalProblems}
              </span>
            </p>
            <p className="mt-1 font-mono text-[11px] text-ink-secondary">
              E:{data.analytics.difficultyCounts.EASY.solved} · M:
              {data.analytics.difficultyCounts.MEDIUM.solved} · H:
              {data.analytics.difficultyCounts.HARD.solved}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-1.5 font-mono text-[11px] uppercase text-ink-muted">
              <Flame className="h-3.5 w-3.5 text-orange" />
              <span>Coding Streak</span>
            </div>
            <p className="mt-1 font-mono text-2xl font-bold text-ink">
              {user.currentStreak}d
            </p>
            <p className="mt-1 font-mono text-[11px] text-ink-secondary">
              Longest: {user.longestStreak} days
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <p className="font-mono text-[11px] uppercase text-ink-muted">
              Hell Rank XP
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-crimson">
              {user.xp.toLocaleString()}
            </p>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-code">
              <div
                className="h-full bg-crimson"
                style={{ width: `${data.rankProgress.progressPercent}%` }}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-1.5 font-mono text-[11px] uppercase text-ink-muted">
              <Trophy className="h-3.5 w-3.5 text-crimson" />
              <span>Contest Rating</span>
            </div>
            <p className="mt-1 font-mono text-2xl font-bold text-ink">
              {user.contestRating}
            </p>
            <p className="mt-1 font-mono text-[11px] text-ink-secondary">
              Acceptance:{" "}
              {data.analytics.acceptanceRate != null
                ? `${data.analytics.acceptanceRate}%`
                : "—"}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Continue Solving + Daily Challenge */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="border-line-strong">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-sm font-mono uppercase">
                <PlayCircle className="h-4 w-4 text-orange" />
                Continue Solving
              </CardTitle>
              <Badge variant="outline">IN PROGRESS</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.continueSolving ? (
              <div className="flex items-center justify-between gap-4 rounded-md border border-line bg-code p-4">
                <div>
                  <p className="font-semibold text-ink">
                    {data.continueSolving.title}
                  </p>
                  <p className="mt-1 font-mono text-xs text-ink-muted">
                    {data.continueSolving.difficulty} ·{" "}
                    {data.continueSolving.topics.join(", ")}
                  </p>
                </div>
                <Link
                  href={`/problems/${data.continueSolving.slug}`}
                  className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md bg-crimson px-3.5 font-mono text-xs font-medium text-white hover:bg-crimson-hover"
                >
                  Resume
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-4 rounded-md border border-line bg-code p-4">
                <p className="text-sm text-ink-secondary">
                  No unfinished attempts in queue. Pick a recommended challenge
                  or start a roadmap.
                </p>
                <Link
                  href="/problems"
                  className="inline-flex h-9 shrink-0 items-center rounded-md border border-line-strong bg-surface px-3.5 font-mono text-xs text-ink hover:bg-elevated"
                >
                  Explore
                </Link>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-line-strong">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-sm font-mono uppercase">
                <Calendar className="h-4 w-4 text-crimson" />
                Daily Challenge
              </CardTitle>
              {data.dailyChallenge && (
                <Badge
                  variant={data.dailyChallenge.solved ? "success" : "orange"}
                >
                  {data.dailyChallenge.solved
                    ? "COMPLETED"
                    : `+${data.dailyChallenge.bonusXp} BONUS XP`}
                </Badge>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {data.dailyChallenge ? (
              <div className="flex items-center justify-between gap-4 rounded-md border border-line bg-code p-4">
                <div>
                  <p className="font-semibold text-ink">
                    {data.dailyChallenge.problem.title}
                  </p>
                  <p className="mt-1 font-mono text-xs text-ink-muted">
                    {data.dailyChallenge.date} ·{" "}
                    {data.dailyChallenge.problem.difficulty} ·{" "}
                    {data.dailyChallenge.problem.topics.join(", ")}
                  </p>
                </div>
                <Link
                  href={`/problems/${data.dailyChallenge.problem.slug}`}
                  className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md border border-crimson/50 bg-[var(--accent-crimson-soft)] px-3.5 font-mono text-xs font-semibold text-crimson hover:bg-crimson hover:text-white transition-colors"
                >
                  {data.dailyChallenge.solved ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" /> Review
                    </>
                  ) : (
                    <>
                      Solve <ArrowRight className="h-3.5 w-3.5" />
                    </>
                  )}
                </Link>
              </div>
            ) : (
              <p className="text-sm text-ink-muted">
                No daily challenge active.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recommendations + Weekly Missions + Weak Topics */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm font-mono uppercase">
              <Sparkles className="h-4 w-4 text-orange" />
              Next Recommendations
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {data.recommendations.map((rec) => (
              <Link
                key={rec.slug}
                href={`/problems/${rec.slug}`}
                className="flex items-center justify-between rounded-md border border-line bg-code px-3.5 py-2.5 transition-colors hover:border-crimson/50"
              >
                <div>
                  <p className="text-sm font-medium text-ink">{rec.title}</p>
                  <p className="font-mono text-[11px] text-ink-muted">
                    {rec.topics.join(" · ")}
                  </p>
                </div>
                <Badge
                  variant={
                    rec.difficulty === "EASY"
                      ? "success"
                      : rec.difficulty === "MEDIUM"
                        ? "orange"
                        : "crimson"
                  }
                >
                  {rec.difficulty}
                </Badge>
              </Link>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm font-mono uppercase">
              <Target className="h-4 w-4 text-crimson" />
              Weekly Missions
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.missions.map((m) => (
              <div
                key={m.id}
                className="space-y-1.5 rounded-md border border-line bg-code p-3"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-ink">{m.title}</span>
                  <Badge variant={m.completed ? "success" : "orange"}>
                    {m.completed ? "DONE" : `+${m.bonusXp} XP`}
                  </Badge>
                </div>
                <div className="flex items-center justify-between font-mono text-[11px] text-ink-muted">
                  <span>
                    {m.progressCount}/{m.targetCount} solved
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface">
                  <div
                    className="h-full bg-orange"
                    style={{
                      width: `${Math.round((m.progressCount / Math.max(1, m.targetCount)) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-mono uppercase">
              Weakest DSA Topics
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.analytics.weakTopics.map((wt) => (
              <div key={wt.topic} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-ink">{wt.topic}</span>
                  <span className="font-mono text-ink-muted">
                    {wt.solved}/{wt.total} ({wt.pct}%)
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-code">
                  <div
                    className="h-full bg-crimson"
                    style={{ width: `${wt.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Study Roadmaps + Recent Submissions + Contests */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-sm font-mono uppercase">
                <MapIcon className="h-4 w-4 text-orange" />
                Study Roadmaps
              </CardTitle>
              <Link
                href="/roadmaps"
                className="font-mono text-xs text-crimson hover:underline"
              >
                All 8 Paths →
              </Link>
            </div>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {data.roadmaps.slice(0, 4).map((rm) => (
              <Link
                key={rm.slug}
                href={`/roadmaps/${rm.slug}`}
                className="block rounded-md border border-line bg-code p-3 transition-colors hover:border-line-strong"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-ink">{rm.title}</span>
                  <span className="font-mono text-orange">
                    {rm.completedItems}/{rm.totalItems}
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-surface">
                  <div
                    className="h-full bg-orange"
                    style={{ width: `${rm.progressPct}%` }}
                  />
                </div>
              </Link>
            ))}
          </CardContent>
        </Card>

        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle className="text-sm font-mono uppercase">
              Recent Submissions
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {data.analytics.recentSubmissions.length === 0 ? (
              <p className="text-xs text-ink-muted">
                No submissions recorded yet. Solve your first challenge!
              </p>
            ) : (
              data.analytics.recentSubmissions.slice(0, 5).map((sub) => (
                <Link
                  key={sub.id}
                  href={`/problems/${sub.problemSlug}`}
                  className="flex items-center justify-between rounded-md border border-line bg-code px-3 py-2 text-xs hover:border-line-strong"
                >
                  <div className="truncate pr-2">
                    <p className="truncate font-medium text-ink">
                      {sub.problemTitle}
                    </p>
                    <p className="font-mono text-[10px] text-ink-muted">
                      {sub.language}
                    </p>
                  </div>
                  <Badge
                    variant={
                      sub.verdict === "ACCEPTED" ? "success" : "danger"
                    }
                  >
                    {sub.verdict}
                  </Badge>
                </Link>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle className="text-sm font-mono uppercase">
              Upcoming Contests
            </CardTitle>
          </CardHeader>
          <CardContent>
            {data.upcomingContests.length === 0 ? (
              <p className="text-xs text-ink-secondary">
                No upcoming rated contests are scheduled yet. Contest scheduling
                activates in Phase 5.
              </p>
            ) : (
              <div className="space-y-2.5">
                {data.upcomingContests.map((c) => (
                  <div
                    key={c.slug}
                    className="rounded-md border border-line bg-code p-3 text-xs"
                  >
                    <p className="font-semibold text-ink">{c.title}</p>
                    <p className="mt-1 font-mono text-[11px] text-ink-muted">
                      {new Date(c.startsAt).toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
