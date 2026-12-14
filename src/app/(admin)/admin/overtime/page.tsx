"use client";

import * as React from "react";
import { Check, Clock3, Download, X } from "lucide-react";
import type { RequestStatus } from "@prisma/client";
import { AdminShell } from "@/components/shell/admin-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Banner } from "@/components/ui/banner";
import { EmptyState } from "@/components/ui/empty-state";
import { HistoryListSkeleton } from "@/components/ui/skeleton-presets";
import { RequestStatusBadge } from "@/components/leave/request-status-badge";
import { formatOvertimeDuration } from "@/lib/overtime";
import { downloadCsvFile } from "@/lib/csv";
import { cn } from "@/lib/cn";

interface AdminOvertimeItem {
  id: string;
  workDate: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  reason: string;
  status: RequestStatus;
  reviewNote: string | null;
  user: {
    id: string;
    name: string;
    email: string;
    department: string;
    jobTitle: string;
  };
  reviewedBy: { name: string } | null;
}

const TABS: Array<{ label: string; value: "PENDING" | "APPROVED" | "REJECTED" | "ALL" }> = [
  { label: "Pending", value: "PENDING" },
  { label: "Approved", value: "APPROVED" },
  { label: "Rejected", value: "REJECTED" },
  { label: "All", value: "ALL" },
];

export default function AdminOvertimePage() {
  const [filter, setFilter] = React.useState<"PENDING" | "APPROVED" | "REJECTED" | "ALL">("PENDING");
  const [requests, setRequests] = React.useState<AdminOvertimeItem[]>([]);
  const [pendingCount, setPendingCount] = React.useState(0);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState<string | null>(null);

  const [rejectingId, setRejectingId] = React.useState<string | null>(null);
  const [rejectNote, setRejectNote] = React.useState("");
  const [processingId, setProcessingId] = React.useState<string | null>(null);

  const loadQueue = React.useCallback(async (statusFilter: string) => {
    setLoading(true);
    setError(null);
    try {
      const qs = statusFilter === "ALL" ? "" : `?status=${statusFilter}`;
      const res = await fetch(`/api/admin/overtime${qs}`, { cache: "no-store" });
      if (!res.ok) throw new Error("Unable to load overtime approval queue.");
      const data = (await res.json()) as {
        requests: AdminOvertimeItem[];
        pendingCount: number;
      };
      setRequests(data.requests);
      setPendingCount(data.pendingCount);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load overtime queue.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadQueue(filter);
  }, [filter, loadQueue]);

  async function handleReview(id: string, action: "APPROVE" | "REJECT") {
    setError(null);
    setFeedback(null);
    setProcessingId(id);

    try {
      const res = await fetch(`/api/admin/overtime/${id}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          reviewNote: action === "REJECT" ? rejectNote : undefined,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Unable to process review.");
        setProcessingId(null);
        return;
      }

      setRejectingId(null);
      setRejectNote("");
      setFeedback(
        action === "APPROVE"
          ? "Overtime request approved."
          : "Overtime request rejected."
      );
      await loadQueue(filter);
    } catch {
      setError("Network error while updating overtime request.");
    } finally {
      setProcessingId(null);
    }
  }

  return (
    <AdminShell
      title="Overtime Approvals"
      subtitle="Review, approve, or reject employee overtime requests"
      lastSyncedLabel={`${pendingCount} pending`}
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter overtime requests">
            {TABS.map((t) => (
              <button
                key={t.value}
                type="button"
                role="tab"
                aria-selected={filter === t.value}
                onClick={() => setFilter(t.value)}
                className={cn(
                  "min-h-[38px] rounded-full px-4 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                  filter === t.value
                    ? "bg-ops-primary text-white"
                    : "bg-ops-tint-neutral/80 text-ops-text-muted hover:text-ops-text"
                )}
              >
                {t.label}
                {t.value === "PENDING" ? ` (${pendingCount})` : ""}
              </button>
            ))}
          </div>

          <Button
            variant="secondary"
            size="sm"
            disabled={requests.length === 0}
            onClick={() =>
              downloadCsvFile(
                `opsport-overtime-${filter.toLowerCase()}.csv`,
                ["Employee", "Department", "Date", "Start", "End", "Duration", "Status", "Reason"],
                requests.map((r) => [
                  r.user.name,
                  r.user.department,
                  r.workDate,
                  r.startTime,
                  r.endTime,
                  formatOvertimeDuration(r.durationMinutes),
                  r.status,
                  r.reason,
                ])
              )
            }
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Export CSV
          </Button>
        </div>

        {feedback && <Banner variant="success">{feedback}</Banner>}

        {error && (
          <Banner variant="error">
            <div className="flex items-center justify-between gap-3">
              <span>{error}</span>
              <Button variant="secondary" size="sm" onClick={() => void loadQueue(filter)}>
                Retry
              </Button>
            </div>
          </Banner>
        )}

        {loading ? (
          <HistoryListSkeleton count={3} />
        ) : requests.length === 0 ? (
          <EmptyState
            icon={<Clock3 className="h-5 w-5" />}
            title={
              filter === "PENDING"
                ? "No pending overtime requests"
                : "No matching overtime requests"
            }
            description="When employees submit overtime requests, they will appear here for review."
          />
        ) : (
          <div className="space-y-3">
            {requests.map((req) => (
              <Card key={req.id}>
                <CardContent className="p-5 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-base font-semibold text-ops-text">
                          {req.user.name}
                        </h2>
                        <RequestStatusBadge status={req.status} />
                      </div>
                      <p className="text-xs text-ops-text-muted">
                        {req.user.jobTitle} · {req.user.department}
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="text-sm font-semibold text-ops-primary">
                        {formatOvertimeDuration(req.durationMinutes)}
                      </p>
                      <p className="text-xs text-ops-text-muted">
                        {req.workDate} · {req.startTime} – {req.endTime}
                      </p>
                    </div>
                  </div>

                  <p className="text-sm text-ops-text bg-ops-bg rounded-xl p-3 border border-ops-border/60">
                    {req.reason}
                  </p>

                  {req.reviewNote && (
                    <p className="text-xs text-ops-danger">
                      Rejection reason: {req.reviewNote}
                    </p>
                  )}

                  {req.status === "PENDING" && (
                    <div className="pt-1">
                      {rejectingId === req.id ? (
                        <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-2">
                          <div className="flex-1">
                            <Input
                              label="Rejection reason"
                              placeholder="Explain why this request is rejected..."
                              value={rejectNote}
                              onChange={(e) => setRejectNote(e.target.value)}
                            />
                          </div>
                          <div className="flex items-center gap-2">
                            <Button
                              variant="danger"
                              size="md"
                              loading={processingId === req.id}
                              onClick={() => void handleReview(req.id, "REJECT")}
                            >
                              Confirm Reject
                            </Button>
                            <Button
                              variant="ghost"
                              size="md"
                              disabled={processingId === req.id}
                              onClick={() => {
                                setRejectingId(null);
                                setRejectNote("");
                              }}
                            >
                              Cancel
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <Button
                            variant="primary"
                            size="sm"
                            loading={processingId === req.id}
                            onClick={() => void handleReview(req.id, "APPROVE")}
                          >
                            <Check className="h-4 w-4" aria-hidden="true" />
                            Approve
                          </Button>
                          <Button
                            variant="secondary"
                            size="sm"
                            disabled={processingId === req.id}
                            onClick={() => {
                              setRejectingId(req.id);
                              setRejectNote("");
                            }}
                          >
                            <X className="h-4 w-4 text-ops-danger" aria-hidden="true" />
                            Reject
                          </Button>
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AdminShell>
  );
}
