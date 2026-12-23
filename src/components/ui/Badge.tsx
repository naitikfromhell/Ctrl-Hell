import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export type BadgeVariant =
  | "default"
  | "crimson"
  | "orange"
  | "success"
  | "warning"
  | "danger"
  | "outline";

const BADGE_CLASSES: Record<BadgeVariant, string> = {
  default: "bg-elevated text-ink-secondary border-line",
  crimson:
    "bg-[var(--accent-crimson-soft)] text-crimson border-crimson/35",
  orange:
    "bg-[var(--accent-orange-soft)] text-orange border-orange/35",
  success:
    "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30",
  warning:
    "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30",
  danger:
    "bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/30",
  outline: "bg-transparent text-ink-secondary border-line-strong",
};

export function Badge({
  className,
  variant = "default",
  children,
  ...props
}: HTMLAttributes<HTMLSpanElement> & { variant?: BadgeVariant }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-[11px] font-medium tracking-wide",
        BADGE_CLASSES[variant],
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );
}
