import Link from "next/link";
import { CalendarDays, Clock3, Users, ArrowUpRight } from "lucide-react";
import { RequestStatus } from "@prisma/client";
import { AdminShell } from "@/components/shell/admin-shell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { getOrgSettings } from "@/lib/org-settings";
import { formatTimeShort, formatWorkDate } from "@/lib/attendance";
import {
  buildWeeklyAttendanceBuckets,
  computeAverageTenureYears,
  computeTodayKpis,
} from "@/lib/admin-metrics";
import { cn } from "@/lib/cn";

export default async function AdminOverviewPage() {
  const adminUser = await requireAdmin();
  const now = new Date();
  const todayKey = formatWorkDate(now);

  const sevenDaysAgo = new Date(now);
  sevenDaysAgo.setDate(now.getDate() - 6);
  const weekStartKey = formatWorkDate(sevenDaysAgo);

  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const probationCutoff = new Date(now);
  probationCutoff.setDate(now.getDate() + 45);

  const [
    orgSettings,
    allUsers,
    pendingLeaveCount,
    pendingOvertimeCount,
    weekAttendances,
    myTodayAttendance,
  ] = await Promise.all([
    getOrgSettings(),
    prisma.user.findMany({
      where: { isActive: true },
      select: {
        id: true,
        name: true,
        department: true,
        employmentType: true,
        joinDate: true,
        employmentEnd: true,
        probationEnd: true,
      },
    }),
    prisma.leaveRequest.count({ where: { status: RequestStatus.PENDING } }),
    prisma.overtimeRequest.count({ where: { status: RequestStatus.PENDING } }),
    prisma.attendanceRecord.findMany({
      where: { workDate: { gte: weekStartKey } },
      select: {
        workDate: true,
        punctuality: true,
        workArrangement: true,
        status: true,
      },
    }),
    prisma.attendanceRecord.findUnique({
      where: { userId_workDate: { userId: adminUser.id, workDate: todayKey } },
    }),
  ]);

  const totalEmployees = allUsers.length;
  const todayRecords = weekAttendances.filter((r) => r.workDate === todayKey);
  const todayKpis = computeTodayKpis({ todayRecords, totalEmployees });
  const newEmployeesThisMonth = allUsers.filter((u) => u.joinDate >= monthStart).length;
  const avgTenureYears = computeAverageTenureYears(
    allUsers.map((u) => u.joinDate),
    now
  );

  const weeklyBuckets = buildWeeklyAttendanceBuckets({
    records: weekAttendances,
    totalEmployees,
    now,
  });
  const maxDayTotal = Math.max(
    1,
    ...weeklyBuckets.map((b) => b.onTime + b.late + b.absent)
  );

  const endingSoon = allUsers
    .filter((u) => {
      const end = u.employmentEnd ?? u.probationEnd;
      return (
        (u.employmentType === "PROBATION" || u.employmentType === "CONTRACT") &&
        end &&
        end >= now &&
        end <= probationCutoff
      );
    })
    .sort((a, b) => {
      const aEnd = (a.employmentEnd ?? a.probationEnd)!.getTime();
      const bEnd = (b.employmentEnd ?? b.probationEnd)!.getTime();
      return aEnd - bEnd;
    })
    .slice(0, 5);

  const syncedLabel = `Last synced: ${now.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  })}`;

  return (
    <AdminShell
      title="Dashboard Overview"
      subtitle={`${orgSettings.orgName} · Daily snapshot of attendance, leave, and workforce operations`}
      lastSyncedLabel={syncedLabel}
    >
      <div className="space-y-6">
        {/* Top Row: Personal Status + Pending Approvals */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-[var(--radius-card)] bg-ops-primary p-5 text-white shadow-[var(--shadow-card)] flex flex-col justify-between gap-4">
            <div>
              <p className="text-xs text-white/80">Your current activity is</p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight">
                {!myTodayAttendance
                  ? "Prepare to Work"
                  : myTodayAttendance.status === "WORKING"
                    ? "Working"
                    : myTodayAttendance.status === "ON_BREAK"
                      ? "On Break"
                      : "Clocked Out"}
              </h2>
              <p className="mt-1 text-xs text-white/80">
                {myTodayAttendance
                  ? `Clocked in at ${formatTimeShort(myTodayAttendance.clockInAt)}`
                  : "Shift starts at 08:00 AM"}
              </p>
            </div>
            <Link
              href={myTodayAttendance ? "/app" : "/app/clock-in"}
              className="inline-flex min-h-[38px] w-fit items-center gap-1.5 rounded-full bg-white px-4 py-1.5 text-xs font-semibold text-ops-primary hover:bg-white/90 transition-colors"
            >
              {myTodayAttendance ? "Manage My Shift" : "Clock In"}
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <Link href="/admin/leave" className="block">
            <Card className="h-full hover:shadow-[var(--shadow-float)] transition-shadow">
              <CardHeader>
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-ops-accent text-white">
                  <CalendarDays className="h-5 w-5" aria-hidden="true" />
                </div>
                <ArrowUpRight className="h-4 w-4 text-ops-text-muted" aria-hidden="true" />
              </CardHeader>
              <CardContent className="space-y-2">
                <CardDescription>Pending Leave Approval</CardDescription>
                <CardTitle className="text-3xl font-bold">{pendingLeaveCount}</CardTitle>
                <span className="inline-flex rounded-full bg-ops-tint-soft px-3 py-1 text-xs font-medium text-ops-primary">
                  Check Request
                </span>
              </CardContent>
            </Card>
          </Link>

          <Link href="/admin/overtime" className="block">
            <Card className="h-full hover:shadow-[var(--shadow-float)] transition-shadow">
              <CardHeader>
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-ops-tint-soft text-ops-primary">
                  <Clock3 className="h-5 w-5" aria-hidden="true" />
                </div>
                <ArrowUpRight className="h-4 w-4 text-ops-text-muted" aria-hidden="true" />
              </CardHeader>
              <CardContent className="space-y-2">
                <CardDescription>Pending Overtime Approval</CardDescription>
                <CardTitle className="text-3xl font-bold">{pendingOvertimeCount}</CardTitle>
                <span className="inline-flex rounded-full bg-ops-tint-soft px-3 py-1 text-xs font-medium text-ops-primary">
                  Check Request
                </span>
              </CardContent>
            </Card>
          </Link>
        </div>

        {/* KPI Row (4 cards matching Figma 1:4168) */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardContent className="p-5 space-y-2">
              <p className="text-xs font-medium text-ops-text-muted">Office Attendance</p>
              <p className="text-3xl font-bold text-ops-text">{todayKpis.officeCount}</p>
              <SegmentedMeter percent={todayKpis.officePercent} />
              <p className="text-xs text-ops-text-muted">
                {todayKpis.officePercent}% of {totalEmployees} employees
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5 space-y-2">
              <p className="text-xs font-medium text-ops-text-muted">On-Target Employees</p>
              <p className="text-3xl font-bold text-ops-text">{todayKpis.onTargetCount}</p>
              <SegmentedMeter percent={todayKpis.onTargetPercent} />
              <p className="text-xs text-ops-text-muted">
                {todayKpis.onTargetPercent}% clocked in on time
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5 space-y-2">
              <p className="text-xs font-medium text-ops-text-muted">
                New Employees (This Month)
              </p>
              <p className="text-3xl font-bold text-ops-text">{newEmployeesThisMonth}</p>
              <p className="text-xs text-ops-text-muted">
                Total active headcount: {totalEmployees}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5 space-y-2">
              <p className="text-xs font-medium text-ops-text-muted">Average Employee Tenure</p>
              <p className="text-3xl font-bold text-ops-text">{avgTenureYears} yrs</p>
              <p className="text-xs text-ops-text-muted">Across all active team members</p>
            </CardContent>
          </Card>
        </div>

        {/* Bottom Row: Weekly Attendance Chart + Probation Ending Soon */}
        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <div>
                <CardTitle>Weekly Attendance</CardTitle>
                <CardDescription>Last 7 days across {totalEmployees} employees</CardDescription>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs text-ops-text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-ops-primary" /> On Time
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-ops-accent" /> Late
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-ops-tint-soft border border-ops-border" />
                  Absent
                </span>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-7 gap-3 pt-4 h-52 items-end">
                {weeklyBuckets.map((b) => {
                  const onTimeH = Math.round((b.onTime / maxDayTotal) * 140);
                  const lateH = Math.round((b.late / maxDayTotal) * 140);
                  const absentH = Math.round((b.absent / maxDayTotal) * 140);
                  return (
                    <div
                      key={b.dateKey}
                      className="flex flex-col items-center gap-2"
                      title={`${b.dateKey}: ${b.onTime} on time, ${b.late} late, ${b.absent} absent`}
                    >
                      <div className="flex w-7 sm:w-9 flex-col items-center gap-1">
                        <span className="text-[10px] font-semibold text-ops-text-muted">
                          {b.onTime + b.late}
                        </span>
                        <div className="flex w-full flex-col-reverse overflow-hidden rounded-t-xl bg-ops-bg">
                          {onTimeH > 0 && (
                            <div
                              style={{ height: `${onTimeH}px` }}
                              className="w-full bg-ops-primary"
                            />
                          )}
                          {lateH > 0 && (
                            <div
                              style={{ height: `${lateH}px` }}
                              className="w-full bg-ops-accent"
                            />
                          )}
                          {absentH > 0 && (
                            <div
                              style={{ height: `${absentH}px` }}
                              className="w-full bg-ops-tint-soft"
                            />
                          )}
                        </div>
                      </div>
                      <span className="text-xs font-medium text-ops-text-muted">{b.label}</span>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Contract &amp; Probation Ending</CardTitle>
              <Link
                href="/admin/employees"
                className="rounded-full bg-ops-tint-neutral px-3 py-1 text-xs font-medium text-ops-text hover:bg-ops-tint-neutral/80 transition-colors"
              >
                View all
              </Link>
            </CardHeader>
            <CardContent>
              {endingSoon.length === 0 ? (
                <EmptyState
                  icon={<Users className="h-5 w-5" />}
                  title="No upcoming contract or probation ends"
                  description="Employees with contract or probation ending in the next 45 days will appear here."
                />
              ) : (
                <ul className="divide-y divide-ops-border/70">
                  {endingSoon.map((emp) => {
                    const endDate = emp.employmentEnd ?? emp.probationEnd;
                    return (
                      <li key={emp.id} className="py-3 first:pt-0 last:pb-0">
                        <Link
                          href={`/admin/employees/${emp.id}`}
                          className="flex items-center gap-3 hover:opacity-80 transition-opacity"
                        >
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ops-tint-soft text-xs font-semibold text-ops-primary">
                            {emp.name
                              .split(" ")
                              .slice(0, 2)
                              .map((p) => p[0]?.toUpperCase())
                              .join("")}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-ops-text">{emp.name}</p>
                            <p className="truncate text-xs text-ops-text-muted">
                              {emp.employmentType === "CONTRACT" ? "Contract" : "Probation"} ·{" "}
                              {emp.department} ·{" "}
                              {endDate?.toLocaleDateString("en-US", {
                                month: "short",
                                day: "numeric",
                              })}
                            </p>
                          </div>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </AdminShell>
  );
}

function SegmentedMeter({ percent }: { percent: number }) {
  const filled = Math.round((percent / 100) * 14);
  return (
    <div className="grid grid-cols-14 gap-1" aria-hidden="true">
      {Array.from({ length: 14 }, (_, i) => (
        <span
          key={i}
          className={cn(
            "h-3.5 rounded-sm",
            i < filled ? "bg-ops-accent" : "bg-ops-tint-neutral"
          )}
        />
      ))}
    </div>
  );
}
