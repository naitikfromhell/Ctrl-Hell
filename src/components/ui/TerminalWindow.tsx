import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function TerminalWindow({
  title = "ctrl-hell — zsh",
  statusLabel,
  children,
  className,
}: {
  title?: string;
  statusLabel?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "overflow-hidden rounded-lg border border-line bg-surface shadow-sm",
        className,
      )}
    >
      <div className="flex items-center justify-between border-b border-line bg-elevated/60 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full bg-crimson" />
            <span className="h-2.5 w-2.5 rounded-full bg-orange" />
            <span className="h-2.5 w-2.5 rounded-full bg-line-strong" />
          </div>
          <span className="ml-2 font-mono text-xs text-ink-secondary">
            {title}
          </span>
        </div>
        {statusLabel && (
          <span className="font-mono text-[11px] text-orange">
            {statusLabel}
          </span>
        )}
      </div>
      <div className="bg-code p-4 font-mono text-xs leading-relaxed text-ink">
        {children}
      </div>
    </div>
  );
}
