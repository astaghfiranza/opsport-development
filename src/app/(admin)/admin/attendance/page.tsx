"use client";

import * as React from "react";
import { BarChart3, Download, Search, Wrench } from "lucide-react";
import type { AttendanceStatus, Punctuality, WorkArrangement } from "@prisma/client";
import { AdminShell } from "@/components/shell/admin-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Banner } from "@/components/ui/banner";
import { EmptyState } from "@/components/ui/empty-state";
import { TableSkeleton } from "@/components/ui/skeleton-presets";
import {
  AttendanceStatusBadge,
  formatArrangementLabel,
  formatPunctualityLabel,
} from "@/components/attendance/attendance-status-badge";
import {
  calculateWorkedMinutes,
  formatDurationMinutes,
  formatTimeShort,
} from "@/lib/attendance";
import { downloadCsvFile } from "@/lib/csv";

interface AdminAttendanceItem {
  id: string;
  workDate: string;
  clockInAt: string;
  clockOutAt: string | null;
  status: AttendanceStatus;
  punctuality: Punctuality;
  workArrangement: WorkArrangement;
  notes: string | null;
  totalBreakMinutes: number;
  breakStartedAt: string | null;
  user: {
    id: string;
    name: string;
    email: string;
    department: string;
    jobTitle: string;
  };
}

