"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Clock3, Plus } from "lucide-react";
import type { RequestStatus } from "@prisma/client";
import { BackButton } from "@/components/ui/back-button";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import { Banner } from "@/components/ui/banner";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { RequestStatusBadge } from "@/components/leave/request-status-badge";
import { calculateOvertimeMinutes, formatOvertimeDuration } from "@/lib/overtime";

interface OvertimeItem {
  id: string;
  workDate: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  reason: string;
  status: RequestStatus;
  reviewNote: string | null;
  reviewedBy: { name: string } | null;
}

function todayDateInput(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function UserOvertimeContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const openedFromQuery = searchParams.get("new") === "1";
  const [showForm, setShowForm] = React.useState(openedFromQuery);

  const [requests, setRequests] = React.useState<OvertimeItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [workDate, setWorkDate] = React.useState(todayDateInput);
  const [startTime, setStartTime] = React.useState("17:30");
  const [endTime, setEndTime] = React.useState("19:30");
  const [reason, setReason] = React.useState("");

  const [submitting, setSubmitting] = React.useState(false);
  const [cancellingId, setCancellingId] = React.useState<string | null>(null);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState<string | null>(null);

  const durationMinutes = React.useMemo(
    () => calculateOvertimeMinutes(startTime, endTime),
    [startTime, endTime]
  );

  const loadHistory = React.useCallback(async () => {
    setError(null);
    try {
      const res = await fetch("/api/overtime", { cache: "no-store" });
      if (!res.ok) throw new Error("Unable to load overtime requests.");
      const data = (await res.json()) as { requests: OvertimeItem[] };
      setRequests(data.requests);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load overtime requests.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  const approvedMinutes = React.useMemo(
    () =>
      requests
        .filter((r) => r.status === "APPROVED")
        .reduce((sum, r) => sum + r.durationMinutes, 0),
    [requests]
  );
  const pendingCount = React.useMemo(
    () => requests.filter((r) => r.status === "PENDING").length,
    [requests]
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setFeedback(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/overtime", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workDate, startTime, endTime, reason }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFormError(data.error ?? "Unable to submit overtime request.");
        setSubmitting(false);
        return;
      }

      setReason("");
      setShowForm(false);
      setFeedback("Overtime request submitted and sent for Admin/HR approval.");
      await loadHistory();
    } catch {
      setFormError("Network error while submitting overtime request.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCancel(id: string) {
    setCancellingId(id);
    setFormError(null);
    setFeedback(null);
    try {
      const res = await fetch(`/api/overtime/${id}/cancel`, { method: "POST" });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFormError(data.error ?? "Unable to cancel overtime request.");
        return;
      }
      setFeedback("Overtime request cancelled.");
      await loadHistory();
    } catch {
      setFormError("Network error while cancelling overtime request.");
    } finally {
      setCancellingId(null);
    }
  }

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
              {showForm ? "Overtime Request" : "Overtime"}
            </h1>
            <p className="text-xs text-ops-text-muted">
              {showForm
                ? "Log extra hours (0.5h–8h) and describe completed work."
                : "Summary of logged overtime hours and approval status."}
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
            <Button variant="secondary" size="sm" onClick={() => void loadHistory()}>
              Retry
            </Button>
          </div>
        </Banner>
      )}

      {/* Summary Dashboard */}
      {!showForm && (
        <div className="grid grid-cols-2 gap-3">
          <Card>
            <CardContent className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <p className="text-xs text-ops-text-muted">Approved Overtime</p>
                <p className="text-2xl font-bold text-ops-primary">
                  {formatOvertimeDuration(approvedMinutes)}
                </p>
              </div>
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-ops-tint-soft text-ops-primary">
                <Clock3 className="h-4 w-4" aria-hidden="true" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <p className="text-xs text-ops-text-muted">Pending Requests</p>
                <p className="text-2xl font-bold text-ops-text">{pendingCount}</p>
              </div>
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-ops-tint-neutral text-ops-text-muted">
                <Clock3 className="h-4 w-4" aria-hidden="true" />
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Request Form (shown on ?new=1 or button click) */}
      {showForm && (
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && <Banner variant="error">{formError}</Banner>}

          <Card>
            <CardContent className="space-y-3">
              <Input
                label="Date"
                type="date"
                required
                value={workDate}
                onChange={(e) => setWorkDate(e.target.value)}
              />

              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Start Time"
                  type="time"
                  required
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                />
                <Input
                  label="End Time"
                  type="time"
                  required
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                />
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-xs text-ops-text-muted">Allowed range: 30m – 8h</span>
                <span
                  className={
                    durationMinutes
                      ? "rounded-full bg-ops-tint-soft px-3 py-1 text-xs font-semibold text-ops-primary"
                      : "rounded-full bg-ops-danger-bg px-3 py-1 text-xs font-semibold text-ops-danger"
                  }
                >
                  {durationMinutes ? formatOvertimeDuration(durationMinutes) : "Invalid time range"}
                </span>
              </div>
            </CardContent>
          </Card>

          <Textarea
            label="Work Summary / Reason"
            required
            placeholder="Explain the work completed during overtime..."
            maxLength={600}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />

          <Button
            type="submit"
            size="lg"
            className="w-full"
            loading={submitting}
            disabled={!durationMinutes}
          >
            Request Overtime
          </Button>
        </form>
      )}

      {/* Overtime History (hidden when filling request form) */}
      {!showForm && (
        <Card>
          <CardHeader>
            <CardTitle>My Overtime History</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-3">
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
              </div>
            ) : requests.length === 0 ? (
              <EmptyState
                icon={<Clock3 className="h-5 w-5" />}
                title="No overtime requests yet"
                description="Submitted overtime requests and their approval status will appear here."
              />
            ) : (
              <ul className="divide-y divide-ops-border/70">
                {requests.map((req) => (
                  <li key={req.id} className="py-4 first:pt-0 last:pb-0 space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ops-tint-soft text-ops-primary mt-0.5">
                          <Clock3 className="h-5 w-5" aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xl font-bold text-ops-primary leading-tight">
                            {formatOvertimeDuration(req.durationMinutes)}
                          </p>
                          <p className="text-xs font-medium text-ops-text">
                            {req.workDate} · {req.startTime} – {req.endTime}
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
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default function UserOvertimePage() {
  return (
    <React.Suspense fallback={<Skeleton className="h-64 w-full" />}>
      <UserOvertimeContent />
    </React.Suspense>
  );
}
