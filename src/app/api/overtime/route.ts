import { NextResponse } from "next/server";
import { RequestStatus } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { parseDateOnly } from "@/lib/leave";
import { calculateOvertimeMinutes } from "@/lib/overtime";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const requests = await prisma.overtimeRequest.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    include: {
      reviewedBy: { select: { name: true } },
    },
  });

  return NextResponse.json({ requests });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      workDate?: string;
      startTime?: string;
      endTime?: string;
      reason?: string;
    };

    const workDate = body.workDate ?? "";
    if (!parseDateOnly(workDate)) {
      return NextResponse.json({ error: "Please select a valid date." }, { status: 400 });
    }

    const startTime = body.startTime ?? "";
    const endTime = body.endTime ?? "";
    const durationMinutes = calculateOvertimeMinutes(startTime, endTime);
    if (!durationMinutes) {
      return NextResponse.json(
        { error: "Overtime duration must be between 30 minutes and 8 hours." },
        { status: 400 }
      );
    }

    const reason = body.reason?.trim() ?? "";
    if (!reason) {
      return NextResponse.json(
        { error: "Please describe the work completed during overtime." },
        { status: 400 }
      );
    }
    if (reason.length > 600) {
      return NextResponse.json(
        { error: "Reason must be 600 characters or fewer." },
        { status: 400 }
      );
    }

    const created = await prisma.overtimeRequest.create({
      data: {
        userId: user.id,
        workDate,
        startTime,
        endTime,
        durationMinutes,
        reason,
        status: RequestStatus.PENDING,
      },
    });

    return NextResponse.json({ request: created }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Unable to submit overtime request. Please try again." },
      { status: 500 }
    );
  }
}
