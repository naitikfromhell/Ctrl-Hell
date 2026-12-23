import { forwardRef, type ButtonHTMLAttributes } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "outline"
  | "ghost"
  | "danger";
export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-crimson text-white border border-crimson hover:bg-crimson-hover hover:border-crimson-hover shadow-[inset_0_-2px_0_rgba(0,0,0,0.28)]",
  secondary:
    "bg-elevated text-ink border border-orange/45 hover:border-orange hover:text-orange shadow-[inset_0_-2px_0_rgba(0,0,0,0.18)]",
  outline:
    "bg-surface text-ink border border-line-strong hover:border-ink-muted hover:bg-elevated",
  ghost:
    "bg-transparent text-ink-secondary border border-transparent hover:bg-elevated hover:text-ink",
  danger:
    "bg-red-700 text-white border border-red-700 hover:bg-red-600 shadow-[inset_0_-2px_0_rgba(0,0,0,0.25)]",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-xs gap-1.5",
  md: "h-10 px-4 text-sm gap-2",
  lg: "h-11 px-5 text-sm gap-2",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "primary",
      size = "md",
      loading = false,
      disabled,
      children,
      type = "button",
      ...props
    },
    ref,
  ) => {
    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || loading}
        className={cn(
          "inline-flex items-center justify-center rounded-md font-medium transition-all duration-150 active:translate-y-px disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-crimson cursor-pointer",
          VARIANT_CLASSES[variant],
          SIZE_CLASSES[size],
          className,
        )}
        {...props}
      >
        {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
        {children}
      </button>
    );
  },
);

Button.displayName = "Button";