export default function AdminAttendancePage() {
  const [query, setQuery] = React.useState("");
  const [dateFilter, setDateFilter] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<string>("");
  const [arrangementFilter, setArrangementFilter] = React.useState<string>("");

  const [records, setRecords] = React.useState<AdminAttendanceItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState<string | null>(null);

  const [resolvingId, setResolvingId] = React.useState<string | null>(null);
  const [resolveTime, setResolveTime] = React.useState("17:00");
  const [resolveNote, setResolveNote] = React.useState("");
  const [resolveLoading, setResolveLoading] = React.useState(false);

  const loadLogs = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (query.trim()) params.set("q", query.trim());
      if (dateFilter) params.set("date", dateFilter);
      if (statusFilter) params.set("status", statusFilter);
      if (arrangementFilter) params.set("arrangement", arrangementFilter);

      const qs = params.toString();
      const res = await fetch(`/api/admin/attendance${qs ? `?${qs}` : ""}`, {
        cache: "no-store",
      });
      if (!res.ok) throw new Error("Unable to load attendance logs.");
      const data = (await res.json()) as { records: AdminAttendanceItem[] };
      setRecords(data.records);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load attendance logs.");
    } finally {
      setLoading(false);
    }
  }, [query, dateFilter, statusFilter, arrangementFilter]);

  React.useEffect(() => {
    void loadLogs();
  }, [loadLogs]);

  async function handleResolve(id: string) {
    setError(null);
    setFeedback(null);
    setResolveLoading(true);
    try {
      const res = await fetch(`/api/admin/attendance/${id}/resolve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clockOutTime: resolveTime, note: resolveNote }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Unable to resolve attendance record.");
        setResolveLoading(false);
        return;
      }
      setResolvingId(null);
      setResolveNote("");
      setFeedback("Incomplete attendance record resolved and marked Finished.");
      await loadLogs();
    } catch {
      setError("Network error while resolving attendance record.");
    } finally {
      setResolveLoading(false);
    }
  }

  function handleExportCsv() {
    downloadCsvFile(
      `opsport-attendance-${new Date().toISOString().slice(0, 10)}.csv`,
      ["Employee", "Email", "Department", "Date", "Clock In", "Clock Out", "Worked", "Arrangement", "Punctuality", "Status"],
      records.map((rec) => {
        const workedMins = calculateWorkedMinutes({
          clockInAt: new Date(rec.clockInAt),
          clockOutAt: rec.clockOutAt ? new Date(rec.clockOutAt) : null,
          totalBreakMinutes: rec.totalBreakMinutes,
          breakStartedAt: rec.breakStartedAt ? new Date(rec.breakStartedAt) : null,
        });
        return [
          rec.user.name,
          rec.user.email,
          rec.user.department,
          rec.workDate,
          formatTimeShort(rec.clockInAt),
          rec.clockOutAt ? formatTimeShort(rec.clockOutAt) : "",
          formatDurationMinutes(workedMins),
          formatArrangementLabel(rec.workArrangement),
          formatPunctualityLabel(rec.punctuality),
          rec.status,
        ];
      })
    );
  }

  return (
    <AdminShell
      title="Attendance Monitoring"
      subtitle="Company-wide daily and weekly attendance logs"
      lastSyncedLabel={`${records.length} record(s)`}
    >
      <div className="space-y-5">
        <Card>
          <CardContent className="p-4 space-y-3">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Input
                label="Search Employee"
                placeholder="Name, email, or department..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />

              <Input
                label="Date"
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
              />

              <div className="flex flex-col gap-1.5">
                <label htmlFor="status-filter" className="text-sm font-medium text-ops-text">
                  Status
                </label>
                <select
                  id="status-filter"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="min-h-[44px] rounded-xl border border-ops-border bg-ops-surface px-3 text-sm text-ops-text"
                >
                  <option value="">All Statuses</option>
                  <option value="WORKING">Active</option>
                  <option value="ON_BREAK">On Break</option>
                  <option value="FINISHED">Finished</option>
                  <option value="INCOMPLETE">Incomplete</option>
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="arr-filter" className="text-sm font-medium text-ops-text">
                  Arrangement
                </label>
                <select
                  id="arr-filter"
                  value={arrangementFilter}
                  onChange={(e) => setArrangementFilter(e.target.value)}
                  className="min-h-[44px] rounded-xl border border-ops-border bg-ops-surface px-3 text-sm text-ops-text"
                >
                  <option value="">All Arrangements</option>
                  <option value="OFFICE">Office</option>
                  <option value="REMOTE">Remote</option>
                  <option value="BUSINESS_TRIP">Business Trip</option>
                  <option value="FIELD">Field</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end">
              <Button
                variant="secondary"
                size="sm"
                disabled={records.length === 0}
                onClick={handleExportCsv}
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                Export CSV
              </Button>
            </div>
          </CardContent>
        </Card>

        {feedback && <Banner variant="success">{feedback}</Banner>}
        {error && (
          <Banner variant="error">
            <div className="flex items-center justify-between gap-3">
              <span>{error}</span>
              <Button variant="secondary" size="sm" onClick={() => void loadLogs()}>
                Retry
              </Button>
            </div>
          </Banner>
        )}

        {resolvingId && (
          <Card>
            <CardContent className="p-4 flex flex-wrap items-end gap-3">
              <Input
                label="Clock-Out Time"
                type="time"
                value={resolveTime}
                onChange={(e) => setResolveTime(e.target.value)}
              />
              <div className="flex-1 min-w-[200px]">
                <Input
                  label="Resolution Note (Optional)"
                  placeholder="e.g., Confirmed with employee"
                  value={resolveNote}
                  onChange={(e) => setResolveNote(e.target.value)}
                />
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="md"
                  loading={resolveLoading}
                  onClick={() => void handleResolve(resolvingId)}
                >
                  Save Clock Out
                </Button>
                <Button
                  variant="ghost"
                  size="md"
                  disabled={resolveLoading}
                  onClick={() => setResolvingId(null)}
                >
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {loading ? (
          <TableSkeleton rows={4} />
        ) : records.length === 0 ? (
          <EmptyState
            icon={
              query || dateFilter || statusFilter || arrangementFilter ? (
                <Search className="h-5 w-5" />
              ) : (
                <BarChart3 className="h-5 w-5" />
              )
            }
            title="No attendance logs match your filters"
            description="Adjust your search or filters, or wait for employees to clock in."
            action={
              (query || dateFilter || statusFilter || arrangementFilter) && (
                <Button
                  variant="soft"
                  size="sm"
                  onClick={() => {
                    setQuery("");
                    setDateFilter("");
                    setStatusFilter("");
                    setArrangementFilter("");
                  }}
                >
                  Clear Filters
                </Button>
              )
            }
          />
        ) : (
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-ops-border bg-ops-bg text-xs font-semibold text-ops-text-muted">
                  <tr>
                    <th className="px-4 py-3">Employee</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Clock In / Out</th>
                    <th className="px-4 py-3">Worked</th>
                    <th className="px-4 py-3">Arrangement</th>
                    <th className="px-4 py-3">Punctuality</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ops-border/70">
                  {records.map((rec) => {
                    const workedMins = calculateWorkedMinutes({
                      clockInAt: new Date(rec.clockInAt),
                      clockOutAt: rec.clockOutAt ? new Date(rec.clockOutAt) : null,
                      totalBreakMinutes: rec.totalBreakMinutes,
                      breakStartedAt: rec.breakStartedAt ? new Date(rec.breakStartedAt) : null,
                    });
                    return (
                      <tr key={rec.id} className="hover:bg-ops-bg/60">
                        <td className="px-4 py-3">
                          <p className="font-semibold text-ops-text">{rec.user.name}</p>
                          <p className="text-xs text-ops-text-muted">{rec.user.department}</p>
                        </td>
                        <td className="px-4 py-3 text-xs text-ops-text">{rec.workDate}</td>
                        <td className="px-4 py-3 text-xs text-ops-text">
                          {formatTimeShort(rec.clockInAt)}
                          {rec.clockOutAt ? ` – ${formatTimeShort(rec.clockOutAt)}` : ""}
                        </td>
                        <td className="px-4 py-3 text-xs text-ops-text">
                          {formatDurationMinutes(workedMins)}
                        </td>
                        <td className="px-4 py-3 text-xs text-ops-text-muted">
                          {formatArrangementLabel(rec.workArrangement)}
                        </td>
                        <td className="px-4 py-3 text-xs text-ops-text-muted">
                          {formatPunctualityLabel(rec.punctuality)}
                        </td>
                        <td className="px-4 py-3">
                          <AttendanceStatusBadge status={rec.status} />
                        </td>
                        <td className="px-4 py-3 text-right">
                          {rec.status === "INCOMPLETE" && (
                            <Button
                              variant="soft"
                              size="sm"
                              onClick={() => {
                                setResolvingId(rec.id);
                                setResolveTime("17:00");
                                setResolveNote("");
                              }}
                            >
                              <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
                              Resolve
                            </Button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </div>
    </AdminShell>
  );
}
