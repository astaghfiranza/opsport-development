import { NextResponse } from "next/server";
import { EmploymentType, LeaveType, Role } from "@prisma/client";
import { getCurrentUser, hashPassword } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const DEFAULT_QUOTAS: Array<{ leaveType: LeaveType; totalQuota: number }> = [
  { leaveType: LeaveType.ANNUAL, totalQuota: 10 },
  { leaveType: LeaveType.SICK, totalQuota: 6 },
  { leaveType: LeaveType.COMPENSATORY, totalQuota: 1 },
  { leaveType: LeaveType.MENSTRUAL, totalQuota: 2 },
  { leaveType: LeaveType.UNPAID, totalQuota: 30 },
];

const VALID_EMPLOYMENT_TYPES = new Set<string>(Object.values(EmploymentType));

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role !== "ADMIN_HR") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim() ?? "";
  const year = new Date().getFullYear();

  const employees = await prisma.user.findMany({
    where: q
      ? {
          OR: [
            { name: { contains: q } },
            { email: { contains: q } },
            { department: { contains: q } },
            { jobTitle: { contains: q } },
          ],
        }
      : undefined,
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      employmentType: true,
      department: true,
      jobTitle: true,
      joinDate: true,
      employmentEnd: true,
      probationEnd: true,
      leaveBalances: {
        where: { year },
        select: {
          leaveType: true,
          totalQuota: true,
          usedQuota: true,
        },
      },
    },
  });

  return NextResponse.json({ employees });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role !== "ADMIN_HR") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
    const body = (await request.json()) as {
      name?: string;
      email?: string;
      password?: string;
      role?: Role;
      employmentType?: EmploymentType;
      department?: string;
      jobTitle?: string;
      joinDate?: string;
      employmentEnd?: string | null;
    };

    const name = body.name?.trim() ?? "";
    const email = body.email?.trim().toLowerCase() ?? "";
    const password = body.password?.trim() ?? "";
    const department = body.department?.trim() || "Operations";
    const jobTitle = body.jobTitle?.trim() || "Team Member";
    const role = body.role === "ADMIN_HR" ? Role.ADMIN_HR : Role.USER;
    const employmentType = VALID_EMPLOYMENT_TYPES.has(body.employmentType ?? "")
      ? (body.employmentType as EmploymentType)
      : EmploymentType.FULL_TIME;

    if (!name || !email || !email.includes("@")) {
      return NextResponse.json(
        { error: "Valid name and email are required." },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: "Temporary password must be at least 6 characters." },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "An employee with this email already exists." },
        { status: 409 }
      );
    }

    const joinDate = body.joinDate ? new Date(body.joinDate) : new Date();
    const requiresEndDate =
      employmentType === EmploymentType.CONTRACT ||
      employmentType === EmploymentType.PROBATION;
    const employmentEnd =
      requiresEndDate && body.employmentEnd ? new Date(body.employmentEnd) : null;

    if (requiresEndDate && employmentEnd && employmentEnd <= joinDate) {
      return NextResponse.json(
        { error: "End date must be after start date." },
        { status: 400 }
      );
    }

    const year = new Date().getFullYear();

    const created = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash: hashPassword(password),
        role,
        employmentType,
        department,
        jobTitle,
        joinDate,
        employmentEnd,
        probationEnd: employmentType === EmploymentType.PROBATION ? employmentEnd : null,
        leaveBalances: {
          create: DEFAULT_QUOTAS.map((q) => ({
            leaveType: q.leaveType,
            totalQuota: q.totalQuota,
            usedQuota: 0,
            year,
          })),
        },
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        employmentType: true,
        department: true,
        jobTitle: true,
        joinDate: true,
        employmentEnd: true,
      },
    });

    return NextResponse.json({ employee: created }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Unable to create employee. Please try again." },
      { status: 500 }
    );
  }
}
