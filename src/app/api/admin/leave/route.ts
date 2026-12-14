import { NextResponse } from "next/server";
import { RequestStatus } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const VALID_STATUSES = new Set<string>(Object.values(RequestStatus));

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (user.role !== "ADMIN_HR") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const statusParam = searchParams.get("status");

  const [requests, pendingCount] = await Promise.all([
    prisma.leaveRequest.findMany({
      where:
        statusParam && VALID_STATUSES.has(statusParam)
          ? { status: statusParam as RequestStatus }
          : undefined,
      orderBy: { createdAt: "desc" },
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
        reviewedBy: {
          select: { name: true },
        },
      },
    }),
    prisma.leaveRequest.count({
      where: { status: RequestStatus.PENDING },
    }),
  ]);

  return NextResponse.json({ requests, pendingCount });
}
