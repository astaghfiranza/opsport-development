import * as React from "react";
import { AlertCircle, CheckCircle2, Info, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/cn";

export type BannerVariant = "info" | "success" | "warning" | "error";

const bannerStyles: Record<BannerVariant, { wrapper: string; Icon: React.ComponentType<{ className?: string }> }> = {
  info: {
    wrapper: "bg-ops-accent text-white",
    Icon: Info,
  },
  success: {
    wrapper: "bg-ops-success-bg text-ops-success border border-ops-success/20",
    Icon: CheckCircle2,
  },
  warning: {
    wrapper: "bg-ops-warning-bg text-ops-warning border border-ops-warning/20",
    Icon: AlertTriangle,
  },
  error: {
    wrapper: "bg-ops-danger-bg text-ops-danger border border-ops-danger/20",
    Icon: AlertCircle,
  },
};

export interface BannerProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: BannerVariant;
  title?: string;
}

export function Banner({ variant = "info", title, className, children, ...props }: BannerProps) {
  const { wrapper, Icon } = bannerStyles[variant];
  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      className={cn(
        "ops-banner-enter flex items-start gap-3 rounded-2xl px-4 py-3 text-sm",
        wrapper,
        className
      )}
      {...props}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        {title && <p className="font-semibold">{title}</p>}
        <div className={title ? "mt-0.5 opacity-95" : undefined}>{children}</div>
      </div>
    </div>
  );
}
