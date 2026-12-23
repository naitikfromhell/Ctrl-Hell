import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Keycap({
  children,
  accent = "neutral",
  className,
}: {
  children: ReactNode;
  accent?: "neutral" | "crimson" | "orange";
  className?: string;
}) {
  const accentClasses =
    accent === "crimson"
      ? "border-crimson/50 text-crimson bg-[var(--accent-crimson-soft)]"
      : accent === "orange"
        ? "border-orange/50 text-orange bg-[var(--accent-orange-soft)]"
        : "border-line-strong text-ink bg-elevated";

  return (
    <kbd
      className={cn(
        "inline-flex items-center justify-center rounded border px-1.5 py-0.5 font-mono text-[11px] font-semibold leading-none shadow-[inset_0_-2px_0_rgba(0,0,0,0.22)] transition-transform duration-100 hover:translate-y-px",
        accentClasses,
        className,
      )}
    >
      {children}
    </kbd>
  );
}
