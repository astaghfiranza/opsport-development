import { describe, expect, it } from "vitest";
import { AttendanceStatus, Punctuality, WorkArrangement } from "@prisma/client";
import {
  buildWeeklyAttendanceBuckets,
  computeAverageTenureYears,
  computeTodayKpis,
} from "./admin-metrics";

describe("admin metrics helpers", () => {
  it("computes average tenure in years", () => {
    const now = new Date(2026, 11, 14);
    const oneYearAgo = new Date(2025, 11, 14);
    const threeYearsAgo = new Date(2023, 11, 14);

    expect(computeAverageTenureYears([oneYearAgo, threeYearsAgo], now)).toBe(2);
    expect(computeAverageTenureYears([], now)).toBe(0);
  });

  it("computes today office and on-target KPIs", () => {
    const kpis = computeTodayKpis({
      totalEmployees: 4,
      todayRecords: [
        {
          workArrangement: WorkArrangement.OFFICE,
          punctuality: Punctuality.ON_TIME,
          status: AttendanceStatus.WORKING,
        },
        {
          workArrangement: WorkArrangement.REMOTE,
          punctuality: Punctuality.LATE,
          status: AttendanceStatus.WORKING,
        },
      ],
    });

    expect(kpis.officeCount).toBe(1);
    expect(kpis.officePercent).toBe(25);
    expect(kpis.onTargetCount).toBe(1);
    expect(kpis.onTargetPercent).toBe(25);
  });

  it("builds 7-day weekly attendance buckets with weekday absent counts", () => {
    // Monday Dec 14, 2026
    const now = new Date(2026, 11, 14, 10, 0, 0);
    const buckets = buildWeeklyAttendanceBuckets({
      now,
      totalEmployees: 3,
      records: [{ workDate: "2026-12-14", punctuality: Punctuality.ON_TIME }],
    });

    expect(buckets).toHaveLength(7);
    const todayBucket = buckets[6];
    expect(todayBucket?.dateKey).toBe("2026-12-14");
    expect(todayBucket?.onTime).toBe(1);
    expect(todayBucket?.late).toBe(0);
    expect(todayBucket?.absent).toBe(2);
  });
});
