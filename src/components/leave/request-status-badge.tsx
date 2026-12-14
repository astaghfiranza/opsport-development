import type { RequestStatus } from "@prisma/client";
import { cn } from "@/lib/cn";

const STATUS_META: Record<RequestStatus, { label: string; dot: string }> = {
  PENDING: { label: "Pending", dot: "bg-amber-500" },
  APPROVED: { label: "Approved", dot: "bg-ops-success" },
  REJECTED: { label: "Rejected", dot: "bg-ops-danger" },
  CANCELLED: { label: "Cancelled", dot: "bg-slate-400" },
};

/**
 * Subtle status indicator so duration/hours remain the primary visual highlight.
 */
export function RequestStatusBadge({ status }: { status: RequestStatus }) {
  const meta = STATUS_META[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-ops-border/80 bg-ops-bg px-2.5 py-0.5 text-[11px] font-medium text-ops-text-muted"
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", meta.dot)} aria-hidden="true" />
      {meta.label}
    </span>
  );
}
