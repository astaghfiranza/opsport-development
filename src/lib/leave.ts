import { LeaveType, RequestStatus } from "@prisma/client";

export interface LeaveTypeMeta {
  type: LeaveType;
  label: string;
  description: string;
  isPrimary: boolean;
  tracksQuota: boolean;
}

export const LEAVE_TYPE_META: Record<LeaveType, LeaveTypeMeta> = {
  ANNUAL: {
    type: LeaveType.ANNUAL,
    label: "Annual Leave",
    description: "Take time off to rest and recharge",
    isPrimary: true,
    tracksQuota: true,
  },
  SICK: {
    type: LeaveType.SICK,
    label: "Sick Leave",
    description: "Rest up and get well soon",
    isPrimary: true,
    tracksQuota: true,
  },
  COMPENSATORY: {
    type: LeaveType.COMPENSATORY,
    label: "Compensatory Leave",
    description: "Exchange your overtime with time off",
    isPrimary: true,
    tracksQuota: true,
  },
  MENSTRUAL: {
    type: LeaveType.MENSTRUAL,
    label: "Menstrual Leave",
    description: "Rest on days when you need it most",
    isPrimary: true,
    tracksQuota: true,
  },
  UNPAID: {
    type: LeaveType.UNPAID,
    label: "Unpaid Leave",
    description: "Request unpaid time off when needed",
    isPrimary: false,
    tracksQuota: false,
  },
};

export function parseDateOnly(dateStr: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return null;
  const dt = new Date(y, m - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) {
    return null;
  }
  return dt;
}

/**
 * Counts working days (Mon-Fri) between startDate and endDate inclusive,
 * excluding any dates in holidayDates (DEC-10).
 * If isHalfDay is true, startDate must equal endDate and it must be a non-holiday weekday (returns 0.5).
 */
export function calculateLeaveDays(
  startDateStr: string,
  endDateStr: string,
  isHalfDay: boolean,
  holidayDates: Set<string> = new Set()
): number {
  const start = parseDateOnly(startDateStr);
  const end = parseDateOnly(endDateStr);
  if (!start || !end || start > end) return 0;

  if (isHalfDay) {
    if (startDateStr !== endDateStr) return 0;
    const day = start.getDay();
    if (day === 0 || day === 6 || holidayDates.has(startDateStr)) return 0;
    return 0.5;
  }

  let count = 0;
  const cursor = new Date(start);
  while (cursor <= end) {
    const day = cursor.getDay();
    const y = cursor.getFullYear();
    const m = String(cursor.getMonth() + 1).padStart(2, "0");
    const d = String(cursor.getDate()).padStart(2, "0");
    const key = `${y}-${m}-${d}`;
    if (day !== 0 && day !== 6 && !holidayDates.has(key)) {
      count += 1;
    }
    cursor.setDate(cursor.getDate() + 1);
  }
  return count;
}

/**
 * DEC-06: Quota is reserved while PENDING and deducted on APPROVED.
 */
export function computeAvailableQuota(
  totalQuota: number,
  usedQuota: number,
  pendingDays: number
): number {
  return Math.max(0, Number((totalQuota - usedQuota - pendingDays).toFixed(1)));
}

export function formatRequestStatusLabel(status: RequestStatus): string {
  switch (status) {
    case "PENDING":
      return "Pending";
    case "APPROVED":
      return "Approved";
    case "REJECTED":
      return "Rejected";
    case "CANCELLED":
      return "Cancelled";
  }
}
