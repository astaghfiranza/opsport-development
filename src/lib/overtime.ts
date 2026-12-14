export const MIN_OVERTIME_MINUTES = 30;
export const MAX_OVERTIME_MINUTES = 8 * 60; // DEC-06: 0.5h - 8h per request

export function parseTimeToMinutes(timeStr: string): number | null {
  if (!/^\d{2}:\d{2}$/.test(timeStr)) return null;
  const [h, m] = timeStr.split(":").map(Number);
  if (h === undefined || m === undefined || h < 0 || h > 23 || m < 0 || m > 59) {
    return null;
  }
  return h * 60 + m;
}

/**
 * Returns duration in minutes if valid (30..480), otherwise null.
 */
export function calculateOvertimeMinutes(startTime: string, endTime: string): number | null {
  const start = parseTimeToMinutes(startTime);
  const end = parseTimeToMinutes(endTime);
  if (start === null || end === null || end <= start) return null;
  const diff = end - start;
  if (diff < MIN_OVERTIME_MINUTES || diff > MAX_OVERTIME_MINUTES) return null;
  return diff;
}

export function formatOvertimeDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hours === 0) return `${mins}m`;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${mins}m`;
}
