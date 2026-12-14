import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { parseDateOnly } from "@/lib/leave";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role !== "ADMIN_HR") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const holidays = await prisma.publicHoliday.findMany({
    orderBy: { date: "asc" },
  });
  return NextResponse.json({ holidays });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role !== "ADMIN_HR") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
    const body = (await request.json()) as { date?: string; name?: string };
    const date = body.date ?? "";
    const name = body.name?.trim() ?? "";

    if (!parseDateOnly(date) || !name) {
      return NextResponse.json({ error: "Valid date and holiday name are required." }, { status: 400 });
    }

    const holiday = await prisma.publicHoliday.upsert({
      where: { date },
      update: { name },
      create: { date, name },
    });

    return NextResponse.json({ holiday }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Unable to save public holiday." }, { status: 500 });
  }
}
