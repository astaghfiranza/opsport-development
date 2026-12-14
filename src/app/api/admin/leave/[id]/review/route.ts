import { NextResponse } from "next/server";
import { RequestStatus } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { LEAVE_TYPE_META } from "@/lib/leave";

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
  const body = (await request.json()) as {
    action?: "APPROVE" | "REJECT";
    reviewNote?: string;
  };

  if (body.action !== "APPROVE" && body.action !== "REJECT") {
    return NextResponse.json({ error: "Invalid review action." }, { status: 400 });
  }

  const reviewNote = body.reviewNote?.trim() || null;
  if (body.action === "REJECT" && !reviewNote) {
    return NextResponse.json(
      { error: "Please provide a reason when rejecting a leave request." },
      { status: 400 }
    );
  }

  const result = await prisma.$transaction(async (tx) => {
    const existing = await tx.leaveRequest.findUnique({ where: { id } });
    if (!existing) {
      return { error: "Leave request not found.", status: 404 as const };
    }
    if (existing.status !== RequestStatus.PENDING) {
      return { error: "This request has already been reviewed.", status: 409 as const };
    }

    const nextStatus =
      body.action === "APPROVE" ? RequestStatus.APPROVED : RequestStatus.REJECTED;

    if (nextStatus === RequestStatus.APPROVED && LEAVE_TYPE_META[existing.leaveType].tracksQuota) {
      const year = new Date().getFullYear();
      await tx.leaveBalance.upsert({
        where: {
          userId_leaveType_year: {
            userId: existing.userId,
            leaveType: existing.leaveType,
            year,
          },
        },
        update: {
          usedQuota: { increment: existing.daysCount },
        },
        create: {
          userId: existing.userId,
          leaveType: existing.leaveType,
          year,
          totalQuota: 0,
          usedQuota: existing.daysCount,
        },
      });
    }

    const updated = await tx.leaveRequest.update({
      where: { id },
      data: {
        status: nextStatus,
        reviewedById: user.id,
        reviewedAt: new Date(),
        reviewNote,
      },
    });

    await tx.notification.create({
      data: {
        userId: existing.userId,
        title: `Leave Request ${nextStatus === RequestStatus.APPROVED ? "Approved" : "Rejected"}`,
        message: `${LEAVE_TYPE_META[existing.leaveType].label} (${existing.startDate}) was ${nextStatus.toLowerCase()}${reviewNote ? `: ${reviewNote}` : "."}`,
        link: "/app/leave",
      },
    });

    return { request: updated };
  });

  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({ request: result.request });
}
