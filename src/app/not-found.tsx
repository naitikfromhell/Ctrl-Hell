import Link from "next/link";
import { Keycap } from "@/components/ui/Keycap";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-2xl flex-col items-center justify-center px-4 text-center">
      <div className="mb-4 flex items-center gap-2">
        <Keycap accent="crimson">ERR</Keycap>
        <span className="font-mono text-sm text-ink-muted">404</span>
      </div>
      <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">
        Target route not found
      </h1>
      <p className="mt-3 max-w-md text-sm text-ink-secondary">
        The requested terminal path does not exist or its profile visibility is
        restricted.
      </p>
      <div className="mt-7 flex items-center gap-3">
        <Link
          href="/"
          className="inline-flex h-10 items-center rounded-md bg-crimson px-4 font-mono text-xs font-medium text-white hover:bg-crimson-hover"
        >
          Return to Base
        </Link>
        <Link
          href="/design-system"
          className="inline-flex h-10 items-center rounded-md border border-line-strong bg-surface px-4 font-mono text-xs font-medium text-ink hover:bg-elevated"
        >
          Design System
        </Link>
      </div>
    </div>
  );
}
