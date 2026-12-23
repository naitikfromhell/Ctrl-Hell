"use client";

import { useState } from "react";
import Link from "next/link";
import { Megaphone, X } from "lucide-react";
import type { AnnouncementSeverity } from "@prisma/client";

export interface BannerAnnouncement {
  id: string;
  title: string;
  body: string;
  severity: AnnouncementSeverity;
}

export function AnnouncementStrip({
  announcement,
}: {
  announcement: BannerAnnouncement | null;
}) {
  const [dismissed, setDismissed] = useState(false);

  if (!announcement || dismissed) return null;

  const tone =
    announcement.severity === "CRITICAL"
      ? "border-crimson/50 bg-crimson/10 text-ink"
      : announcement.severity === "CONTEST"
        ? "border-orange/40 bg-orange/10 text-ink"
        : announcement.severity === "WARNING"
          ? "border-amber-500/40 bg-amber-500/10 text-ink"
          : "border-line bg-elevated/80 text-ink";

  return (
    <div className={`border-b px-4 py-2 ${tone}`}>
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 font-mono text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <Megaphone className="h-3.5 w-3.5 shrink-0 text-orange" aria-hidden="true" />
          <span className="font-semibold shrink-0">{announcement.title}:</span>
          <span className="truncate text-ink-secondary">{announcement.body}</span>
          {announcement.severity === "CONTEST" && (
            <Link
              href="/contests"
              className="shrink-0 text-crimson hover:underline font-semibold"
            >
              Join →
            </Link>
          )}
        </div>
        <button
          type="button"
          aria-label="Dismiss announcement"
          onClick={() => setDismissed(true)}
          className="rounded p-0.5 text-ink-muted hover:text-ink cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
