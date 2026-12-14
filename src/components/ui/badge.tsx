import * as React from "react";
import { cn } from "@/lib/cn";

export type BadgeVariant = "success" | "info" | "warning" | "danger" | "neutral";

const badgeClasses: Record<BadgeVariant, string> = {
  success: "bg-ops-success-bg text-ops-success",
  info: "bg-ops-info-bg text-ops-info",
  warning: "bg-ops-warning-bg text-ops-warning",
  danger: "bg-ops-danger-bg text-ops-danger",
  neutral: "bg-ops-tint-neutral text-ops-text-muted",
};

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

export function Badge({ className, variant = "neutral", children, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium leading-5",
        badgeClasses[variant],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}
