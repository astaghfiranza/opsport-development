import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { AdminShell } from "@/components/shell/admin-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AttendanceStatusBadge, formatArrangementLabel } from "@/components/attendance/attendance-status-badge";
import { RequestStatusBadge } from "@/components/leave/request-status-badge";
import { formatTimeShort } from "@/lib/attendance";
import { LEAVE_TYPE_META } from "@/lib/leave";
import { formatOvertimeDuration } from "@/lib/overtime";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

export default async function AdminEmployeeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const year = new Date().getFullYear();

  const employee = await prisma.user.findUnique({
    where: { id },
    include: {
      leaveBalances: { where: { year } },
      attendances: { orderBy: { clockInAt: "desc" }, take: 10 },
      leaveRequests: { orderBy: { createdAt: "desc" }, take: 10 },
      overtimeRequests: { orderBy: { createdAt: "desc" }, take: 10 },
    },
  });

  if (!employee) {
    notFound();
  }

  const endDate =
    employee.employmentType === "FULL_TIME"
      ? null
      : employee.employmentEnd ?? employee.probationEnd;

  return (
    <AdminShell
      title={employee.name}
      subtitle={`${employee.jobTitle} · ${employee.department}`}
      lastSyncedLabel={employee.isActive ? "Active" : "Archived"}
    >
      <div className="space-y-6">
        <Link
          href="/admin/employees"
          className="inline-flex items-center gap-2 text-xs font-medium text-ops-primary hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to Employee Directory
        </Link>

        <div className="grid gap-4 lg:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle>Profile</CardTitle>
              <Badge variant={employee.isActive ? "success" : "danger"}>
                {employee.isActive ? "Active" : "Archived"}
              </Badge>
            </CardHeader>
            <CardContent className="space-y-2 text-xs text-ops-text">
              <p><span className="text-ops-text-muted">Email:</span> {employee.email}</p>
              <p><span className="text-ops-text-muted">Role:</span> {employee.role}</p>
              <p>
                <span className="text-ops-text-muted">Employment:</span>{" "}
                {employee.employmentType === "FULL_TIME"
                  ? "Full Time"
                  : employee.employmentType === "CONTRACT"
                    ? "Contract"
                    : "Probation"}
              </p>
              <p><span className="text-ops-text-muted">Start Date:</span> {employee.joinDate.toISOString().slice(0, 10)}</p>
              {endDate && (
                <p>
                  <span className="text-ops-text-muted">End Date:</span>{" "}
                  {endDate.toISOString().slice(0, 10)}
                </p>
              )}
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Leave Balances ({year})</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {employee.leaveBalances
                .filter((b) => b.leaveType !== "UNPAID")
                .map((b) => (
                  <div key={b.id} className="rounded-xl bg-ops-bg p-3 border border-ops-border/60">
                    <p className="text-xs text-ops-text-muted">{LEAVE_TYPE_META[b.leaveType].label}</p>
                    <p className="mt-1 text-lg font-bold text-ops-text">
                      {Math.max(0, b.totalQuota - b.usedQuota)} / {b.totalQuota}
                    </p>
                  </div>
                ))}
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Recent Attendance</CardTitle>
            </CardHeader>
            <CardContent>
              {employee.attendances.length === 0 ? (
                <p className="text-xs text-ops-text-muted">No attendance records yet.</p>
              ) : (
                <ul className="divide-y divide-ops-border/60 text-xs">
                  {employee.attendances.map((a) => (
                    <li key={a.id} className="flex items-center justify-between py-2.5">
                      <div>
                        <p className="font-semibold text-ops-text">{a.workDate}</p>
                        <p className="text-ops-text-muted">
                          {formatTimeShort(a.clockInAt)}
                          {a.clockOutAt ? ` – ${formatTimeShort(a.clockOutAt)}` : ""} ·{" "}
                          {formatArrangementLabel(a.workArrangement)}
                        </p>
                      </div>
                      <AttendanceStatusBadge status={a.status} />
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Leave &amp; Overtime History</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-xs">
              <div>
                <p className="font-semibold text-ops-text mb-1.5">Leave Requests</p>
                {employee.leaveRequests.length === 0 ? (
                  <p className="text-ops-text-muted">None submitted.</p>
                ) : (
                  <ul className="divide-y divide-ops-border/60">
                    {employee.leaveRequests.map((l) => (
                      <li key={l.id} className="flex items-center justify-between py-2">
                        <span>
                          {LEAVE_TYPE_META[l.leaveType].label} ({l.startDate}, {l.daysCount}d)
                        </span>
                        <RequestStatusBadge status={l.status} />
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <p className="font-semibold text-ops-text mb-1.5">Overtime Requests</p>
                {employee.overtimeRequests.length === 0 ? (
                  <p className="text-ops-text-muted">None submitted.</p>
                ) : (
                  <ul className="divide-y divide-ops-border/60">
                    {employee.overtimeRequests.map((o) => (
                      <li key={o.id} className="flex items-center justify-between py-2">
                        <span>
                          {o.workDate} · {formatOvertimeDuration(o.durationMinutes)}
                        </span>
                        <RequestStatusBadge status={o.status} />
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </AdminShell>
  );
}
