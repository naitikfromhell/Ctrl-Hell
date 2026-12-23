import { cn } from "@/lib/utils";

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "animate-pulse rounded-md bg-elevated/80 border border-line/50",
        className,
      )}
    />
  );
}
