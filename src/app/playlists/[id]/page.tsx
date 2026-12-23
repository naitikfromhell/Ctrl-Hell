import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, Globe, Lock } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentActor } from "@/lib/rbac";
import { Badge } from "@/components/ui/Badge";
import { Card, CardContent } from "@/components/ui/Card";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Playlist",
};

export default async function PlaylistDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const actor = await getCurrentActor();

  const playlist = await prisma.problemPlaylist.findUnique({
    where: { id },
    include: { user: { select: { username: true } } },
  });

  if (!playlist || (!playlist.isPublic && playlist.userId !== actor?.id)) {
    notFound();
  }

  const problems =
    playlist.problemIds.length > 0
      ? await prisma.problem.findMany({
          where: { id: { in: playlist.problemIds }, isPublished: true },
          select: {
            id: true,
            slug: true,
            title: true,
            difficulty: true,
            topics: true,
            xpReward: true,
          },
        })
      : [];

  const solvedSet = new Set<string>();
  if (actor && playlist.problemIds.length > 0) {
    const solved = await prisma.userProblemProgress.findMany({
      where: {
        userId: actor.id,
        problemId: { in: playlist.problemIds },
        status: "SOLVED",
      },
      select: { problemId: true },
    });
    for (const s of solved) solvedSet.add(s.problemId);
  }

  const byId = new Map(problems.map((p) => [p.id, p]));
  const ordered = playlist.problemIds
    .map((pid) => byId.get(pid))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  const solvedCount = ordered.filter((p) => solvedSet.has(p.id)).length;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="rounded-lg border border-line bg-surface p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Badge variant="outline" className="gap-1">
            {playlist.isPublic ? (
              <>
                <Globe className="h-3 w-3 text-orange" /> Public Playlist
              </>
            ) : (
              <>
                <Lock className="h-3 w-3" /> Private Playlist
              </>
            )}
          </Badge>
          <span className="font-mono text-xs text-ink-muted">
            {solvedCount}/{ordered.length} solved · Curated by @
            {playlist.user.username ?? "coder"}
          </span>
        </div>
        <h1 className="text-2xl font-bold text-ink">{playlist.title}</h1>
        {playlist.description && (
          <p className="text-sm text-ink-secondary">{playlist.description}</p>
        )}
      </div>

      <Card>
        <CardContent className="p-0 divide-y divide-line">
          {ordered.length === 0 ? (
            <div className="p-8 text-center font-mono text-xs text-ink-muted">
              No problems added to this playlist yet. Open any problem and click &ldquo;Save to Playlist&rdquo;.
            </div>
          ) : (
            ordered.map((p, idx) => (
              <div
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 hover:bg-elevated/40"
              >
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs text-ink-muted w-6">
                    {idx + 1}.
                  </span>
                  {solvedSet.has(p.id) && (
                    <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                  )}
                  <Link
                    href={`/problems/${p.slug}`}
                    className="font-medium text-ink hover:text-crimson"
                  >
                    {p.title}
                  </Link>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline">{p.difficulty}</Badge>
                  <span className="font-mono text-xs text-orange">
                    +{p.xpReward} XP
                  </span>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
