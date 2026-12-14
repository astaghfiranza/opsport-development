"use client";

import * as React from "react";
import { BarChart3 } from "lucide-react";
import type { AttendanceRecord, AttendanceStatus } from "@prisma/client";
import { Card, CardContent } from "@/components/ui/card";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { HistoryListSkeleton } from "@/components/ui/skeleton-presets";
import {
  ArrangementIcon,
  AttendanceStatusBadge,
  formatArrangementLabel,
  formatPunctualityLabel,
} from "@/components/attendance/attendance-status-badge";
import {
  calculateWorkedMinutes,
  DEFAULT_SHIFT_CONFIG,
  formatDurationMinutes,
  formatTimeShort,
  getShiftTargetMinutes,
  type ShiftConfig,
} from "@/lib/attendance";
import { cn } from "@/lib/cn";

const FILTERS: Array<{ label: string; value: "ALL" | AttendanceStatus }> = [
  { label: "All", value: "ALL" },
  { label: "Finished", value: "FINISHED" },
  { label: "Active", value: "WORKING" },
  { label: "Incomplete", value: "INCOMPLETE" },
];

function currentMonthInput(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

export default function UserTimesheetsPage() {
  const [filter, setFilter] = React.useState<"ALL" | AttendanceStatus>("ALL");
  const [month, setMonth] = React.useState<string>(currentMonthInput);
  const [records, setRecords] = React.useState<AttendanceRecord[]>([]);
  const [shiftConfig, setShiftConfig] = React.useState<ShiftConfig>(DEFAULT_SHIFT_CONFIG);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const loadRecords = React.useCallback(
    async (statusFilter: "ALL" | AttendanceStatus, monthFilter: string) => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams();
        if (statusFilter !== "ALL") params.set("status", statusFilter);
        if (monthFilter) params.set("month", monthFilter);
        const qs = params.toString();
        const res = await fetch(`/api/attendance${qs ? `?${qs}` : ""}`, {
          cache: "no-store",
        });
        if (!res.ok) throw new Error("Unable to load timesheets.");
        const data = (await res.json()) as {
          records: AttendanceRecord[];
          shiftConfig?: ShiftConfig;
        };
        setRecords(data.records);
        if (data.shiftConfig) setShiftConfig(data.shiftConfig);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unable to load timesheets.");
      } finally {
        setLoading(false);
      }
    },
    []
  );

  React.useEffect(() => {
    void loadRecords(filter, month);
  }, [filter, month, loadRecords]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold text-ops-text">Timesheets</h1>
        <p className="text-xs text-ops-text-muted">Your attendance history and worked hours.</p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter timesheets">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              role="tab"
              aria-selected={filter === f.value}
              onClick={() => setFilter(f.value)}
              className={cn(
                "min-h-[36px] rounded-full px-4 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                filter === f.value
                  ? "bg-ops-primary text-white"
                  : "bg-ops-tint-neutral/80 text-ops-text-muted hover:text-ops-text"
              )}
            >
              {f.label}
            </button>
          ))}
        </div>

        <input
          type="month"
          aria-label="Filter by month"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
          className="min-h-[36px] rounded-full border border-ops-border bg-ops-surface px-3 text-xs text-ops-text"
        />
      </div>

      {error && (
        <Banner variant="error">
          <div className="flex items-center justify-between gap-3">
            <span>{error}</span>
            <Button variant="secondary" size="sm" onClick={() => void loadRecords(filter, month)}>
              Retry
            </Button>
          </div>
        </Banner>
      )}

      {loading ? (
        <HistoryListSkeleton count={3} />
      ) : records.length === 0 ? (
        <EmptyState
          icon={<BarChart3 className="h-5 w-5" />}
          title="No matching timesheets"
          description="Try another filter or clock in from the Home tab to record a shift."
        />
      ) : (
        <div className="space-y-3">
          {records.map((rec) => {
            const workedMins = calculateWorkedMinutes({
              clockInAt: new Date(rec.clockInAt),
              clockOutAt: rec.clockOutAt ? new Date(rec.clockOutAt) : null,
              totalBreakMinutes: rec.totalBreakMinutes,
              breakStartedAt: rec.breakStartedAt ? new Date(rec.breakStartedAt) : null,
            });
            const targetMins = getShiftTargetMinutes(shiftConfig);
            const workedPercent = Math.round((workedMins / targetMins) * 100);
            return (
              <Card key={rec.id}>
                <CardContent className="p-5 space-y-3">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3.5 min-w-0">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ops-tint-soft text-ops-primary">
                        <ArrangementIcon arrangement={rec.workArrangement} className="h-5 w-5" />
                      </div>
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex items-baseline gap-2">
                          <p className="text-lg font-bold text-ops-primary">
                            {formatDurationMinutes(workedMins)}
                          </p>
                          <span className="text-xs font-semibold text-ops-text-muted">
                            {workedPercent}% of shift
                          </span>
                        </div>
                        <p className="text-xs font-medium text-ops-text">
                          {formatTimeShort(rec.clockInAt)}
                          {rec.clockOutAt ? ` – ${formatTimeShort(rec.clockOutAt)}` : ""} · {rec.workDate}
                        </p>
                        <p className="text-xs text-ops-text-muted">
                          {formatPunctualityLabel(rec.punctuality)} ·{" "}
                          {formatArrangementLabel(rec.workArrangement)}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0">
                      <AttendanceStatusBadge status={rec.status} />
                    </span>
                  </div>

                  {rec.notes && (
                    <div className="rounded-xl border border-ops-border/60 bg-ops-bg p-3 text-xs text-ops-text">
                      {rec.notes}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
