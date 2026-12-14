import { describe, expect, it } from "vitest";
import { calculateOvertimeMinutes, formatOvertimeDuration } from "./overtime";

describe("overtime helpers", () => {
  it("calculates valid overtime minutes within 30m to 8h", () => {
    expect(calculateOvertimeMinutes("17:30", "19:30")).toBe(120);
    expect(calculateOvertimeMinutes("17:00", "17:30")).toBe(30);
    expect(calculateOvertimeMinutes("09:00", "17:00")).toBe(480);
  });

  it("rejects durations under 30m, over 8h, or reversed times", () => {
    expect(calculateOvertimeMinutes("17:00", "17:20")).toBeNull();
    expect(calculateOvertimeMinutes("08:00", "17:00")).toBeNull();
    expect(calculateOvertimeMinutes("19:00", "17:00")).toBeNull();
  });

  it("formats overtime duration cleanly", () => {
    expect(formatOvertimeDuration(45)).toBe("45m");
    expect(formatOvertimeDuration(120)).toBe("2h");
    expect(formatOvertimeDuration(150)).toBe("2h 30m");
  });
});
