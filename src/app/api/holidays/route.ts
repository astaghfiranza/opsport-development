import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const holidays = await prisma.publicHoliday.findMany({
    orderBy: { date: "asc" },
    select: { id: true, date: true, name: true },
  });

  return NextResponse.json({ holidays });
}
