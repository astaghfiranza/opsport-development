import { AttendanceStatus, Punctuality, WorkArrangement } from "@prisma/client";
import { formatWorkDate } from "./attendance";

export interface DailyAttendanceBucket {
  dateKey: string;
  label: string;
  onTime: number;
  late: number;
  absent: number;
}

export function computeAverageTenureYears(
  joinDates: Date[],
  now: Date = new Date()
): number {
  if (joinDates.length === 0) return 0;
  const msPerYear = 1000 * 60 * 60 * 24 * 365.25;
  const totalYears = joinDates.reduce((sum, d) => {
    const diff = Math.max(0, now.getTime() - d.getTime());
    return sum + diff / msPerYear;
  }, 0);
  return Number((totalYears / joinDates.length).toFixed(1));
}

export function buildWeeklyAttendanceBuckets(params: {
  records: Array<{ workDate: string; punctuality: Punctuality }>;
  totalEmployees: number;
  now?: Date;
}): DailyAttendanceBucket[] {
  const now = params.now ?? new Date();
  const buckets: DailyAttendanceBucket[] = [];

  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(now);
    d.setDate(now.getDate() - offset);
    const dateKey = formatWorkDate(d);
    const label = d.toLocaleDateString("en-US", { weekday: "short" });
    const dayRecords = params.records.filter((r) => r.workDate === dateKey);

    const onTime = dayRecords.filter((r) => r.punctuality === Punctuality.ON_TIME).length;
    const late = dayRecords.filter((r) => r.punctuality === Punctuality.LATE).length;
    const isWeekend = d.getDay() === 0 || d.getDay() === 6;
    const absent = isWeekend
      ? 0
      : Math.max(0, params.totalEmployees - onTime - late);

    buckets.push({ dateKey, label, onTime, late, absent });
  }

  return buckets;
}

export function computeTodayKpis(params: {
  todayRecords: Array<{
    workArrangement: WorkArrangement;
    punctuality: Punctuality;
    status: AttendanceStatus;
  }>;
  totalEmployees: number;
}) {
  const { todayRecords, totalEmployees } = params;
  const officeCount = todayRecords.filter(
    (r) => r.workArrangement === WorkArrangement.OFFICE
  ).length;
  const onTargetCount = todayRecords.filter(
    (r) => r.punctuality === Punctuality.ON_TIME
  ).length;

  const pct = (count: number) =>
    totalEmployees === 0 ? 0 : Math.round((count / totalEmployees) * 100);

  return {
    officeCount,
    officePercent: pct(officeCount),
    onTargetCount,
    onTargetPercent: pct(onTargetCount),
  };
}
