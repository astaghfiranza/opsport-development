import { prisma } from "@/lib/prisma";
import { DEFAULT_SHIFT_CONFIG, type ShiftConfig } from "@/lib/attendance";

export async function getOrgSettings(): Promise<{
  id: string;
  orgName: string;
  orgAddress: string;
  orgIndustry: string;
  orgContactEmail: string;
  timezone: string;
  shiftStart: string;
  shiftEnd: string;
  graceMinutes: number;
}> {
  const existing = await prisma.organizationSettings.findUnique({
    where: { id: "default" },
  });
  if (existing) return existing;

  return prisma.organizationSettings.create({
    data: {
      id: "default",
      orgName: "OpsPort Office",
      orgAddress: "",
      orgIndustry: "",
      orgContactEmail: "",
      timezone: "Asia/Jakarta",
      shiftStart: DEFAULT_SHIFT_CONFIG.shiftStart,
      shiftEnd: DEFAULT_SHIFT_CONFIG.shiftEnd,
      graceMinutes: DEFAULT_SHIFT_CONFIG.graceMinutes,
    },
  });
}

export async function getShiftConfig(): Promise<ShiftConfig> {
  const settings = await getOrgSettings();
  return {
    shiftStart: settings.shiftStart,
    shiftEnd: settings.shiftEnd,
    graceMinutes: settings.graceMinutes,
  };
}

export async function getHolidayDateSet(): Promise<Set<string>> {
  const holidays = await prisma.publicHoliday.findMany({
    select: { date: true },
  });
  return new Set(holidays.map((h) => h.date));
}
