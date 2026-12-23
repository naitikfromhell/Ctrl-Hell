"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "./ThemeProvider";
import { cn } from "@/lib/utils";

export function ThemeToggle({ className }: { className?: string }) {
  const { resolvedTheme, toggleTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={`Switch to ${isDark ? "light" : "dark"} mode`}
      title={`Switch to ${isDark ? "light" : "dark"} mode`}
      className={cn(
        "inline-flex h-9 items-center gap-1.5 rounded-md border border-line bg-surface px-2.5 font-mono text-xs font-medium text-ink-secondary transition-all duration-150 hover:border-line-strong hover:text-ink active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-crimson cursor-pointer",
        className,
      )}
    >
      {isDark ? (
        <Sun className="h-3.5 w-3.5 text-orange" aria-hidden="true" />
      ) : (
        <Moon className="h-3.5 w-3.5 text-crimson" aria-hidden="true" />
      )}
      <span className="hidden sm:inline">{isDark ? "LIGHT" : "DARK"}</span>
    </button>
  );
}
