"use client";

import { useEffect } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/Button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Unhandled route error:", error.message);
  }, [error]);

  return (
    <div className="mx-auto flex min-h-[65vh] max-w-xl flex-col items-center justify-center px-4 text-center">
      <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-lg border border-crimson/40 bg-[var(--accent-crimson-soft)] text-crimson">
        <AlertTriangle className="h-6 w-6" />
      </div>
      <h1 className="text-2xl font-bold text-ink">Runtime Fault Intercepted</h1>
      <p className="mt-2 text-sm text-ink-secondary">
        An unexpected error occurred while rendering this view. Retry the
        operation or check platform health.
      </p>
      <Button onClick={reset} className="mt-6 font-mono text-xs">
        <RotateCcw className="h-3.5 w-3.5" />
        Retry Render
      </Button>
    </div>
  );
}
