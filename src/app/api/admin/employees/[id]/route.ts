import { NextResponse } from "next/server";
import { EmploymentType, LeaveType, Role } from "@prisma/client";
import { getCurrentUser, hashPassword } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const VALID_EMPLOYMENT_TYPES = new Set<string>(Object.values(EmploymentType));

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role !== "ADMIN_HR") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await context.params;
  const existing = await prisma.user.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Employee not found." }, { status: 404 });
  }

  try {
    const body = (await request.json()) as {
      name?: string;
      email?: string;
      department?: string;
      jobTitle?: string;
      role?: Role;
      employmentType?: EmploymentType;
      isActive?: boolean;
      newPassword?: string;
      joinDate?: string;
      employmentEnd?: string | null;
      quotas?: Partial<Record<LeaveType, number>>;
    };

    const name = body.name?.trim();
    if (name !== undefined && !name) {
      return NextResponse.json({ error: "Name cannot be empty." }, { status: 400 });
    }

    const email = body.email?.trim().toLowerCase();
    if (email !== undefined) {
      if (!email || !email.includes("@")) {
        return NextResponse.json({ error: "Please enter a valid email." }, { status: 400 });
      }
      if (email !== existing.email) {
        const duplicate = await prisma.user.findUnique({ where: { email } });
        if (duplicate) {
          return NextResponse.json(
            { error: "Another employee is already using this email." },
            { status: 409 }
          );
        }
      }
    }

    if (body.newPassword && body.newPassword.length < 6) {
      return NextResponse.json(
        { error: "New password must be at least 6 characters." },
        { status: 400 }
      );
    }

    const nextEmploymentType =
      body.employmentType && VALID_EMPLOYMENT_TYPES.has(body.employmentType)
        ? body.employmentType
        : existing.employmentType;

    const nextJoinDate = body.joinDate ? new Date(body.joinDate) : existing.joinDate;
    const requiresEndDate =
      nextEmploymentType === EmploymentType.CONTRACT ||
      nextEmploymentType === EmploymentType.PROBATION;

    const nextEmploymentEnd = !requiresEndDate
      ? null
      : body.employmentEnd !== undefined
        ? body.employmentEnd
          ? new Date(body.employmentEnd)
          : null
        : existing.employmentEnd;

    if (requiresEndDate && nextEmploymentEnd && nextEmploymentEnd <= nextJoinDate) {
      return NextResponse.json(
        { error: "End date must be after start date." },
        { status: 400 }
      );
    }

    const year = new Date().getFullYear();

    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id },
        data: {
          ...(name ? { name } : {}),
          ...(email ? { email } : {}),
          ...(body.department !== undefined
            ? { department: body.department.trim() || "Operations" }
            : {}),
          ...(body.jobTitle !== undefined
            ? { jobTitle: body.jobTitle.trim() || "Team Member" }
            : {}),
          ...(body.role === "ADMIN_HR" || body.role === "USER"
            ? { role: body.role }
            : {}),
          ...(typeof body.isActive === "boolean" ? { isActive: body.isActive } : {}),
          ...(body.newPassword ? { passwordHash: hashPassword(body.newPassword) } : {}),
          employmentType: nextEmploymentType,
          joinDate: nextJoinDate,
          employmentEnd: nextEmploymentEnd,
          probationEnd:
            nextEmploymentType === EmploymentType.PROBATION ? nextEmploymentEnd : null,
        },
      });

      if (body.quotas) {
        for (const [leaveType, totalQuota] of Object.entries(body.quotas)) {
          if (typeof totalQuota === "number" && totalQuota >= 0 && totalQuota <= 365) {
            await tx.leaveBalance.upsert({
              where: {
                userId_leaveType_year: {
                  userId: id,
                  leaveType: leaveType as LeaveType,
                  year,
                },
              },
              update: { totalQuota },
              create: {
                userId: id,
                leaveType: leaveType as LeaveType,
                year,
                totalQuota,
                usedQuota: 0,
              },
            });
          }
        }
      }
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Unable to update employee." }, { status: 500 });
  }
}
