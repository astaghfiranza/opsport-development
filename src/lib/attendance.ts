import { Punctuality } from "@prisma/client";

export const SHIFT_START_HOUR = 8;
export const SHIFT_START_MINUTE = 0;
export const GRACE_MINUTES = 15;
export const SHIFT_TARGET_MINUTES = 9 * 60; // 08:00 - 17:00 default

export interface ShiftConfig {
  shiftStart: string; // HH:mm
  shiftEnd: string;   // HH:mm
  graceMinutes: number;
}

export const DEFAULT_SHIFT_CONFIG: ShiftConfig = {
  shiftStart: "08:00",
  shiftEnd: "17:00",
  graceMinutes: 15,
};

function parseHHMM(val: string, fallbackH: number, fallbackM: number): [number, number] {
  const match = /^(\d{2}):(\d{2})$/.exec(val);
  if (!match) return [fallbackH, fallbackM];
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h < 0 || h > 23 || m < 0 || m > 59) return [fallbackH, fallbackM];
  return [h, m];
}

export function formatWorkDate(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function evaluatePunctuality(
  clockInAt: Date,
  config: ShiftConfig = DEFAULT_SHIFT_CONFIG
): Punctuality {
  const [startH, startM] = parseHHMM(config.shiftStart, SHIFT_START_HOUR, SHIFT_START_MINUTE);
  const cutoff = new Date(clockInAt);
  cutoff.setHours(startH, startM + config.graceMinutes, 59, 999);
  return clockInAt <= cutoff ? Punctuality.ON_TIME : Punctuality.LATE;
}

export function getShiftTargetMinutes(config: ShiftConfig = DEFAULT_SHIFT_CONFIG): number {
  const [sH, sM] = parseHHMM(config.shiftStart, 8, 0);
  const [eH, eM] = parseHHMM(config.shiftEnd, 17, 0);
  const diff = eH * 60 + eM - (sH * 60 + sM);
  return diff > 0 ? diff : SHIFT_TARGET_MINUTES;
}

export function calculateWorkedMinutes(params: {
  clockInAt: Date;
  clockOutAt: Date | null;
  totalBreakMinutes: number;
  breakStartedAt: Date | null;
  now?: Date;
}): number {
  const end = params.clockOutAt ?? params.now ?? new Date();
  const grossMinutes = Math.max(
    0,
    Math.floor((end.getTime() - params.clockInAt.getTime()) / 60000)
  );
  const activeBreakMinutes =
    !params.clockOutAt && params.breakStartedAt
      ? Math.max(0, Math.floor((end.getTime() - params.breakStartedAt.getTime()) / 60000))
      : 0;

  return Math.max(0, grossMinutes - params.totalBreakMinutes - activeBreakMinutes);
}

export function getShiftProgress(
  clockInAt: Date,
  now: Date = new Date(),
  config: ShiftConfig = DEFAULT_SHIFT_CONFIG
): {
  percent: number;
  remainingLabel: string;
} {
  const targetMinutes = getShiftTargetMinutes(config);
  const elapsedMinutes = Math.max(
    0,
    Math.floor((now.getTime() - clockInAt.getTime()) / 60000)
  );
  const percent = Math.min(100, Math.round((elapsedMinutes / targetMinutes) * 100));
  const remaining = Math.max(0, targetMinutes - elapsedMinutes);
  const hours = Math.floor(remaining / 60);
  const mins = remaining % 60;
  const remainingLabel = remaining === 0 ? "Shift target reached" : `${hours}h ${mins}m left`;
  return { percent, remainingLabel };
}

export function formatTimeShort(dateInput: Date | string): string {
  const d = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  return d.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

export function formatDurationMinutes(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (hours === 0) return `${mins}m`;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${mins}m`;
}
