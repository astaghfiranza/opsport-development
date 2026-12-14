"use client";

import * as React from "react";
import Link from "next/link";
import { Plus, Pencil, Users, X, Archive, RotateCcw } from "lucide-react";
import type { EmploymentType, LeaveType, Role } from "@prisma/client";
import { AdminShell } from "@/components/shell/admin-shell";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Banner } from "@/components/ui/banner";
import { EmptyState } from "@/components/ui/empty-state";
import { TableSkeleton } from "@/components/ui/skeleton-presets";

interface EmployeeItem {
  id: string;
  name: string;
  email: string;
  role: Role;
  isActive: boolean;
  employmentType: EmploymentType;
  department: string;
  jobTitle: string;
  joinDate: string;
  employmentEnd: string | null;
  probationEnd: string | null;
  leaveBalances: Array<{
    leaveType: LeaveType;
    totalQuota: number;
    usedQuota: number;
  }>;
}

const EMPLOYMENT_LABELS: Record<EmploymentType, string> = {
  FULL_TIME: "Full Time",
  CONTRACT: "Contract",
  PROBATION: "Probation",
};

function todayInput(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export default function AdminEmployeesPage() {
  const [query, setQuery] = React.useState("");
  const [employees, setEmployees] = React.useState<EmployeeItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState<string | null>(null);

  // Add Employee drawer state
  const [showAdd, setShowAdd] = React.useState(false);
  const [newName, setNewName] = React.useState("");
  const [newEmail, setNewEmail] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [newDepartment, setNewDepartment] = React.useState("Operations");
  const [newJobTitle, setNewJobTitle] = React.useState("Team Member");
  const [newRole, setNewRole] = React.useState<Role>("USER");
  const [newEmploymentType, setNewEmploymentType] =
    React.useState<EmploymentType>("FULL_TIME");
  const [newStartDate, setNewStartDate] = React.useState(todayInput);
  const [newEndDate, setNewEndDate] = React.useState("");
  const [addLoading, setAddLoading] = React.useState(false);

  // Edit Employee & Quotas drawer state
  const [editing, setEditing] = React.useState<EmployeeItem | null>(null);
  const [editName, setEditName] = React.useState("");
  const [editEmail, setEditEmail] = React.useState("");
  const [editDepartment, setEditDepartment] = React.useState("");
  const [editJobTitle, setEditJobTitle] = React.useState("");
  const [editRole, setEditRole] = React.useState<Role>("USER");
  const [editEmploymentType, setEditEmploymentType] =
    React.useState<EmploymentType>("FULL_TIME");
  const [editStartDate, setEditStartDate] = React.useState("");
  const [editEndDate, setEditEndDate] = React.useState("");
  const [editNewPassword, setEditNewPassword] = React.useState("");
  const [editAnnual, setEditAnnual] = React.useState("10");
  const [editSick, setEditSick] = React.useState("6");
  const [editCompensatory, setEditCompensatory] = React.useState("1");
  const [editMenstrual, setEditMenstrual] = React.useState("2");
  const [editLoading, setEditLoading] = React.useState(false);

  const loadEmployees = React.useCallback(async (search: string) => {
    setLoading(true);
    setError(null);
    try {
      const qs = search.trim() ? `?q=${encodeURIComponent(search.trim())}` : "";
      const res = await fetch(`/api/admin/employees${qs}`, { cache: "no-store" });
      if (!res.ok) throw new Error("Unable to load employees.");
      const data = (await res.json()) as { employees: EmployeeItem[] };
      setEmployees(data.employees);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load employees.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadEmployees(query);
  }, [query, loadEmployees]);

  async function handleAddEmployee(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    setAddLoading(true);

    const requiresEnd =
      newEmploymentType === "CONTRACT" || newEmploymentType === "PROBATION";

    try {
      const res = await fetch("/api/admin/employees", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newName,
          email: newEmail,
          password: newPassword,
          department: newDepartment,
          jobTitle: newJobTitle,
          role: newRole,
          employmentType: newEmploymentType,
          joinDate: newStartDate,
          employmentEnd: requiresEnd ? newEndDate || null : null,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Unable to create employee.");
        setAddLoading(false);
        return;
      }

      setShowAdd(false);
      setNewName("");
      setNewEmail("");
      setNewPassword("");
      setNewEndDate("");
      setNewEmploymentType("FULL_TIME");
      setFeedback("Employee created with default leave quotas.");
      await loadEmployees(query);
    } catch {
      setError("Network error while creating employee.");
    } finally {
      setAddLoading(false);
    }
  }

  function startEdit(emp: EmployeeItem) {
    setShowAdd(false);
    setEditing(emp);
    setEditName(emp.name);
    setEditEmail(emp.email);
    setEditDepartment(emp.department);
    setEditJobTitle(emp.jobTitle);
    setEditRole(emp.role);
    setEditEmploymentType(emp.employmentType);
    setEditStartDate(emp.joinDate.slice(0, 10));
    const end = emp.employmentEnd ?? emp.probationEnd;
    setEditEndDate(end ? end.slice(0, 10) : "");
    setEditNewPassword("");
    const getQuota = (t: LeaveType, fallback: number) =>
      String(emp.leaveBalances.find((b) => b.leaveType === t)?.totalQuota ?? fallback);
    setEditAnnual(getQuota("ANNUAL", 10));
    setEditSick(getQuota("SICK", 6));
    setEditCompensatory(getQuota("COMPENSATORY", 1));
    setEditMenstrual(getQuota("MENSTRUAL", 2));
  }

  async function handleSaveEdit(e: React.FormEvent) {
    if (!editing) return;
    e.preventDefault();
    setError(null);
    setFeedback(null);
    setEditLoading(true);

    const requiresEnd =
      editEmploymentType === "CONTRACT" || editEmploymentType === "PROBATION";

    try {
      const res = await fetch(`/api/admin/employees/${editing.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editName,
          email: editEmail,
          department: editDepartment,
          jobTitle: editJobTitle,
          role: editRole,
          employmentType: editEmploymentType,
          joinDate: editStartDate,
          employmentEnd: requiresEnd ? editEndDate || null : null,
          ...(editNewPassword.trim() ? { newPassword: editNewPassword.trim() } : {}),
          quotas: {
            ANNUAL: Number(editAnnual),
            SICK: Number(editSick),
            COMPENSATORY: Number(editCompensatory),
            MENSTRUAL: Number(editMenstrual),
          },
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Unable to update employee.");
        setEditLoading(false);
        return;
      }

      setEditing(null);
      setFeedback("Employee profile and leave quotas updated.");
      await loadEmployees(query);
    } catch {
      setError("Network error while updating employee.");
    } finally {
      setEditLoading(false);
    }
  }

  async function handleToggleActive(emp: EmployeeItem) {
    setError(null);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/employees/${emp.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !emp.isActive }),
      });
      if (!res.ok) throw new Error("Unable to update employee status.");
      setFeedback(
        emp.isActive
          ? `${emp.name} has been archived and can no longer sign in.`
          : `${emp.name} has been reactivated.`
      );
      await loadEmployees(query);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update employee status.");
    }
  }

  return (
    <AdminShell
      title="Employee Directory"
      subtitle="Manage employee profiles, employment types, roles, and leave quotas"
      lastSyncedLabel={`${employees.length} employee(s)`}
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="w-full sm:max-w-sm">
            <Input
              label="Search Employees"
              placeholder="Name, email, or department..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <Button
            variant="primary"
            onClick={() => {
              setEditing(null);
              setShowAdd(true);
            }}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Employee
          </Button>
        </div>

        {feedback && <Banner variant="success">{feedback}</Banner>}
        {error && <Banner variant="error">{error}</Banner>}

        {/* Directory Table */}
        {loading ? (
          <TableSkeleton rows={4} />
        ) : employees.length === 0 ? (
          <EmptyState
            icon={<Users className="h-5 w-5" />}
            title="No employees found"
            description="Adjust your search query or add a new employee to get started."
          />
        ) : (
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-ops-border bg-ops-bg text-xs font-semibold text-ops-text-muted">
                  <tr>
                    <th className="px-4 py-3">Employee</th>
                    <th className="px-4 py-3">Department &amp; Title</th>
                    <th className="px-4 py-3">Employment</th>
                    <th className="px-4 py-3">Start / End Date</th>
                    <th className="px-4 py-3">Leave Quota</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ops-border/70">
                  {employees.map((emp) => {
                    const trackedBalances = emp.leaveBalances.filter(
                      (b) => b.leaveType !== "UNPAID"
                    );
                    const totalRemaining = trackedBalances.reduce(
                      (sum, b) => sum + Math.max(0, b.totalQuota - b.usedQuota),
                      0
                    );
                    const totalQuota = trackedBalances.reduce(
                      (sum, b) => sum + b.totalQuota,
                      0
                    );
                    const endDate =
                      emp.employmentType === "FULL_TIME"
                        ? null
                        : emp.employmentEnd ?? emp.probationEnd;

                    return (
                      <tr
                        key={emp.id}
                        className={emp.isActive ? "hover:bg-ops-bg/60" : "opacity-60 bg-ops-bg/40"}
                      >
                        <td className="px-4 py-3">
                          <Link
                            href={`/admin/employees/${emp.id}`}
                            className="font-semibold text-ops-primary hover:underline"
                          >
                            {emp.name}
                          </Link>
                          <p className="text-xs text-ops-text-muted">{emp.email}</p>
                        </td>
                        <td className="px-4 py-3 text-xs text-ops-text">
                          <p className="font-medium">{emp.department}</p>
                          <p className="text-ops-text-muted">{emp.jobTitle}</p>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1.5">
                            <Badge variant={emp.role === "ADMIN_HR" ? "info" : "neutral"}>
                              {emp.role === "ADMIN_HR" ? "Admin/HR" : "User"}
                            </Badge>
                            <Badge variant="neutral">
                              {EMPLOYMENT_LABELS[emp.employmentType]}
                            </Badge>
                            {!emp.isActive && <Badge variant="danger">Archived</Badge>}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs text-ops-text-muted">
                          <p>{emp.joinDate.slice(0, 10)}</p>
                          {endDate && <p>→ {endDate.slice(0, 10)}</p>}
                        </td>
                        <td className="px-4 py-3 text-xs font-medium text-ops-text">
                          {trackedBalances.length > 0 ? `${totalRemaining} / ${totalQuota} days` : "—"}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            <Button variant="ghost" size="sm" onClick={() => startEdit(emp)}>
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                              Edit
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => void handleToggleActive(emp)}
                            >
                              {emp.isActive ? (
                                <>
                                  <Archive className="h-3.5 w-3.5 text-ops-danger" aria-hidden="true" />
                                  Archive
                                </>
                              ) : (
                                <>
                                  <RotateCcw className="h-3.5 w-3.5 text-ops-success" aria-hidden="true" />
                                  Restore
                                </>
                              )}
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </div>

      {/* Add Employee Slide-Over Drawer */}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/30 backdrop-blur-xs">
          <div className="ops-drawer-enter h-full w-full max-w-md overflow-y-auto bg-ops-surface p-6 shadow-[var(--shadow-float)] space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-ops-text">Add New Employee</h2>
              <button
                type="button"
                aria-label="Close drawer"
                onClick={() => setShowAdd(false)}
                className="text-ops-text-muted hover:text-ops-text cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleAddEmployee} className="space-y-3.5">
              <Input
                label="Full Name"
                required
                placeholder="e.g., Alex Morgan"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
              />
              <Input
                label="Work Email"
                type="email"
                required
                placeholder="alex@opsport.app"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
              />
              <Input
                label="Temporary Password"
                type="password"
                required
                minLength={6}
                placeholder="Minimum 6 characters"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
              <Input
                label="Department"
                required
                value={newDepartment}
                onChange={(e) => setNewDepartment(e.target.value)}
              />
              <Input
                label="Job Title"
                required
                value={newJobTitle}
                onChange={(e) => setNewJobTitle(e.target.value)}
              />
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="new-role" className="text-sm font-medium text-ops-text">
                    Role
                  </label>
                  <select
                    id="new-role"
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value as Role)}
                    className="min-h-[44px] rounded-xl border border-ops-border bg-ops-surface px-3 text-sm text-ops-text"
                  >
                    <option value="USER">User (Employee)</option>
                    <option value="ADMIN_HR">Admin/HR</option>
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="new-emp-type" className="text-sm font-medium text-ops-text">
                    Employment Type
                  </label>
                  <select
                    id="new-emp-type"
                    value={newEmploymentType}
                    onChange={(e) => setNewEmploymentType(e.target.value as EmploymentType)}
                    className="min-h-[44px] rounded-xl border border-ops-border bg-ops-surface px-3 text-sm text-ops-text"
                  >
                    <option value="FULL_TIME">Full Time</option>
                    <option value="CONTRACT">Contract</option>
                    <option value="PROBATION">Probation</option>
                  </select>
                </div>
              </div>

              <Input
                label="Start Date"
                type="date"
                required
                value={newStartDate}
                onChange={(e) => setNewStartDate(e.target.value)}
              />

              {(newEmploymentType === "CONTRACT" || newEmploymentType === "PROBATION") && (
                <Input
                  label={
                    newEmploymentType === "CONTRACT" ? "Contract End Date" : "Probation End Date"
                  }
                  type="date"
                  required
                  min={newStartDate}
                  value={newEndDate}
                  onChange={(e) => setNewEndDate(e.target.value)}
                />
              )}

              <div className="flex justify-end gap-2 pt-3">
                <Button variant="ghost" onClick={() => setShowAdd(false)}>
                  Cancel
                </Button>
                <Button type="submit" loading={addLoading}>
                  Create Employee
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Employee & Quotas Slide-Over Drawer */}
      {editing && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/30 backdrop-blur-xs">
          <div className="ops-drawer-enter h-full w-full max-w-md overflow-y-auto bg-ops-surface p-6 shadow-[var(--shadow-float)] space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-ops-text">Edit {editing.name}</h2>
              <button
                type="button"
                aria-label="Close drawer"
                onClick={() => setEditing(null)}
                className="text-ops-text-muted hover:text-ops-text cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-3.5">
              <Input
                label="Full Name"
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
              />
              <Input
                label="Email"
                type="email"
                required
                value={editEmail}
                onChange={(e) => setEditEmail(e.target.value)}
              />
              <Input
                label="Department"
                required
                value={editDepartment}
                onChange={(e) => setEditDepartment(e.target.value)}
              />
              <Input
                label="Job Title"
                required
                value={editJobTitle}
                onChange={(e) => setEditJobTitle(e.target.value)}
              />
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="edit-role" className="text-sm font-medium text-ops-text">
                    Role
                  </label>
                  <select
                    id="edit-role"
                    value={editRole}
                    onChange={(e) => setEditRole(e.target.value as Role)}
                    className="min-h-[44px] rounded-xl border border-ops-border bg-ops-surface px-3 text-sm text-ops-text"
                  >
                    <option value="USER">User (Employee)</option>
                    <option value="ADMIN_HR">Admin/HR</option>
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="edit-emp-type" className="text-sm font-medium text-ops-text">
                    Employment Type
                  </label>
                  <select
                    id="edit-emp-type"
                    value={editEmploymentType}
                    onChange={(e) => setEditEmploymentType(e.target.value as EmploymentType)}
                    className="min-h-[44px] rounded-xl border border-ops-border bg-ops-surface px-3 text-sm text-ops-text"
                  >
                    <option value="FULL_TIME">Full Time</option>
                    <option value="CONTRACT">Contract</option>
                    <option value="PROBATION">Probation</option>
                  </select>
                </div>
              </div>

              <Input
                label="Start Date"
                type="date"
                required
                value={editStartDate}
                onChange={(e) => setEditStartDate(e.target.value)}
              />

              {(editEmploymentType === "CONTRACT" || editEmploymentType === "PROBATION") && (
                <Input
                  label={
                    editEmploymentType === "CONTRACT" ? "Contract End Date" : "Probation End Date"
                  }
                  type="date"
                  required
                  min={editStartDate}
                  value={editEndDate}
                  onChange={(e) => setEditEndDate(e.target.value)}
                />
              )}

              <div className="grid grid-cols-2 gap-3 pt-1">
                <Input
                  label="Annual Quota"
                  type="number"
                  min={0}
                  max={365}
                  step="0.5"
                  value={editAnnual}
                  onChange={(e) => setEditAnnual(e.target.value)}
                />
                <Input
                  label="Sick Quota"
                  type="number"
                  min={0}
                  max={365}
                  step="0.5"
                  value={editSick}
                  onChange={(e) => setEditSick(e.target.value)}
                />
                <Input
                  label="Compensatory Quota"
                  type="number"
                  min={0}
                  max={365}
                  step="0.5"
                  value={editCompensatory}
                  onChange={(e) => setEditCompensatory(e.target.value)}
                />
                <Input
                  label="Menstrual Quota"
                  type="number"
                  min={0}
                  max={365}
                  step="0.5"
                  value={editMenstrual}
                  onChange={(e) => setEditMenstrual(e.target.value)}
                />
              </div>

              <Input
                label="Reset Password (Optional)"
                type="password"
                minLength={6}
                placeholder="Leave blank to keep current password"
                value={editNewPassword}
                onChange={(e) => setEditNewPassword(e.target.value)}
              />

              <div className="flex justify-end gap-2 pt-3">
                <Button variant="ghost" onClick={() => setEditing(null)}>
                  Cancel
                </Button>
                <Button type="submit" loading={editLoading}>
                  Save Changes
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
