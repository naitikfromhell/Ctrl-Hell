import { cn } from "@/lib/utils";

export function ActivityHeatmap({
  days,
}: {
  days: Array<{ date: string; count: number }>;
}) {
  // Group 182 days into 26 columns x 7 rows
  const weeks: Array<Array<{ date: string; count: number }>> = [];
  for (let i = 0; i < days.length; i += 7) {
    weeks.push(days.slice(i, i + 7));
  }

  function cellColor(count: number): string {
    if (count === 0) return "bg-code border-line";
    if (count === 1) return "bg-orange/35 border-orange/50";
    if (count <= 3) return "bg-orange/70 border-orange";
    if (count <= 6) return "bg-crimson/80 border-crimson";
    return "bg-crimson border-crimson";
  }

  const totalActivity = days.reduce((acc, d) => acc + d.count, 0);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between font-mono text-xs text-ink-secondary">
        <span>{totalActivity} submissions in the last 26 weeks</span>
        <div className="flex items-center gap-1.5 text-[10px] text-ink-muted">
          <span>Less</span>
          <span className="h-2.5 w-2.5 rounded-[2px] border border-line bg-code" />
          <span className="h-2.5 w-2.5 rounded-[2px] border border-orange/50 bg-orange/35" />
          <span className="h-2.5 w-2.5 rounded-[2px] border border-orange bg-orange/70" />
          <span className="h-2.5 w-2.5 rounded-[2px] border border-crimson bg-crimson/80" />
          <span>More</span>
        </div>
      </div>

      <div className="overflow-x-auto pb-1">
        <div className="inline-flex gap-1">
          {weeks.map((week, wIdx) => (
            <div key={wIdx} className="flex flex-col gap-1">
              {week.map((day) => (
                <div
                  key={day.date}
                  title={`${day.date}: ${day.count} submission${day.count === 1 ? "" : "s"}`}
                  className={cn(
                    "h-3 w-3 rounded-[2px] border transition-transform hover:scale-125",
                    cellColor(day.count),
                  )}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
