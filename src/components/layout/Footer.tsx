import Link from "next/link";
import { CtrlHellLogo } from "@/components/brand/CtrlHellLogo";

export function Footer() {
  return (
    <footer className="border-t border-line bg-surface/60">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 py-8 sm:flex-row sm:items-center sm:px-6 lg:px-8">
        <div className="flex flex-col gap-1.5">
          <CtrlHellLogo size="sm" />
          <p className="font-mono text-xs text-ink-muted">
            Enter the Hell. Master the Code. · Hardened Competitive Judge Platform
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-5 font-mono text-xs text-ink-secondary">
          <Link href="/" className="hover:text-ink transition-colors">
            Overview
          </Link>
          <Link href="/problems" className="hover:text-ink transition-colors">
            Problems
          </Link>
          <Link href="/contests" className="hover:text-ink transition-colors">
            Contests
          </Link>
          <Link href="/playlists" className="hover:text-ink transition-colors">
            Playlists
          </Link>
          <Link href="/roadmaps" className="hover:text-ink transition-colors">
            Roadmaps
          </Link>
          <Link href="/leaderboard" className="hover:text-ink transition-colors">
            Leaderboard
          </Link>
          <Link href="/compiler" className="hover:text-ink transition-colors">
            Compiler
          </Link>
          <Link href="/design-system" className="hover:text-ink transition-colors">
            Design System
          </Link>
          <Link href="/api/health" className="hover:text-orange transition-colors">
            System Health API
          </Link>
        </div>
      </div>
    </footer>
  );
}
