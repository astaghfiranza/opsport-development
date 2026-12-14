import * as React from "react";
import { AttendanceStatus } from "@prisma/client";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatWorkDate } from "@/lib/attendance";
import { getShiftConfig } from "@/lib/org-settings";
import { UserHomeClient } from "@/components/attendance/user-home-client";
import { Skeleton } from "@/components/ui/skeleton";

export default async function UserHomePage() {
  const user = await requireUser();
  const todayKey = formatWorkDate(new Date());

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

  return (
    <React.Suspense fallback={<Skeleton className="h-64 w-full" />}>
      <UserHomeClient
        userName={user.name}
        jobTitle={user.jobTitle}
        initialData={{ todayKey, todayRecord, recentRecords, shiftConfig }}
      />
    </React.Suspense>
  );
}
