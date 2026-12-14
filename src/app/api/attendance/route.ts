import { NextResponse } from "next/server";
import { AttendanceStatus, WorkArrangement } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getShiftConfig } from "@/lib/org-settings";

const VALID_STATUSES = new Set<string>(Object.values(AttendanceStatus));
const VALID_ARRANGEMENTS = new Set<string>(Object.values(WorkArrangement));

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const statusParam = searchParams.get("status");
  const arrangementParam = searchParams.get("arrangement");
  const monthParam = searchParams.get("month"); // YYYY-MM

  const [records, shiftConfig] = await Promise.all([
    prisma.attendanceRecord.findMany({
      where: {
        userId: user.id,
        ...(statusParam && VALID_STATUSES.has(statusParam)
          ? { status: statusParam as AttendanceStatus }
          : {}),
        ...(arrangementParam && VALID_ARRANGEMENTS.has(arrangementParam)
          ? { workArrangement: arrangementParam as WorkArrangement }
          : {}),
        ...(monthParam && /^\d{4}-\d{2}$/.test(monthParam)
          ? { workDate: { startsWith: monthParam } }
          : {}),
      },
      orderBy: { clockInAt: "desc" },
      take: 60,
    }),
    getShiftConfig(),
  ]);

  return NextResponse.json({ records, shiftConfig });
}
