import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Award,
  Calendar,
  Flame,
  Globe,
  Lock,
  MapPin,
  Settings,
  Terminal,
  Trophy,
} from "lucide-react";
import { GitHubIcon } from "@/components/brand/ProviderIcons";
import { prisma } from "@/lib/prisma";
import { canViewProfile, getCurrentActor } from "@/lib/rbac";
import { getXpProgressToNextRank } from "@/lib/hell-rank";
import { getUserAnalytics } from "@/lib/analytics";
import { ActivityHeatmap } from "@/components/profile/ActivityHeatmap";
import { Badge } from "@/components/ui/Badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string }>;
}): Promise<Metadata> {
  const { username } = await params;
  return {
    title: `@${username.toLowerCase()}`,
  };
}

export default async function UserProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const normalized = username.trim().toLowerCase();

  const [target, viewer] = await Promise.all([
    prisma.user.findUnique({
      where: { username: normalized },
      select: {
        id: true,
        name: true,
        username: true,
        image: true,
        role: true,
        bio: true,
        location: true,
        websiteUrl: true,
        githubHandle: true,
        isProfilePublic: true,
        xp: true,
        hellRankLevel: true,
        currentStreak: true,
        longestStreak: true,
        contestRating: true,
        maxContestRating: true,
        createdAt: true,
      },
    }),
    getCurrentActor(),
  ]);

  if (!target) {
    notFound();
  }

  if (!canViewProfile(target, viewer)) {
    return (
      <div className="mx-auto flex min-h-[65vh] max-w-xl flex-col items-center justify-center px-4 text-center">
        <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-lg border border-line-strong bg-surface text-orange">
          <Lock className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="text-2xl font-bold text-ink">Private Developer Dossier</h1>
        <p className="mt-2 text-sm text-ink-secondary">
          <span className="font-mono text-ink">@{target.username}</span> has set
          their profile visibility to private.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex h-9 items-center rounded-md border border-line-strong bg-surface px-4 font-mono text-xs text-ink hover:bg-elevated"
        >
          Return Home
        </Link>
      </div>
    );
  }

  const analytics = await getUserAnalytics(target.id);
  const rankProgress = getXpProgressToNextRank(target.xp);
  const isOwner = viewer?.id === target.id;
  const initials = (target.name || target.username || "CH")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      {/* Identity Header */}
      <Card className="border-line-strong">
        <CardContent className="flex flex-col justify-between gap-6 p-6 md:flex-row md:items-center">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-lg border-2 border-crimson/60 bg-code font-mono text-2xl font-bold text-ink">
              {initials}
            </div>

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight text-ink">
                  {target.name || target.username}
                </h1>
                {target.role !== "USER" && (
                  <Badge variant="crimson">{target.role}</Badge>
                )}
                {!target.isProfilePublic && (
                  <Badge variant="orange">
                    <Lock className="h-3 w-3" /> PRIVATE
                  </Badge>
                )}
              </div>

              <p className="font-mono text-sm text-ink-secondary">
                @{target.username}
              </p>

              {target.bio && (
                <p className="max-w-2xl pt-1 text-sm text-ink-secondary">
                  {target.bio}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-4 pt-1 font-mono text-xs text-ink-muted">
                {target.location && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-orange" />
                    {target.location}
                  </span>
                )}
                {target.githubHandle && (
                  <a
                    href={`https://github.com/${encodeURIComponent(target.githubHandle)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 hover:text-ink"
                  >
                    <GitHubIcon className="h-3.5 w-3.5" />
                    {target.githubHandle}
                  </a>
                )}
                {target.websiteUrl && (
                  <a
                    href={target.websiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 hover:text-ink"
                  >
                    <Globe className="h-3.5 w-3.5" />
                    Website
                  </a>
                )}
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" />
                  Joined{" "}
                  {new Intl.DateTimeFormat("en-US", {
                    month: "short",
                    year: "numeric",
                  }).format(target.createdAt)}
                </span>
              </div>
            </div>
          </div>

          {isOwner && (
            <Link
              href="/settings"
              className="inline-flex h-9 shrink-0 items-center gap-2 rounded-md border border-line-strong bg-elevated px-3.5 font-mono text-xs font-medium text-ink transition-colors hover:border-crimson"
            >
              <Settings className="h-3.5 w-3.5 text-crimson" />
              Edit Settings
            </Link>
          )}
        </CardContent>
      </Card>

      {/* Hell Rank + Core Metrics + Difficulty Breakdown */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="font-mono text-sm uppercase tracking-wider">
                Hell Rank
              </CardTitle>
              <span
                className="inline-flex h-8 w-8 items-center justify-center rounded border border-line-strong bg-code font-mono text-xs font-bold"
                style={{ color: rankProgress.current.accentColor }}
              >
                {rankProgress.current.badgeGlyph}
              </span>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-xl font-bold text-ink">
                Tier {rankProgress.current.level}: {rankProgress.current.name}
              </p>
              <p className="mt-1 text-xs text-ink-secondary">
                {rankProgress.current.description}
              </p>
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between font-mono text-xs">
                <span className="text-ink">{target.xp.toLocaleString()} XP</span>
                <span className="text-ink-muted">
                  {rankProgress.next
                    ? `${rankProgress.xpNeeded.toLocaleString()} XP to ${rankProgress.next.name}`
                    : "MAX TIER"}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-code border border-line">
                <div
                  className="h-full bg-crimson transition-all"
                  style={{ width: `${rankProgress.progressPercent}%` }}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="font-mono text-sm uppercase tracking-wider">
              Solved Breakdown & Telemetry
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-md border border-line bg-code p-3">
                <p className="font-mono text-[11px] uppercase text-ink-muted">
                  Solved
                </p>
                <p className="mt-1 font-mono text-2xl font-bold text-ink">
                  {analytics.totalSolved}
                  <span className="text-xs font-normal text-ink-muted">
                    /{analytics.totalProblems}
                  </span>
                </p>
              </div>
              <div className="rounded-md border border-line bg-code p-3">
                <p className="font-mono text-[11px] uppercase text-ink-muted">
                  Acceptance
                </p>
                <p className="mt-1 font-mono text-2xl font-bold text-ink">
                  {analytics.acceptanceRate != null
                    ? `${analytics.acceptanceRate}%`
                    : "—"}
                </p>
                <p className="font-mono text-[10px] text-ink-muted">
                  {analytics.acceptedSubmissions}/{analytics.totalSubmissions} AC
                </p>
              </div>
              <div className="rounded-md border border-line bg-code p-3">
                <div className="flex items-center gap-1 font-mono text-[11px] uppercase text-ink-muted">
                  <Flame className="h-3.5 w-3.5 text-orange" />
                  <span>Streak</span>
                </div>
                <p className="mt-1 font-mono text-2xl font-bold text-ink">
                  {target.currentStreak}d
                </p>
                <p className="font-mono text-[10px] text-ink-muted">
                  Best: {target.longestStreak}d
                </p>
              </div>
              <div className="rounded-md border border-line bg-code p-3">
                <div className="flex items-center gap-1 font-mono text-[11px] uppercase text-ink-muted">
                  <Trophy className="h-3.5 w-3.5 text-crimson" />
                  <span>Rating</span>
                </div>
                <p className="mt-1 font-mono text-2xl font-bold text-ink">
                  {target.contestRating}
                </p>
                <p className="font-mono text-[10px] text-ink-muted">
                  Peak: {target.maxContestRating}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {(["EASY", "MEDIUM", "HARD"] as const).map((diff) => {
                const stat = analytics.difficultyCounts[diff];
                const pct =
                  stat.total > 0
                    ? Math.round((stat.solved / stat.total) * 100)
                    : 0;
                const barCls =
                  diff === "EASY"
                    ? "bg-emerald-500"
                    : diff === "MEDIUM"
                      ? "bg-orange"
                      : "bg-crimson";
                return (
                  <div key={diff} className="space-y-1">
                    <div className="flex justify-between font-mono text-xs">
                      <span className="text-ink-secondary">{diff}</span>
                      <span className="text-ink">
                        {stat.solved}/{stat.total}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-code">
                      <div
                        className={cn("h-full", barCls)}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Activity Heatmap */}
      <Card>
        <CardHeader>
          <CardTitle className="font-mono text-sm uppercase tracking-wider">
            Submission Activity Heatmap
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ActivityHeatmap days={analytics.heatmapDays} />
        </CardContent>
      </Card>

      {/* Topic Mastery + Language Stats */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="font-mono text-sm uppercase tracking-wider">
              Topic Mastery (Top 8)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {analytics.topicMastery.slice(0, 8).map((tm) => (
              <div key={tm.topic} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-ink">{tm.topic}</span>
                  <span className="font-mono text-ink-muted">
                    {tm.solved}/{tm.total} ({tm.pct}%)
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-code">
                  <div
                    className="h-full bg-orange"
                    style={{ width: `${tm.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-mono text-sm uppercase tracking-wider">
              <Terminal className="h-4 w-4 text-crimson" />
              Language Statistics
            </CardTitle>
          </CardHeader>
          <CardContent>
            {analytics.languageStats.length === 0 ? (
              <p className="text-xs text-ink-muted">
                No language submissions recorded yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {analytics.languageStats.map((ls) => (
                  <div
                    key={ls.language}
                    className="flex items-center justify-between rounded-md border border-line bg-code px-3.5 py-2.5 font-mono text-xs"
                  >
                    <span className="font-semibold text-ink">
                      {ls.language}
                    </span>
                    <span className="text-ink-secondary">
                      {ls.accepted} AC / {ls.submissions} total
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Achievements + Recent Submissions + Contest Rating History */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-mono text-sm uppercase tracking-wider">
              <Award className="h-4 w-4 text-orange" />
              Achievements (
              {analytics.achievements.filter((a) => a.unlockedAt).length}/
              {analytics.achievements.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {analytics.achievements.map((ach) => {
              const unlocked = Boolean(ach.unlockedAt);
              return (
                <div
                  key={ach.slug}
                  className={cn(
                    "rounded-md border p-3 text-xs",
                    unlocked
                      ? "border-orange/50 bg-[var(--accent-orange-soft)]"
                      : "border-line bg-code opacity-60",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-ink">{ach.title}</span>
                    <Badge variant={unlocked ? "orange" : "default"}>
                      +{ach.xpBonus} XP
                    </Badge>
                  </div>
                  <p className="mt-1 text-ink-secondary">{ach.description}</p>
                </div>
              );
            })}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="font-mono text-sm uppercase tracking-wider">
                Recent Submissions
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {analytics.recentSubmissions.length === 0 ? (
                <p className="text-xs text-ink-muted">No submissions yet.</p>
              ) : (
                analytics.recentSubmissions.slice(0, 6).map((sub) => (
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
                        {sub.language} ·{" "}
                        {new Date(sub.createdAt).toLocaleDateString()}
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

          <Card>
            <CardHeader>
              <CardTitle className="font-mono text-sm uppercase tracking-wider">
                Contest Rating History
              </CardTitle>
            </CardHeader>
            <CardContent>
              {analytics.contestHistory.length === 0 ? (
                <p className="text-xs text-ink-muted">
                  No rated contests completed yet. Starting rating:{" "}
                  <strong className="font-mono text-ink">
                    {target.contestRating}
                  </strong>
                  .
                </p>
              ) : (
                <div className="space-y-2">
                  {analytics.contestHistory.map((ch) => (
                    <div
                      key={ch.contestSlug}
                      className="flex items-center justify-between rounded border border-line bg-code px-3 py-2 font-mono text-xs"
                    >
                      <span>{ch.contestTitle}</span>
                      <span className="text-orange">
                        #{ch.rank ?? "—"} · {ch.ratingAfter ?? target.contestRating}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
