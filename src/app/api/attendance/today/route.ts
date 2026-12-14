import { NextResponse } from "next/server";
import { AttendanceStatus } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatWorkDate } from "@/lib/attendance";
import { getShiftConfig } from "@/lib/org-settings";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const todayKey = formatWorkDate(new Date());

  // DEC-05: Auto-mark prior unclosed shifts as INCOMPLETE so they don't block today
  await prisma.attendanceRecord.updateMany({
    where: {
      userId: user.id,
      workDate: { lt: todayKey },
      status: { in: [AttendanceStatus.WORKING, AttendanceStatus.ON_BREAK] },
    },
    data: {
      status: AttendanceStatus.INCOMPLETE,
      breakStartedAt: null,
    },
  });

  const [todayRecord, recentRecords, shiftConfig] = await Promise.all([
    prisma.attendanceRecord.findUnique({
      where: { userId_workDate: { userId: user.id, workDate: todayKey } },
    }),
    prisma.attendanceRecord.findMany({
      where: { userId: user.id },
      orderBy: { clockInAt: "desc" },
      take: 10,
    }),
    getShiftConfig(),
  ]);

  return NextResponse.json({
    todayKey,
    todayRecord,
    recentRecords,
    shiftConfig,
  });
}
