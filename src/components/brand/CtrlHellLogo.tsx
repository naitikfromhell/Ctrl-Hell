import { cn } from "@/lib/utils";

export function CtrlHellMark({
  className,
  size = 32,
}: {
  className?: string;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("shrink-0", className)}
      aria-hidden="true"
    >
      {/* Chamfered outer keycap base */}
      <path
        d="M8 3H32L37 8V32L32 37H8L3 32V8L8 3Z"
        className="fill-surface stroke-line-strong"
        strokeWidth="1.75"
      />
      {/* Recessed inner keycap face */}
      <path
        d="M10.5 6.5H29.5L33.5 10.5V29.5L29.5 33.5H10.5L6.5 29.5V10.5L10.5 6.5Z"
        className="fill-code stroke-line"
        strokeWidth="1"
      />
      {/* Precision terminal chevron '>' in Crimson */}
      <path
        d="M12.5 14L19.5 20L12.5 26"
        stroke="var(--accent-crimson)"
        strokeWidth="2.75"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
      {/* Sharp underscore '_' / execution bar in Electric Orange */}
      <path
        d="M21.5 26H28"
        stroke="var(--accent-orange)"
        strokeWidth="2.75"
        strokeLinecap="square"
      />
      {/* Corner tactical keycap notch */}
      <path
        d="M27.5 11.5H29.5V13.5"
        stroke="var(--accent-crimson)"
        strokeWidth="1.5"
        strokeLinecap="square"
      />
    </svg>
  );
}

export function CtrlHellLogo({
  size = "md",
  showTagline = false,
  className,
}: {
  size?: "sm" | "md" | "lg";
  showTagline?: boolean;
  className?: string;
}) {
  const iconSize = size === "sm" ? 26 : size === "lg" ? 42 : 32;
  const textSize =
    size === "sm"
      ? "text-base"
      : size === "lg"
        ? "text-2xl"
        : "text-lg";

  return (
    <div className={cn("inline-flex items-center gap-2.5", className)}>
      <CtrlHellMark size={iconSize} />
      <div className="flex flex-col leading-none">
        <span
          className={cn(
            "font-mono font-bold tracking-tight text-ink",
            textSize,
          )}
        >
          Ctrl<span className="text-orange">+</span>
          <span className="text-crimson">Hell</span>
        </span>
        {showTagline && (
          <span className="mt-1 font-mono text-[10px] uppercase tracking-[0.2em] text-ink-muted">
            Enter the Hell. Master the Code.
          </span>
        )}
      </div>
    </div>
  );
}
