import { describe, expect, it } from "vitest";
import { calculateLeaveDays, computeAvailableQuota } from "./leave";

describe("leave helpers", () => {
  it("counts business days inclusive and excludes weekends", () => {
    // Mon 2026-09-14 to Sun 2026-09-20 -> 5 business days
    expect(calculateLeaveDays("2026-09-14", "2026-09-20", false)).toBe(5);
    // Sat-Sun only -> 0
    expect(calculateLeaveDays("2026-09-19", "2026-09-20", false)).toBe(0);
    // Invalid reversed range -> 0
    expect(calculateLeaveDays("2026-09-16", "2026-09-14", false)).toBe(0);
  });

  it("excludes public holidays from weekday leave counts", () => {
    const holidays = new Set(["2026-09-16"]);
    expect(calculateLeaveDays("2026-09-14", "2026-09-18", false, holidays)).toBe(4);
    expect(calculateLeaveDays("2026-09-16", "2026-09-16", true, holidays)).toBe(0);
  });

  it("supports half-day leave only on a single weekday", () => {
    expect(calculateLeaveDays("2026-09-14", "2026-09-14", true)).toBe(0.5);
    expect(calculateLeaveDays("2026-09-14", "2026-09-15", true)).toBe(0);
    expect(calculateLeaveDays("2026-09-19", "2026-09-19", true)).toBe(0);
  });

  it("computes available quota minus used and pending reserved days", () => {
    expect(computeAvailableQuota(10, 2, 1.5)).toBe(6.5);
    expect(computeAvailableQuota(1, 1, 0.5)).toBe(0);
  });
});
