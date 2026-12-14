"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Briefcase,
  CalendarDays,
  Droplets,
  HeartPulse,
  Paperclip,
  Plus,
  X,
} from "lucide-react";
import type { LeaveType, RequestStatus } from "@prisma/client";
import { BackButton } from "@/components/ui/back-button";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import { Banner } from "@/components/ui/banner";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { RequestStatusBadge } from "@/components/leave/request-status-badge";
import { calculateLeaveDays, LEAVE_TYPE_META } from "@/lib/leave";
import { cn } from "@/lib/cn";

interface EnrichedBalance {
  id: string;
  leaveType: LeaveType;
  totalQuota: number;
  usedQuota: number;
  pendingDays: number;
  availableQuota: number;
}

interface LeaveRequestItem {
  id: string;
  leaveType: LeaveType;
  startDate: string;
  endDate: string;
  isHalfDay: boolean;
  daysCount: number;
  reason: string;
  attachmentName: string | null;
  status: RequestStatus;
  reviewNote: string | null;
  reviewedBy: { name: string } | null;
  createdAt: string;
}

const LEAVE_ICONS: Record<LeaveType, React.ComponentType<{ className?: string }>> = {
  ANNUAL: CalendarDays,
  SICK: HeartPulse,
  COMPENSATORY: Briefcase,
  MENSTRUAL: Droplets,
  UNPAID: CalendarDays,
};

