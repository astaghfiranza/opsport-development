import { NextResponse } from "next/server";
import { RequestStatus } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const existing = await prisma.overtimeRequest.findUnique({ where: { id } });

  if (!existing || existing.userId !== user.id) {
    return NextResponse.json({ error: "Overtime request not found." }, { status: 404 });
  }

  if (existing.status !== RequestStatus.PENDING) {
    return NextResponse.json(
      { error: "Only pending overtime requests can be cancelled." },
      { status: 400 }
    );
  }

  const updated = await prisma.overtimeRequest.update({
    where: { id },
    data: { status: RequestStatus.CANCELLED },
  });

  return NextResponse.json({ request: updated });
}
