import { NextResponse } from "next/server";
import { RequestStatus } from "@prisma/client";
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
      { error: "Please provide a reason when rejecting an overtime request." },
      { status: 400 }
    );
  }

  const existing = await prisma.overtimeRequest.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Overtime request not found." }, { status: 404 });
  }
  if (existing.status !== RequestStatus.PENDING) {
    return NextResponse.json(
      { error: "This request has already been reviewed." },
      { status: 409 }
    );
  }

  const nextStatus =
    body.action === "APPROVE" ? RequestStatus.APPROVED : RequestStatus.REJECTED;

  const updated = await prisma.$transaction(async (tx) => {
    const reqRecord = await tx.overtimeRequest.update({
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
        title: `Overtime Request ${nextStatus === RequestStatus.APPROVED ? "Approved" : "Rejected"}`,
        message: `Overtime on ${existing.workDate} (${existing.startTime}–${existing.endTime}) was ${nextStatus.toLowerCase()}${reviewNote ? `: ${reviewNote}` : "."}`,
        link: "/app/overtime",
      },
    });

    return reqRecord;
  });

  return NextResponse.json({ request: updated });
}
