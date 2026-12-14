import { NextResponse } from "next/server";
import { AttendanceStatus, WorkArrangement } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const VALID_STATUSES = new Set<string>(Object.values(AttendanceStatus));
const VALID_ARRANGEMENTS = new Set<string>(Object.values(WorkArrangement));

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (user.role !== "ADMIN_HR") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim().toLowerCase() ?? "";
  const date = searchParams.get("date")?.trim() ?? "";
  const status = searchParams.get("status") ?? "";
  const arrangement = searchParams.get("arrangement") ?? "";

  const records = await prisma.attendanceRecord.findMany({
    where: {
      ...(date ? { workDate: date } : {}),
      ...(VALID_STATUSES.has(status) ? { status: status as AttendanceStatus } : {}),
      ...(VALID_ARRANGEMENTS.has(arrangement)
        ? { workArrangement: arrangement as WorkArrangement }
        : {}),
      ...(q
        ? {
            user: {
              OR: [
                { name: { contains: q } },
                { email: { contains: q } },
                { department: { contains: q } },
              ],
            },
          }
        : {}),
    },
    orderBy: [{ workDate: "desc" }, { clockInAt: "desc" }],
    take: 100,
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          department: true,
          jobTitle: true,
        },
      },
    },
  });

  return NextResponse.json({ records });
}
