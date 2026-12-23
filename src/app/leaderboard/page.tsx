import type { Metadata } from "next";
import Link from "next/link";
import { Flame, Lock, Trophy } from "lucide-react";
import { getLeaderboard } from "@/lib/analytics";
import { Badge } from "@/components/ui/Badge";

export const metadata: Metadata = {
  title: "Leaderboard",
};

export const dynamic = "force-dynamic";

export default async function LeaderboardPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const params = await searchParams;
  const page = Number(params.page || "1");
  const data = await getLeaderboard(Number.isFinite(page) ? page : 1, 25);

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="border-b border-line pb-6">
        <div className="mb-2 flex items-center gap-2">
          <Badge variant="crimson">HELL RANK STANDINGS</Badge>
          <Badge variant="outline">{data.total} REGISTERED DEVELOPERS</Badge>
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-ink">
          Global Leaderboard
        </h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Live rankings ordered by verified Hell Rank XP, contest rating, and
          solved problems.
        </p>
      </div>

      <div className="overflow-hidden rounded-lg border border-line bg-surface">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line bg-elevated/60 font-mono text-[11px] uppercase tracking-wider text-ink-muted">
              <tr>
                <th className="w-16 px-4 py-3 text-center">Rank</th>
                <th className="px-4 py-3">Developer</th>
                <th className="px-4 py-3">Hell Tier</th>
                <th className="px-4 py-3 text-right">Solved</th>
                <th className="hidden px-4 py-3 text-right sm:table-cell">Streak</th>
                <th className="hidden px-4 py-3 text-right md:table-cell">Rating</th>
                <th className="px-4 py-3 text-right">XP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.items.map((row) => (
                <tr key={row.rank} className="hover:bg-elevated/40">
                  <td className="px-4 py-3 text-center font-mono text-xs font-bold text-ink-secondary">
                    #{row.rank}
                  </td>
                  <td className="px-4 py-3">
                    {row.username ? (
                      <Link
                        href={`/u/${row.username}`}
                        className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-ink hover:text-crimson"
                      >
                        <span>@{row.username}</span>
                        {!row.isProfilePublic && (
                          <Lock className="h-3 w-3 text-ink-muted" />
                        )}
                      </Link>
                    ) : (
                      <span className="font-mono text-xs text-ink-muted">
                        anonymous
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className="inline-flex items-center gap-1.5 rounded border border-line-strong bg-code px-2 py-0.5 font-mono text-[11px]"
                      style={{ color: row.hellRank.accentColor }}
                    >
                      <span>{row.hellRank.badgeGlyph}</span>
                      <span>{row.hellRank.name}</span>
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs text-ink">
                    {row.solvedCount}
                  </td>
                  <td className="hidden px-4 py-3 text-right font-mono text-xs text-ink-secondary sm:table-cell">
                    <span className="inline-flex items-center gap-1">
                      <Flame className="h-3 w-3 text-orange" />
                      {row.currentStreak}d
                    </span>
                  </td>
                  <td className="hidden px-4 py-3 text-right font-mono text-xs text-ink-secondary md:table-cell">
                    <span className="inline-flex items-center gap-1">
                      <Trophy className="h-3 w-3 text-crimson" />
                      {row.contestRating}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs font-bold text-crimson">
                    {row.xp.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-line bg-elevated/30 px-4 py-3 font-mono text-xs text-ink-secondary">
          <span>
            Page {data.page} of {data.totalPages}
          </span>
          <div className="flex gap-2">
            {data.page > 1 && (
              <Link
                href={`/leaderboard?page=${data.page - 1}`}
                className="rounded border border-line-strong bg-surface px-3 py-1 hover:bg-elevated"
              >
                Prev
              </Link>
            )}
            {data.page < data.totalPages && (
              <Link
                href={`/leaderboard?page=${data.page + 1}`}
                className="rounded border border-line-strong bg-surface px-3 py-1 hover:bg-elevated"
              >
                Next
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
