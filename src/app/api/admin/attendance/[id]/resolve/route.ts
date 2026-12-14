import { NextResponse } from "next/server";
import { AttendanceStatus } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (user.role !== "ADMIN_HR") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;
  const record = await prisma.attendanceRecord.findUnique({ where: { id } });
  if (!record) {
    return NextResponse.json({ error: "Attendance record not found." }, { status: 404 });
  }

  try {
    const body = (await request.json()) as { clockOutTime?: string; note?: string };
    const clockOutTime = body.clockOutTime ?? "";
    if (!/^\d{2}:\d{2}$/.test(clockOutTime)) {
      return NextResponse.json(
        { error: "Please provide a valid clock-out time (HH:mm)." },
        { status: 400 }
      );
    }

    const [h, m] = clockOutTime.split(":").map(Number);
    const [y, mo, d] = record.workDate.split("-").map(Number);
    const clockOutAt = new Date(y!, mo! - 1, d!, h!, m!, 0, 0);

    if (clockOutAt <= record.clockInAt) {
      return NextResponse.json(
        { error: "Clock-out time must be after clock-in time." },
        { status: 400 }
      );
    }

    const updated = await prisma.attendanceRecord.update({
      where: { id },
      data: {
        clockOutAt,
        status: AttendanceStatus.FINISHED,
        breakStartedAt: null,
        notes: body.note?.trim()
          ? `${record.notes ? `${record.notes} · ` : ""}HR resolved: ${body.note.trim()}`
          : record.notes,
      },
    });

    return NextResponse.json({ record: updated });
  } catch {
    return NextResponse.json(
      { error: "Unable to resolve attendance record." },
      { status: 500 }
    );
  }
}
