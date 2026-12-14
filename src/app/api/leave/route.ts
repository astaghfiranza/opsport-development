import { NextResponse } from "next/server";
import { LeaveType, RequestStatus } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  calculateLeaveDays,
  computeAvailableQuota,
  LEAVE_TYPE_META,
} from "@/lib/leave";
import { getHolidayDateSet } from "@/lib/org-settings";

const VALID_LEAVE_TYPES = new Set<string>(Object.values(LeaveType));

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const year = new Date().getFullYear();

  const [balances, requests] = await Promise.all([
    prisma.leaveBalance.findMany({
      where: { userId: user.id, year },
      orderBy: { leaveType: "asc" },
    }),
    prisma.leaveRequest.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      include: {
        reviewedBy: { select: { name: true } },
      },
    }),
  ]);

  const pendingByType = new Map<LeaveType, number>();
  for (const req of requests) {
    if (req.status === RequestStatus.PENDING) {
      pendingByType.set(
        req.leaveType,
        (pendingByType.get(req.leaveType) ?? 0) + req.daysCount
      );
    }
  }

  const enrichedBalances = balances.map((b) => {
    const pendingDays = pendingByType.get(b.leaveType) ?? 0;
    return {
      ...b,
      pendingDays,
      availableQuota: computeAvailableQuota(b.totalQuota, b.usedQuota, pendingDays),
    };
  });

  return NextResponse.json({
    balances: enrichedBalances,
    requests,
  });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      leaveType?: string;
      startDate?: string;
      endDate?: string;
      isHalfDay?: boolean;
      reason?: string;
      attachmentName?: string | null;
      attachmentDataUrl?: string | null;
    };

    const leaveType = body.leaveType ?? "";
    if (!VALID_LEAVE_TYPES.has(leaveType)) {
      return NextResponse.json({ error: "Please select a valid leave type." }, { status: 400 });
    }

    const startDate = body.startDate ?? "";
    const endDate = body.endDate ?? "";
    const isHalfDay = Boolean(body.isHalfDay);
    const reason = body.reason?.trim() ?? "";

    if (!reason) {
      return NextResponse.json(
        { error: "Please explain the reason for your leave request." },
        { status: 400 }
      );
    }
    if (reason.length > 600) {
      return NextResponse.json(
        { error: "Reason must be 600 characters or fewer." },
        { status: 400 }
      );
    }

    const holidayDates = await getHolidayDateSet();
    const daysCount = calculateLeaveDays(startDate, endDate, isHalfDay, holidayDates);
    if (daysCount <= 0) {
      return NextResponse.json(
        {
          error: isHalfDay
            ? "Half-day leave must be on a single non-holiday weekday."
            : "Selected date range must include at least one working day (excluding weekends and public holidays).",
        },
        { status: 400 }
      );
    }

    if (body.attachmentDataUrl && body.attachmentDataUrl.length > 1_500_000) {
      return NextResponse.json(
        { error: "Attachment must be under 1 MB." },
        { status: 400 }
      );
    }

    const typedLeave = leaveType as LeaveType;
    const meta = LEAVE_TYPE_META[typedLeave];

    if (meta.tracksQuota) {
      const year = new Date().getFullYear();
      const [balance, pendingAgg] = await Promise.all([
        prisma.leaveBalance.findUnique({
          where: {
            userId_leaveType_year: {
              userId: user.id,
              leaveType: typedLeave,
              year,
            },
          },
        }),
        prisma.leaveRequest.aggregate({
          where: {
            userId: user.id,
            leaveType: typedLeave,
            status: RequestStatus.PENDING,
          },
          _sum: { daysCount: true },
        }),
      ]);

      const totalQuota = balance?.totalQuota ?? 0;
      const usedQuota = balance?.usedQuota ?? 0;
      const pendingDays = pendingAgg._sum.daysCount ?? 0;
      const available = computeAvailableQuota(totalQuota, usedQuota, pendingDays);

      if (daysCount > available) {
        return NextResponse.json(
          {
            error: `Insufficient ${meta.label} balance (${available} day(s) available, ${daysCount} requested).`,
          },
          { status: 400 }
        );
      }
    }

    const created = await prisma.leaveRequest.create({
      data: {
        userId: user.id,
        leaveType: typedLeave,
        startDate,
        endDate,
        isHalfDay,
        daysCount,
        reason,
        attachmentName: body.attachmentName || null,
        attachmentDataUrl: body.attachmentDataUrl || null,
        status: RequestStatus.PENDING,
      },
    });

    return NextResponse.json({ request: created }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Unable to submit leave request. Please try again." },
      { status: 500 }
    );
  }
}
