import {
  PrismaClient,
  Role,
  EmploymentType,
  AttendanceStatus,
  Punctuality,
  WorkArrangement,
  LeaveType,
  RequestStatus,
} from "@prisma/client";
import { scryptSync, randomBytes } from "crypto";

const prisma = new PrismaClient();

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

function formatDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function daysAgo(days: number, hour: number, minute: number): Date {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, minute, 0, 0);
  return d;
}

function daysFromNowKey(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return formatDateKey(d);
}

async function main() {
  const passwordHash = hashPassword("password123");
  const currentYear = new Date().getFullYear();

  // Remove old placeholder demo accounts if present
  await prisma.user.deleteMany({
    where: {
      email: { in: ["gerry@opsport.app", "sarah@opsport.app"] },
    },
  });

  const aththar = await prisma.user.upsert({
    where: { email: "aththar@opsport.app" },
    update: {
      name: "Aththar Astaghfiranza",
      role: Role.USER,
      employmentType: EmploymentType.FULL_TIME,
      department: "Product",
      jobTitle: "Product Manager",
      employmentEnd: null,
    },
    create: {
      email: "aththar@opsport.app",
      name: "Aththar Astaghfiranza",
      passwordHash,
      role: Role.USER,
      employmentType: EmploymentType.FULL_TIME,
      department: "Product",
      jobTitle: "Product Manager",
      joinDate: daysAgo(120, 9, 0),
    },
  });

  const asta = await prisma.user.upsert({
    where: { email: "asta@opsport.app" },
    update: {
      name: "Asta Muhammad",
      role: Role.ADMIN_HR,
      employmentType: EmploymentType.FULL_TIME,
      department: "Board of Director",
      jobTitle: "CEO",
      employmentEnd: null,
    },
    create: {
      email: "asta@opsport.app",
      name: "Asta Muhammad",
      passwordHash,
      role: Role.ADMIN_HR,
      employmentType: EmploymentType.FULL_TIME,
      department: "Board of Director",
      jobTitle: "CEO",
      joinDate: daysAgo(420, 9, 0),
    },
  });

  const probationDate = new Date();
  probationDate.setDate(probationDate.getDate() + 14);

  const margareth = await prisma.user.upsert({
    where: { email: "margareth@opsport.app" },
    update: {
      employmentType: EmploymentType.PROBATION,
      employmentEnd: probationDate,
      probationEnd: probationDate,
    },
    create: {
      email: "margareth@opsport.app",
      name: "Margareth Pritchett",
      passwordHash,
      role: Role.USER,
      employmentType: EmploymentType.PROBATION,
      department: "Finance",
      jobTitle: "Financial Analyst",
      joinDate: daysAgo(76, 9, 0),
      employmentEnd: probationDate,
      probationEnd: probationDate,
    },
  });

  // Seed default organization settings
  await prisma.organizationSettings.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      orgName: "OpsPort Office",
      orgAddress: "Jakarta, Indonesia",
      orgIndustry: "Technology",
      orgContactEmail: "hr@opsport.app",
      timezone: "Asia/Jakarta",
      shiftStart: "08:00",
      shiftEnd: "17:00",
      graceMinutes: 15,
    },
  });

  // Seed default leave quotas
  const defaultQuotas: Array<{ leaveType: LeaveType; totalQuota: number }> = [
    { leaveType: LeaveType.ANNUAL, totalQuota: 10 },
    { leaveType: LeaveType.SICK, totalQuota: 6 },
    { leaveType: LeaveType.COMPENSATORY, totalQuota: 1 },
    { leaveType: LeaveType.MENSTRUAL, totalQuota: 2 },
    { leaveType: LeaveType.UNPAID, totalQuota: 30 },
  ];

  for (const user of [aththar, asta, margareth]) {
    for (const q of defaultQuotas) {
      await prisma.leaveBalance.upsert({
        where: {
          userId_leaveType_year: {
            userId: user.id,
            leaveType: q.leaveType,
            year: currentYear,
          },
        },
        update: {},
        create: {
          userId: user.id,
          leaveType: q.leaveType,
          year: currentYear,
          totalQuota: q.totalQuota,
          usedQuota: 0,
        },
      });
    }
  }

  // Seed 2 recent completed timesheets for Aththar
  const sampleShifts = [
    {
      daysBack: 1,
      inH: 7,
      inM: 59,
      outH: 17,
      outM: 20,
      punctuality: Punctuality.ON_TIME,
      arrangement: WorkArrangement.OFFICE,
      notes: "Product roadmap alignment",
    },
    {
      daysBack: 2,
      inH: 8,
      inM: 5,
      outH: 17,
      outM: 10,
      punctuality: Punctuality.ON_TIME,
      arrangement: WorkArrangement.REMOTE,
      notes: "Sprint planning & spec review",
    },
  ];

  for (const shift of sampleShifts) {
    const clockIn = daysAgo(shift.daysBack, shift.inH, shift.inM);
    const clockOut = daysAgo(shift.daysBack, shift.outH, shift.outM);
    const workDate = formatDateKey(clockIn);

    await prisma.attendanceRecord.upsert({
      where: { userId_workDate: { userId: aththar.id, workDate } },
      update: {},
      create: {
        userId: aththar.id,
        workDate,
        clockInAt: clockIn,
        clockOutAt: clockOut,
        status: AttendanceStatus.FINISHED,
        punctuality: shift.punctuality,
        workArrangement: shift.arrangement,
        notes: shift.notes,
        totalBreakMinutes: 60,
      },
    });
  }

  const existingLeaveCount = await prisma.leaveRequest.count({
    where: { userId: aththar.id },
  });
  if (existingLeaveCount === 0) {
    const leaveDate = daysFromNowKey(5);
    await prisma.leaveRequest.create({
      data: {
        userId: aththar.id,
        leaveType: LeaveType.ANNUAL,
        startDate: leaveDate,
        endDate: leaveDate,
        isHalfDay: false,
        daysCount: 1,
        reason: "Family errand scheduled for Friday.",
        status: RequestStatus.PENDING,
      },
    });
  }

  const existingOvertimeCount = await prisma.overtimeRequest.count({
    where: { userId: aththar.id },
  });
  if (existingOvertimeCount === 0) {
    await prisma.overtimeRequest.create({
      data: {
        userId: aththar.id,
        workDate: formatDateKey(daysAgo(1, 17, 0)),
        startTime: "17:30",
        endTime: "19:30",
        durationMinutes: 120,
        reason: "Finalized product release requirements.",
        status: RequestStatus.PENDING,
      },
    });
  }

  console.log("Seeded Aththar Astaghfiranza (USER) and Asta Muhammad (ADMIN_HR).");
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
