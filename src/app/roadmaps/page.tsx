import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Clock, Layers } from "lucide-react";
import { getCurrentActor } from "@/lib/rbac";
import { getRoadmapsWithProgress } from "@/lib/analytics";
import { Badge } from "@/components/ui/Badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";

export const metadata: Metadata = {
  title: "Study Roadmaps",
};

export const dynamic = "force-dynamic";

export default async function RoadmapsPage() {
  const actor = await getCurrentActor();
  const roadmaps = await getRoadmapsWithProgress(actor?.id);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="border-b border-line pb-6">
        <div className="mb-2 flex items-center gap-2">
          <Badge variant="orange">STRUCTURED TRACKS</Badge>
          <Badge variant="outline">{roadmaps.length} ROADMAPS</Badge>
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-ink">
          Study Roadmaps
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-ink-secondary">
          Curated, ordered learning paths combining pattern lessons and live
          judge problems. Progress tracks automatically whenever you earn an{" "}
          <strong className="text-ink">Accepted</strong> verdict.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {roadmaps.map((rm) => (
          <Card key={rm.slug} className="flex flex-col justify-between">
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <Badge variant="default">{rm.category}</Badge>
                <span className="inline-flex items-center gap-1 font-mono text-[11px] text-ink-muted">
                  <Clock className="h-3 w-3" />
                  {rm.estimatedDays}d
                </span>
              </div>
              <CardTitle className="mt-2 text-lg">{rm.title}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col justify-between space-y-5">
              <p className="text-sm text-ink-secondary">{rm.description}</p>

              <div className="space-y-3">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between font-mono text-xs">
                    <span className="inline-flex items-center gap-1 text-ink-secondary">
                      <Layers className="h-3.5 w-3.5 text-orange" />
                      {rm.completedItems}/{rm.totalItems} completed
                    </span>
                    <span className="text-crimson font-semibold">
                      {rm.progressPct}%
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-code border border-line">
                    <div
                      className="h-full bg-crimson transition-all"
                      style={{ width: `${rm.progressPct}%` }}
                    />
                  </div>
                </div>

                <Link
                  href={`/roadmaps/${rm.slug}`}
                  className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-md border border-line-strong bg-elevated font-mono text-xs font-medium text-ink transition-colors hover:border-crimson hover:text-crimson"
                >
                  <span>{rm.enrolled ? "Continue Track" : "Open Track"}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
