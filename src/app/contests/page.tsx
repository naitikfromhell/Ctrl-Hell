import type { Metadata } from "next";
import Link from "next/link";
import { Calendar, CheckCircle2, Clock, Flame, ShieldCheck, Trophy, Users } from "lucide-react";
import { listContests } from "@/lib/contests";
import { getCurrentActor } from "@/lib/rbac";
import { Badge } from "@/components/ui/Badge";
import { Card, CardContent } from "@/components/ui/Card";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Contests",
};

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZoneName: "short",
  });
}

export default async function ContestsPage() {
  const actor = await getCurrentActor();
  const contests = await listContests(actor?.id);

  const live = contests.filter((c) => c.phase === "LIVE");
  const upcoming = contests.filter((c) => c.phase === "UPCOMING");
  const ended = contests.filter((c) => c.phase === "ENDED");

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-line pb-6">
        <div>
          <span className="font-mono text-xs uppercase tracking-widest text-crimson">
            Competitive Arena
          </span>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-ink">
            Timed Coding Contests
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-ink-secondary">
            Compete under server-authoritative clocks, ICPC-style penalties, and Codeforces-calibrated Elo rating updates.
          </p>
        </div>
        <div className="flex items-center gap-2 font-mono text-xs text-ink-muted">
          <ShieldCheck className="h-4 w-4 text-orange" />
          <span>Server-side scoring · Upsolving open after finish</span>
        </div>
      </div>

      {[
        { title: "Live Contests", items: live, emptyText: "No contest is active right now." },
        { title: "Upcoming Scheduled Rounds", items: upcoming, emptyText: "No upcoming rounds scheduled." },
        { title: "Past Rounds (Post-Contest Upsolving)", items: ended, emptyText: "No completed rounds yet." },
      ].map((section) => (
        <section key={section.title} className="space-y-4">
          <h2 className="flex items-center gap-2 font-mono text-sm font-semibold uppercase tracking-wider text-ink">
            {section.title === "Live Contests" && (
              <Flame className="h-4 w-4 text-crimson" />
            )}
            {section.title === "Upcoming Scheduled Rounds" && (
              <Calendar className="h-4 w-4 text-orange" />
            )}
            {section.title === "Past Rounds (Post-Contest Upsolving)" && (
              <Trophy className="h-4 w-4 text-ink-secondary" />
            )}
            {section.title}
          </h2>

          {section.items.length === 0 ? (
            <Card>
              <CardContent className="p-6 font-mono text-xs text-ink-muted">
                {section.emptyText}
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {section.items.map((c) => (
                <Link key={c.id} href={`/contests/${c.slug}`} className="group block">
                  <Card className="h-full transition-colors group-hover:border-line-strong">
                    <CardContent className="p-5 flex h-full flex-col justify-between gap-4">
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <Badge
                            variant={
                              c.phase === "LIVE"
                                ? "crimson"
                                : c.phase === "UPCOMING"
                                  ? "orange"
                                  : "outline"
                            }
                          >
                            {c.phase}
                          </Badge>
                          <div className="flex items-center gap-1.5">
                            {c.isRated && <Badge variant="outline">RATED</Badge>}
                            {c.isRegistered && (
                              <Badge variant="success" className="gap-1">
                                <CheckCircle2 className="h-3 w-3" />
                                REGISTERED
                              </Badge>
                            )}
                          </div>
                        </div>

                        <h3 className="text-lg font-semibold text-ink group-hover:text-crimson transition-colors">
                          {c.title}
                        </h3>
                        <p className="text-xs text-ink-secondary line-clamp-2">
                          {c.description}
                        </p>
                      </div>

                      <div className="space-y-2 border-t border-line pt-3 font-mono text-[11px] text-ink-muted">
                        <div className="flex items-center gap-2">
                          <Clock className="h-3.5 w-3.5 text-ink-secondary" />
                          <span>
                            {c.phase === "ENDED"
                              ? `Ended ${formatDateTime(c.endsAt)}`
                              : c.phase === "LIVE"
                                ? `Ends ${formatDateTime(c.endsAt)}`
                                : `Starts ${formatDateTime(c.startsAt)}`}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span>{c.problemCount} problems</span>
                          <span className="inline-flex items-center gap-1">
                            <Users className="h-3 w-3" />
                            {c.participantCount} registered
                          </span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </section>
      ))}
    </div>
  );
}
