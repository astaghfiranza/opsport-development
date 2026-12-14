"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowUpRight, CalendarDays, Clock3, Coffee, LogOut, Play, ScanLine } from "lucide-react";
import type { AttendanceRecord } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Banner } from "@/components/ui/banner";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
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
  getShiftProgress,
  type ShiftConfig,
} from "@/lib/attendance";
import { cn } from "@/lib/cn";

interface UserHomeClientProps {
  userName: string;
  jobTitle: string;
  initialData?: TodayPayload;
}

interface TodayPayload {
  todayKey: string;
  todayRecord: AttendanceRecord | null;
  recentRecords: AttendanceRecord[];
  shiftConfig?: ShiftConfig;
}

function getInitials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

function getCurrentWeekDays(now: Date) {
  const start = new Date(now);
  start.setDate(now.getDate() - now.getDay()); // Sunday
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return {
      dayName: d.toLocaleDateString("en-US", { weekday: "short" }),
      dayNumber: d.getDate(),
      isToday:
        d.getFullYear() === now.getFullYear() &&
        d.getMonth() === now.getMonth() &&
        d.getDate() === now.getDate(),
      isSunday: d.getDay() === 0,
    };
  });
}

export function UserHomeClient({ userName, jobTitle, initialData }: UserHomeClientProps) {
  const searchParams = useSearchParams();
  const [data, setData] = React.useState<TodayPayload | null>(initialData ?? null);
  const [loading, setLoading] = React.useState(!initialData);
  const [error, setError] = React.useState<string | null>(null);
  const [actionLoading, setActionLoading] = React.useState<"break" | "clock-out" | null>(null);
  const [confirmClockOut, setConfirmClockOut] = React.useState(false);
  const [feedback, setFeedback] = React.useState<string | null>(
    searchParams.get("clockedIn") === "1"
      ? "Clocked in successfully. Have a productive shift!"
      : null
  );

  const weekDays = React.useMemo(() => getCurrentWeekDays(new Date()), []);

  const loadToday = React.useCallback(async () => {
    setError(null);
    try {
      const res = await fetch("/api/attendance/today", { cache: "no-store" });
      if (!res.ok) {
        throw new Error("Unable to load attendance status.");
      }
      const json = (await res.json()) as TodayPayload;
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load attendance status.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    if (!initialData) {
      void loadToday();
    }
  }, [initialData, loadToday]);

  async function handleBreakToggle() {
    setActionLoading("break");
    setError(null);
    setFeedback(null);
    try {
      const res = await fetch("/api/attendance/break", { method: "POST" });
      const json = (await res.json()) as { record?: AttendanceRecord; error?: string };
      if (!res.ok) {
        throw new Error(json.error ?? "Unable to update break status.");
      }
      setFeedback(
        json.record?.status === "ON_BREAK"
          ? "Break started. Enjoy your rest!"
          : "Welcome back—shift resumed."
      );
      await loadToday();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update break.");
    } finally {
      setActionLoading(null);
    }
  }

  async function handleClockOut() {
    setActionLoading("clock-out");
    setError(null);
    setFeedback(null);
    try {
      const res = await fetch("/api/attendance/clock-out", { method: "POST" });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(json.error ?? "Unable to clock out.");
      }
      setConfirmClockOut(false);
      setFeedback("Clocked out successfully. Have a great rest of your day!");
      await loadToday();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to clock out.");
    } finally {
      setActionLoading(null);
    }
  }

  const today = data?.todayRecord ?? null;

  return (
    <div className="space-y-5">
      {/* Greeting */}
      <div className="flex items-center gap-3.5">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-ops-tint-soft text-sm font-bold text-ops-primary">
          {getInitials(userName)}
        </div>
        <div className="min-w-0">
          <p className="text-xs text-ops-text-muted">Welcome,</p>
          <h1 className="truncate text-lg font-semibold text-ops-text">{userName}</h1>
          <p className="text-xs text-ops-text-muted">{jobTitle}</p>
        </div>
      </div>

      {/* 7-Day Week Strip */}
      <div className="grid grid-cols-7 gap-1.5" aria-label="Current week">
        {weekDays.map((day) => (
          <div
            key={`${day.dayName}-${day.dayNumber}`}
            className={cn(
              "flex flex-col items-center justify-center rounded-2xl py-2.5 text-center transition-colors",
              day.isToday
                ? "bg-ops-primary text-white shadow-sm"
                : "bg-ops-surface/70 text-ops-text"
            )}
          >
            <span
              className={cn(
                "text-[11px] font-medium",
                day.isToday
                  ? "text-white/85"
                  : day.isSunday
                    ? "text-ops-danger"
                    : "text-ops-text-muted"
              )}
            >
              {day.dayName}
            </span>
            <span className="mt-0.5 text-sm font-semibold">{day.dayNumber}</span>
          </div>
        ))}
      </div>

      {feedback && <Banner variant="success">{feedback}</Banner>}

      {error && (
        <Banner variant="error">
          <div className="flex items-center justify-between gap-3">
            <span>{error}</span>
            <Button variant="secondary" size="sm" onClick={() => void loadToday()}>
              Retry
            </Button>
          </div>
        </Banner>
      )}

      {/* Activity Hero Card */}
      {loading ? (
        <Skeleton className="h-48 w-full rounded-[var(--radius-card)]" />
      ) : !today ? (
        <div className="rounded-[var(--radius-card)] bg-ops-accent p-5 text-white shadow-[var(--shadow-card)]">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-white/85">Your current activity is</p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight">Prepare to Work</h2>
              <p className="mt-1 text-xs text-white/85">
                Shift starts at {(data?.shiftConfig ?? DEFAULT_SHIFT_CONFIG).shiftStart}
              </p>
            </div>
            <Link
              href="/app/timesheets"
              aria-label="View timesheets"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-ops-primary hover:bg-white/90 transition-colors"
            >
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <Link href="/app/clock-in" className="mt-5 block">
            <Button
              variant="secondary"
              size="lg"
              className="w-full border-0 bg-white text-ops-text hover:bg-white/95"
            >
              Clock In
              <ScanLine className="h-4 w-4 text-ops-primary" aria-hidden="true" />
            </Button>
          </Link>
        </div>
      ) : today.status === "WORKING" || today.status === "ON_BREAK" ? (
        <ActiveShiftCard
          record={today}
          shiftConfig={data?.shiftConfig ?? DEFAULT_SHIFT_CONFIG}
          actionLoading={actionLoading}
          confirmClockOut={confirmClockOut}
          onRequestClockOut={() => setConfirmClockOut(true)}
          onCancelClockOut={() => setConfirmClockOut(false)}
          onConfirmClockOut={() => void handleClockOut()}
          onBreakToggle={() => void handleBreakToggle()}
        />
      ) : (
        <div className="rounded-[var(--radius-card)] bg-ops-primary p-5 text-white shadow-[var(--shadow-card)]">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-white/80">Today&apos;s shift</p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight">Clocked Out</h2>
              <p className="mt-1 text-xs text-white/85">
                {formatTimeShort(today.clockInAt)}
                {today.clockOutAt ? ` – ${formatTimeShort(today.clockOutAt)}` : ""} ·{" "}
                {formatArrangementLabel(today.workArrangement)}
              </p>
            </div>
            <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-medium">
              {formatDurationMinutes(
                calculateWorkedMinutes({
                  clockInAt: new Date(today.clockInAt),
                  clockOutAt: today.clockOutAt ? new Date(today.clockOutAt) : null,
                  totalBreakMinutes: today.totalBreakMinutes,
                  breakStartedAt: today.breakStartedAt ? new Date(today.breakStartedAt) : null,
                })
              )}{" "}
              worked
            </span>
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div className="grid grid-cols-2 gap-3">
        <Link href="/app/leave?new=1" className="block">
          <Card className="h-full bg-ops-tint-soft/50 border-ops-accent/15 hover:bg-ops-tint-soft/80 transition-colors">
            <CardHeader className="pb-0">
              <CalendarDays className="h-5 w-5 text-ops-primary" aria-hidden="true" />
              <ArrowUpRight className="h-4 w-4 text-ops-text-muted" aria-hidden="true" />
            </CardHeader>
            <CardContent>
              <CardTitle className="text-sm">Leave Request</CardTitle>
              <CardDescription>Request time off</CardDescription>
            </CardContent>
          </Card>
        </Link>

        <Link href="/app/overtime?new=1" className="block">
          <Card className="h-full bg-ops-tint-soft/50 border-ops-accent/15 hover:bg-ops-tint-soft/80 transition-colors">
            <CardHeader className="pb-0">
              <Clock3 className="h-5 w-5 text-ops-primary" aria-hidden="true" />
              <ArrowUpRight className="h-4 w-4 text-ops-text-muted" aria-hidden="true" />
            </CardHeader>
            <CardContent>
              <CardTitle className="text-sm">Overtime Request</CardTitle>
              <CardDescription>Log extra hours</CardDescription>
            </CardContent>
          </Card>
        </Link>
      </div>

      {/* Recent Timesheets */}
      <Card>
        <CardHeader>
          <CardTitle>Timesheets</CardTitle>
          <Link
            href="/app/timesheets"
            className="rounded-full bg-ops-tint-neutral px-3 py-1 text-xs font-medium text-ops-text hover:bg-ops-tint-neutral/80 transition-colors"
          >
            View all
          </Link>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
            </div>
          ) : !data?.recentRecords.length ? (
            <EmptyState
              icon={<Clock3 className="h-5 w-5" />}
              title="No timesheets yet"
              description="Clock in for your first shift to start building your attendance history."
            />
          ) : (
            <ul className="divide-y divide-ops-border/70">
              {data.recentRecords.slice(0, 5).map((rec) => (
                <li key={rec.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ops-tint-soft text-ops-primary">
                      <ArrangementIcon arrangement={rec.workArrangement} className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ops-text">
                        {formatTimeShort(rec.clockInAt)}
                        {rec.clockOutAt ? ` – ${formatTimeShort(rec.clockOutAt)}` : ""}
                      </p>
                      <p className="text-xs text-ops-text-muted truncate">
                        {rec.workDate} · {formatPunctualityLabel(rec.punctuality)} ·{" "}
                        {formatArrangementLabel(rec.workArrangement)}
                      </p>
                    </div>
                  </div>
                  <AttendanceStatusBadge status={rec.status} />
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function ActiveShiftCard({
  record,
  shiftConfig,
  actionLoading,
  confirmClockOut,
  onRequestClockOut,
  onCancelClockOut,
  onConfirmClockOut,
  onBreakToggle,
}: {
  record: AttendanceRecord;
  shiftConfig: ShiftConfig;
  actionLoading: "break" | "clock-out" | null;
  confirmClockOut: boolean;
  onRequestClockOut: () => void;
  onCancelClockOut: () => void;
  onConfirmClockOut: () => void;
  onBreakToggle: () => void;
}) {
  const isBreak = record.status === "ON_BREAK";
  const progress = getShiftProgress(new Date(record.clockInAt), new Date(), shiftConfig);
  const filledBars = Math.round((progress.percent / 100) * 20);

  return (
    <div className="rounded-[var(--radius-card)] bg-ops-primary p-5 text-white shadow-[var(--shadow-card)] space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-white/80">Your current activity is</p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight">
            {isBreak ? "On Break" : "Working"}
          </h2>
          <p className="mt-1 text-xs text-white/80">
            Clocked in at {formatTimeShort(record.clockInAt)} ·{" "}
            {formatArrangementLabel(record.workArrangement)}
          </p>
        </div>
        <span className="rounded-full bg-white/15 px-2.5 py-1 text-xs font-medium">
          {formatPunctualityLabel(record.punctuality)}
        </span>
      </div>

      {/* Segmented progress bar matching Figma */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs text-white/85">
          <span>{progress.remainingLabel}</span>
          <span>{progress.percent}%</span>
        </div>
        <div className="grid grid-cols-20 gap-1" aria-hidden="true">
          {Array.from({ length: 20 }, (_, i) => (
            <span
              key={i}
              className={cn(
                "h-4 rounded-sm transition-colors",
                i < filledBars ? "bg-white" : "bg-white/25"
              )}
            />
          ))}
        </div>
      </div>

      {confirmClockOut ? (
        <div className="rounded-2xl bg-white/15 p-3.5 space-y-2.5">
          <p className="text-xs font-medium text-white">
            End today&apos;s shift and clock out now?
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              className="flex-1 border-0 bg-white text-ops-primary"
              loading={actionLoading === "clock-out"}
              onClick={onConfirmClockOut}
            >
              Confirm Clock Out
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="text-white hover:bg-white/15 hover:text-white"
              disabled={actionLoading !== null}
              onClick={onCancelClockOut}
            >
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2.5">
          <Button
            variant="ghost"
            size="md"
            className="border border-white/40 text-white hover:bg-white/15 hover:text-white"
            loading={actionLoading === "break"}
            disabled={actionLoading === "clock-out"}
            onClick={onBreakToggle}
          >
            {isBreak ? (
              <>
                <Play className="h-4 w-4" aria-hidden="true" />
                Resume Work
              </>
            ) : (
              <>
                <Coffee className="h-4 w-4" aria-hidden="true" />
                Break
              </>
            )}
          </Button>
          <Button
            variant="secondary"
            size="md"
            className="border-0 bg-white text-ops-text hover:bg-white/95"
            disabled={actionLoading !== null}
            onClick={onRequestClockOut}
          >
            <LogOut className="h-4 w-4 text-ops-primary" aria-hidden="true" />
            Clock Out
          </Button>
        </div>
      )}
    </div>
  );
}
