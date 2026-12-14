import { describe, expect, it } from "vitest";
import { Punctuality } from "@prisma/client";
import {
  calculateWorkedMinutes,
  evaluatePunctuality,
  formatDurationMinutes,
  formatWorkDate,
  getShiftProgress,
} from "./attendance";

describe("attendance helpers", () => {
  it("marks clock-ins at or before 08:15 as ON_TIME and after as LATE", () => {
    const onTime = new Date(2026, 8, 12, 8, 15, 0);
    const late = new Date(2026, 8, 12, 8, 16, 1);

    expect(evaluatePunctuality(onTime)).toBe(Punctuality.ON_TIME);
    expect(evaluatePunctuality(late)).toBe(Punctuality.LATE);
  });

  it("calculates net worked minutes excluding completed and active breaks", () => {
    const clockInAt = new Date(2026, 8, 12, 8, 0, 0);
    const breakStartedAt = new Date(2026, 8, 12, 12, 30, 0);
    const now = new Date(2026, 8, 12, 13, 0, 0); // 5h gross, 30m active break + 15m prior break

    const net = calculateWorkedMinutes({
      clockInAt,
      clockOutAt: null,
      totalBreakMinutes: 15,
      breakStartedAt,
      now,
    });

    expect(net).toBe(255);
  });

  it("computes shift progress percentage and remaining label", () => {
    const clockInAt = new Date(2026, 8, 12, 8, 0, 0);
    const now = new Date(2026, 8, 12, 12, 30, 0); // 4.5h of 9h = 50%

    const progress = getShiftProgress(clockInAt, now);
    expect(progress.percent).toBe(50);
    expect(progress.remainingLabel).toBe("4h 30m left");
  });

  it("formats workDate and duration cleanly", () => {
    expect(formatWorkDate(new Date(2026, 8, 5, 10, 0, 0))).toBe("2026-09-05");
    expect(formatDurationMinutes(45)).toBe("45m");
    expect(formatDurationMinutes(120)).toBe("2h");
    expect(formatDurationMinutes(515)).toBe("8h 35m");
  });
});
