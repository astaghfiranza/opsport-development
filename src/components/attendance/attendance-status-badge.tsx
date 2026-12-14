import { Building2, Laptop, MapPin, Plane } from "lucide-react";
import type { AttendanceStatus, Punctuality, WorkArrangement } from "@prisma/client";
import { cn } from "@/lib/cn";

const ATTENDANCE_STATUS_META: Record<AttendanceStatus, { label: string; dot: string }> = {
  WORKING: { label: "Active", dot: "bg-ops-success" },
  ON_BREAK: { label: "On Break", dot: "bg-amber-500" },
  FINISHED: { label: "Finished", dot: "bg-ops-accent" },
  INCOMPLETE: { label: "Incomplete", dot: "bg-ops-danger" },
};

/**
 * Unified subtle status indicator matching RequestStatusBadge across the design system.
 */
export function AttendanceStatusBadge({ status }: { status: AttendanceStatus }) {
  const meta = ATTENDANCE_STATUS_META[status];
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

export function ArrangementIcon({
  arrangement,
  className = "h-4 w-4",
}: {
  arrangement: WorkArrangement;
  className?: string;
}) {
  switch (arrangement) {
    case "OFFICE":
      return <Building2 className={className} aria-hidden="true" />;
    case "REMOTE":
      return <Laptop className={className} aria-hidden="true" />;
    case "BUSINESS_TRIP":
      return <Plane className={className} aria-hidden="true" />;
    case "FIELD":
      return <MapPin className={className} aria-hidden="true" />;
  }
}

export function formatArrangementLabel(arrangement: WorkArrangement): string {
  switch (arrangement) {
    case "OFFICE":
      return "Office";
    case "REMOTE":
      return "Remote";
    case "BUSINESS_TRIP":
      return "Business Trip";
    case "FIELD":
      return "Field";
  }
}

export function formatPunctualityLabel(punctuality: Punctuality): string {
  return punctuality === "ON_TIME" ? "On Time" : "Late";
}
