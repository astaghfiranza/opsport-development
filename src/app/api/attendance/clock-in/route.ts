import { NextResponse } from "next/server";
import { AttendanceStatus, VerificationMethod, WorkArrangement } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { evaluatePunctuality, formatWorkDate } from "@/lib/attendance";
import { getShiftConfig } from "@/lib/org-settings";

const VALID_ARRANGEMENTS = new Set<string>(Object.values(WorkArrangement));

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      workArrangement?: string;
      notes?: string;
    };

    const arrangement = body.workArrangement ?? "";
    if (!VALID_ARRANGEMENTS.has(arrangement)) {
      return NextResponse.json(
        { error: "Please select a valid work arrangement." },
        { status: 400 }
      );
    }

    const notes = body.notes?.trim() || null;
    if (notes && notes.length > 500) {
      return NextResponse.json(
        { error: "Notes must be 500 characters or fewer." },
        { status: 400 }
      );
    }

    const now = new Date();
    const todayKey = formatWorkDate(now);

    const existing = await prisma.attendanceRecord.findUnique({
      where: { userId_workDate: { userId: user.id, workDate: todayKey } },
    });

    if (existing) {
      return NextResponse.json(
        { error: "You have already clocked in today." },
        { status: 409 }
      );
    }

    const shiftConfig = await getShiftConfig();
    const record = await prisma.attendanceRecord.create({
      data: {
        userId: user.id,
        workDate: todayKey,
        clockInAt: now,
        status: AttendanceStatus.WORKING,
        punctuality: evaluatePunctuality(now, shiftConfig),
        workArrangement: arrangement as WorkArrangement,
        verificationMethod: VerificationMethod.NONE, // DEC-03: Face scan skipped for MVP
        notes,
      },
    });

    return NextResponse.json({ record }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Unable to submit clock in. Please try again." },
      { status: 500 }
    );
  }
}
