import { NextResponse } from "next/server";
import { AttendanceStatus } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatWorkDate } from "@/lib/attendance";

export async function POST() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const todayKey = formatWorkDate(now);

  const record = await prisma.attendanceRecord.findUnique({
    where: { userId_workDate: { userId: user.id, workDate: todayKey } },
  });

  if (!record || (record.status !== AttendanceStatus.WORKING && record.status !== AttendanceStatus.ON_BREAK)) {
    return NextResponse.json(
      { error: "No active shift found to clock out." },
      { status: 400 }
    );
  }

  const addedBreak =
    record.status === AttendanceStatus.ON_BREAK && record.breakStartedAt
      ? Math.max(0, Math.round((now.getTime() - record.breakStartedAt.getTime()) / 60000))
      : 0;

  const updated = await prisma.attendanceRecord.update({
    where: { id: record.id },
    data: {
      status: AttendanceStatus.FINISHED,
      clockOutAt: now,
      breakStartedAt: null,
      totalBreakMinutes: record.totalBreakMinutes + addedBreak,
    },
  });

  return NextResponse.json({ record: updated });
}
