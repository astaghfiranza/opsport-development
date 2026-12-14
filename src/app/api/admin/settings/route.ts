import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getOrgSettings } from "@/lib/org-settings";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role !== "ADMIN_HR") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const settings = await getOrgSettings();
  return NextResponse.json({ settings });
}

export async function PUT(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role !== "ADMIN_HR") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
    const body = (await request.json()) as {
      orgName?: string;
      orgAddress?: string;
      orgIndustry?: string;
      orgContactEmail?: string;
      timezone?: string;
      shiftStart?: string;
      shiftEnd?: string;
      graceMinutes?: number;
    };

    const orgName = body.orgName?.trim() || "OpsPort Office";
    const orgAddress = body.orgAddress?.trim() ?? "";
    const orgIndustry = body.orgIndustry?.trim() ?? "";
    const orgContactEmail = body.orgContactEmail?.trim() ?? "";
    const timezone = body.timezone?.trim() || "Asia/Jakarta";
    const shiftStart = body.shiftStart ?? "08:00";
    const shiftEnd = body.shiftEnd ?? "17:00";
    const graceMinutes = Number(body.graceMinutes ?? 15);

    if (!/^\d{2}:\d{2}$/.test(shiftStart) || !/^\d{2}:\d{2}$/.test(shiftEnd)) {
      return NextResponse.json({ error: "Shift times must be HH:mm." }, { status: 400 });
    }
    if (Number.isNaN(graceMinutes) || graceMinutes < 0 || graceMinutes > 120) {
      return NextResponse.json({ error: "Grace minutes must be 0–120." }, { status: 400 });
    }

    const settings = await prisma.organizationSettings.upsert({
      where: { id: "default" },
      update: {
        orgName,
        orgAddress,
        orgIndustry,
        orgContactEmail,
        timezone,
        shiftStart,
        shiftEnd,
        graceMinutes,
      },
      create: {
        id: "default",
        orgName,
        orgAddress,
        orgIndustry,
        orgContactEmail,
        timezone,
        shiftStart,
        shiftEnd,
        graceMinutes,
      },
    });

    return NextResponse.json({ settings });
  } catch {
    return NextResponse.json({ error: "Unable to save settings." }, { status: 500 });
  }
}
