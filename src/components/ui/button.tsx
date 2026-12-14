import * as React from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/cn";

export type ButtonVariant = "primary" | "secondary" | "soft" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-ops-primary text-white hover:bg-ops-primary-hover shadow-sm disabled:opacity-50",
  secondary:
    "bg-ops-surface text-ops-text border border-ops-border hover:bg-ops-tint-neutral/60 disabled:opacity-50",
  soft:
    "bg-ops-tint-soft text-ops-primary hover:bg-ops-tint-soft/80 disabled:opacity-50",
  ghost:
    "bg-transparent text-ops-text-muted hover:bg-ops-tint-neutral hover:text-ops-text disabled:opacity-50",
  danger:
    "bg-ops-danger text-white hover:opacity-90 disabled:opacity-50",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "min-h-[36px] px-3.5 py-1.5 text-xs font-medium",
  md: "min-h-[44px] px-5 py-2.5 text-sm font-medium",
  lg: "min-h-[48px] px-6 py-3 text-base font-semibold",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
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
    ref
  ) => {
    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        className={cn(
          "inline-flex items-center justify-center gap-2 rounded-full transition-[transform,background-color,border-color,opacity] duration-150 active:scale-[0.98] disabled:active:scale-100 cursor-pointer disabled:cursor-not-allowed",
          variantClasses[variant],
          sizeClasses[size],
          className
        )}
        {...props}
      >
        {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
        {children}
      </button>
    );
  }
);

Button.displayName = "Button";