function todayInputDate(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function UserLeaveContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const openedFromQuery = searchParams.get("new") === "1";
  const [showForm, setShowForm] = React.useState(openedFromQuery);

  const [balances, setBalances] = React.useState<EnrichedBalance[]>([]);
  const [requests, setRequests] = React.useState<LeaveRequestItem[]>([]);
  const [holidayDates, setHolidayDates] = React.useState<Set<string>>(() => new Set());
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [selectedType, setSelectedType] = React.useState<LeaveType>("ANNUAL");
  const [showMoreTypes, setShowMoreTypes] = React.useState(false);
  const [startDate, setStartDate] = React.useState(todayInputDate);
  const [endDate, setEndDate] = React.useState(todayInputDate);
  const [isHalfDay, setIsHalfDay] = React.useState(false);
  const [reason, setReason] = React.useState("");
  const [attachmentName, setAttachmentName] = React.useState<string | null>(null);
  const [attachmentDataUrl, setAttachmentDataUrl] = React.useState<string | null>(null);

  const [submitting, setSubmitting] = React.useState(false);
  const [cancellingId, setCancellingId] = React.useState<string | null>(null);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState<string | null>(null);

  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  const loadLeaveData = React.useCallback(async () => {
    setError(null);
    try {
      const [leaveRes, holidaysRes] = await Promise.all([
        fetch("/api/leave", { cache: "no-store" }),
        fetch("/api/holidays", { cache: "no-store" }),
      ]);
      if (!leaveRes.ok) throw new Error("Unable to load leave balances and history.");
      const data = (await leaveRes.json()) as {
        balances: EnrichedBalance[];
        requests: LeaveRequestItem[];
      };
      setBalances(data.balances);
      setRequests(data.requests);
      if (holidaysRes.ok) {
        const hData = (await holidaysRes.json()) as { holidays: Array<{ date: string }> };
        setHolidayDates(new Set(hData.holidays.map((h) => h.date)));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load leave data.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadLeaveData();
  }, [loadLeaveData]);

  const balanceMap = React.useMemo(() => {
    const map = new Map<LeaveType, EnrichedBalance>();
    for (const b of balances) map.set(b.leaveType, b);
    return map;
  }, [balances]);

  const calculatedDays = React.useMemo(
    () => calculateLeaveDays(startDate, endDate, isHalfDay, holidayDates),
    [startDate, endDate, isHalfDay, holidayDates]
  );

  function handleStartDateChange(val: string) {
    setStartDate(val);
    if (val > endDate) setEndDate(val);
    if (isHalfDay && val !== endDate) setEndDate(val);
  }

  function handleEndDateChange(val: string) {
    setEndDate(val);
    if (val !== startDate && isHalfDay) setIsHalfDay(false);
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1_000_000) {
      setFormError("Supporting file must be 1 MB or smaller.");
      return;
    }
    setFormError(null);
    const reader = new FileReader();
    reader.onload = () => {
      setAttachmentName(file.name);
      setAttachmentDataUrl(typeof reader.result === "string" ? reader.result : null);
    };
    reader.readAsDataURL(file);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setFeedback(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/leave", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          leaveType: selectedType,
          startDate,
          endDate,
          isHalfDay,
          reason,
          attachmentName,
          attachmentDataUrl,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFormError(data.error ?? "Unable to submit leave request.");
        setSubmitting(false);
        return;
      }

      setReason("");
      setAttachmentName(null);
      setAttachmentDataUrl(null);
      setIsHalfDay(false);
      setShowForm(false);
      setFeedback("Leave request submitted and sent for Admin/HR approval.");
      await loadLeaveData();
    } catch {
      setFormError("Network error while submitting leave request.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCancel(id: string) {
    setCancellingId(id);
    setFormError(null);
    setFeedback(null);
    try {
      const res = await fetch(`/api/leave/${id}/cancel`, { method: "POST" });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFormError(data.error ?? "Unable to cancel request.");
        return;
      }
      setFeedback("Leave request cancelled.");
      await loadLeaveData();
    } catch {
      setFormError("Network error while cancelling request.");
    } finally {
      setCancellingId(null);
    }
  }

  const visibleTypes = Object.values(LEAVE_TYPE_META).filter(
    (m) => m.isPrimary || showMoreTypes
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {showForm && (
            <BackButton
              onClick={() => (openedFromQuery ? router.back() : setShowForm(false))}
            />
          )}
          <div>
            <h1 className="text-xl font-semibold text-ops-text">
              {showForm ? "Leave Request" : "Leave"}
            </h1>
            <p className="text-xs text-ops-text-muted">
              {showForm
                ? "Select leave type, dates, and explain your request."
                : "Your leave balances, requests, and approval status."}
            </p>
          </div>
        </div>

        {!showForm && (
          <Button variant="primary" size="sm" onClick={() => setShowForm(true)}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            New Request
          </Button>
        )}
      </div>

      {feedback && <Banner variant="success">{feedback}</Banner>}
      {error && (
        <Banner variant="error">
          <div className="flex items-center justify-between gap-3">
            <span>{error}</span>
            <Button variant="secondary" size="sm" onClick={() => void loadLeaveData()}>
              Retry
            </Button>
          </div>
        </Banner>
      )}

      {/* Summary Balances Dashboard */}
      {!showForm && (
        <div className="grid grid-cols-2 gap-3">
          {loading ? (
            <>
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-24 w-full" />
            </>
          ) : (
            Object.values(LEAVE_TYPE_META)
              .filter((m) => m.isPrimary)
              .map((meta) => {
                const Icon = LEAVE_ICONS[meta.type];
                const bal = balanceMap.get(meta.type);
                return (
                  <Card key={meta.type}>
                    <CardContent className="flex items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <p className="text-xs text-ops-text-muted">{meta.label}</p>
                        <p className="text-2xl font-bold text-ops-primary">
                          {bal?.availableQuota ?? 0}
                          <span className="text-xs font-normal text-ops-text-muted">
                            {" "}
                            / {bal?.totalQuota ?? 0}d
                          </span>
                        </p>
                      </div>
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-ops-tint-soft text-ops-primary">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </div>
                    </CardContent>
                  </Card>
                );
              })
          )}
        </div>
      )}

      {/* Request Form (shown on ?new=1 or button click) */}
      {showForm && (
        <form onSubmit={handleSubmit} className="space-y-5">
          {formError && <Banner variant="error">{formError}</Banner>}

          <div className="space-y-2.5">
            <span className="block text-sm font-medium text-ops-text">Leave Type</span>
            <div className="space-y-2.5" role="radiogroup" aria-label="Leave Type">
              {visibleTypes.map((meta) => {
                const Icon = LEAVE_ICONS[meta.type];
                const bal = balanceMap.get(meta.type);
                const selected = selectedType === meta.type;
                return (
                  <button
                    key={meta.type}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setSelectedType(meta.type)}
                    className={cn(
                      "flex w-full items-center justify-between gap-3 rounded-2xl border p-4 text-left transition-colors cursor-pointer",
                      selected
                        ? "border-ops-accent bg-ops-tint-soft/70 shadow-sm"
                        : "border-ops-border bg-ops-surface hover:border-ops-accent/50"
                    )}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div
                        className={cn(
                          "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                          selected
                            ? "bg-ops-tint-neutral text-ops-primary"
                            : "bg-ops-tint-neutral/70 text-ops-text-muted"
                        )}
                      >
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <p
                          className={cn(
                            "text-sm font-semibold",
                            selected ? "text-ops-primary" : "text-ops-text"
                          )}
                        >
                          {meta.label}
                        </p>
                        <p className="text-xs text-ops-text-muted truncate">{meta.description}</p>
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <p className="text-[11px] text-ops-text-muted">
                        {meta.tracksQuota ? "Available" : "Limit"}
                      </p>
                      <p
                        className={cn(
                          "text-base font-bold",
                          selected ? "text-ops-primary" : "text-ops-text"
                        )}
                      >
                        {meta.tracksQuota ? (bal?.availableQuota ?? 0) : "No cap"}
                      </p>
                    </div>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setShowMoreTypes((v) => !v)}
                className="rounded-full bg-ops-tint-neutral px-4 py-1.5 text-xs font-medium text-ops-text hover:bg-ops-tint-neutral/80 transition-colors cursor-pointer"
              >
                {showMoreTypes ? "Show fewer" : "More"}
              </button>
            </div>
          </div>

          <Card>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="Start Date"
                  type="date"
                  required
                  value={startDate}
                  onChange={(e) => handleStartDateChange(e.target.value)}
                />
                <Input
                  label="End Date"
                  type="date"
                  required
                  min={startDate}
                  value={endDate}
                  onChange={(e) => handleEndDateChange(e.target.value)}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-ops-text cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isHalfDay}
                    disabled={startDate !== endDate}
                    onChange={(e) => setIsHalfDay(e.target.checked)}
                    className="h-4 w-4 rounded border-ops-border accent-ops-primary disabled:opacity-40"
                  />
                  Half-day leave (single weekday only)
                </label>

                <span className="rounded-full bg-ops-tint-soft px-3 py-1 text-xs font-semibold text-ops-primary">
                  {calculatedDays} {calculatedDays === 1 ? "working day" : "working days"}
                </span>
              </div>
            </CardContent>
          </Card>

          <div className="space-y-1.5">
            <span className="block text-sm font-medium text-ops-text">Supporting files</span>
            <div className="flex items-center gap-2">
              <div className="flex min-h-[44px] flex-1 items-center gap-2 rounded-full border border-ops-border bg-ops-surface px-4 text-sm text-ops-text-muted">
                <Paperclip className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">
                  {attachmentName ?? "Add supporting files (optional, max 1 MB)"}
                </span>
                {attachmentName && (
                  <button
                    type="button"
                    aria-label="Remove attachment"
                    onClick={() => {
                      setAttachmentName(null);
                      setAttachmentDataUrl(null);
                      if (fileInputRef.current) fileInputRef.current.value = "";
                    }}
                    className="ml-auto text-ops-text-muted hover:text-ops-text cursor-pointer"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.png,.jpg,.jpeg"
                onChange={handleFileChange}
                className="hidden"
              />
              <Button
                type="button"
                variant="soft"
                onClick={() => fileInputRef.current?.click()}
              >
                Browse
              </Button>
            </div>
          </div>

          <Textarea
            label="Additional Notes"
            required
            placeholder="Explain the reason for your request..."
            maxLength={600}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />

          <Button type="submit" size="lg" className="w-full" loading={submitting}>
            Request Leave
          </Button>
        </form>
      )}

      {/* Leave History (hidden when filling request form) */}
      {!showForm && (
        <Card>
          <CardHeader>
            <CardTitle>My Leave History</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-3">
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
              </div>
            ) : requests.length === 0 ? (
              <EmptyState
                icon={<CalendarDays className="h-5 w-5" />}
                title="No leave requests yet"
                description="Submitted leave requests and their approval status will appear here."
              />
            ) : (
              <ul className="divide-y divide-ops-border/70">
                {requests.map((req) => {
                  const Icon = LEAVE_ICONS[req.leaveType];
                  return (
                    <li key={req.id} className="py-4 first:pt-0 last:pb-0 space-y-2.5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ops-tint-soft text-ops-primary mt-0.5">
                            <Icon className="h-5 w-5" aria-hidden="true" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-lg font-bold text-ops-primary leading-tight">
                              {req.daysCount} {req.daysCount === 1 ? "day" : "days"}
                            </p>
                            <p className="text-sm font-semibold text-ops-text">
                              {LEAVE_TYPE_META[req.leaveType].label}
                            </p>
                            <p className="text-xs text-ops-text-muted">
                              {req.startDate === req.endDate
                                ? req.startDate
                                : `${req.startDate} → ${req.endDate}`}
                              {req.isHalfDay ? " · Half day" : ""}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <RequestStatusBadge status={req.status} />
                          {req.status === "PENDING" && (
                            <Button
                              variant="ghost"
                              size="sm"
                              loading={cancellingId === req.id}
                              onClick={() => void handleCancel(req.id)}
                            >
                              Cancel
                            </Button>
                          )}
                        </div>
                      </div>

                      <div className="rounded-xl border border-ops-border/60 bg-ops-bg p-3 text-xs text-ops-text">
                        {req.reason}
                      </div>

                      {req.reviewNote && (
                        <p className="text-xs text-ops-danger">
                          Reviewer note{req.reviewedBy ? ` (${req.reviewedBy.name})` : ""}:{" "}
                          {req.reviewNote}
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default function UserLeavePage() {
  return (
    <React.Suspense fallback={<Skeleton className="h-64 w-full" />}>
      <UserLeaveContent />
    </React.Suspense>
  );
}
