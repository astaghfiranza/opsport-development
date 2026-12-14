# slices.md — Vertical Slice Delivery Plan

Each slice delivers a complete, testable end-to-end capability (UI + state + API/persistence + role permissions + empty/loading/error/success states).
---

---

## Slice 0: Foundation, Design Tokens & App Shell
**Goal**: Establish a clean codebase, design system tokens from Figma `Guidelines` (`1:1426`), and role-aware navigation shells without building full features yet.
- **Scope**:
  - Initialize Next.js (App Router) + TypeScript (`strict: true`) + Tailwind CSS + Prisma (SQLite local, Postgres-ready) + Vitest/Playwright (`DEC-01`).
  - Configure `Elms Sans` typography, color tokens (primary blue, bright blue, neutrals, semantic status colors), spacing, and radii.
  - Build core UI primitives (`Button`, `Card`, `Badge`, `Input`, `Textarea`, `Select`, `Modal/Drawer`, `Banner`, `EmptyState`).
  - Build responsive navigation shells:
    - **User Shell**: Mobile-first bottom nav + desktop-compatible container.
    - **Admin/HR Shell**: Left sidebar rail + top header (`Dashboard Overview`, search, sync/status indicator, profile/logout).
- **Exit Criteria**: App builds cleanly; Storybook/preview or route shell renders both role layouts with zero console errors.

---

## Slice 1: Authentication & User Attendance Loop (Clock In / Break / Clock Out)
**Goal**: Complete the core daily attendance loop for **User**.
- **Figma Coverage**: `1:3841` (User Home), `1:4103` (Clock In Form) + missing `Break` & `Clock Out` states (`1:5180` Face Scan skipped per `DEC-03`).
- **Scope**:
  - Sign In / Sign Out + role-based redirect (`User` vs `Admin/HR`; single account per person per `DEC-04`).
  - User Home: greeting, 7-day strip, live activity card (`Prepare to Work` → `Working` → `On Break` → `Clocked Out`).
  - Clock-In flow: `Work Arrangement` (`Office`, `Remote`, `Business Trip`, `Field`), `Additional Notes`, submit (with extensible `verificationMethod` hook).
  - Break & Clock-Out actions with confirmation and worked-hours summary.
  - Recent `Timesheets` list on Home with real persisted records.
- **Exit Criteria**: A User can sign in, clock in, take a break, clock out, and see the persisted timesheet entry with all loading/error/empty/success states.

---

## Slice 2: Leave Management Loop (User Request ↔ Admin/HR Approval)
**Goal**: Complete the end-to-end Leave workflow across **User** and **Admin/HR**.
- **Figma Coverage**: `1:5086` (Leave Request) + `1:4168` (`Pending Leave Approval` KPI) + missing Date Picker, Leave History, and Admin/HR Approval Queue.
- **Scope**:
  - **User**: Leave Request form with Leave Type + live Quota, **Date Range / Duration picker**, Supporting file upload (`[TBD-05]`), Notes, Submit.
  - **User**: Leave History & Status list (`Pending`, `Approved`, `Rejected`) + cancel pending (`[TBD-05]`).
  - **Admin/HR**: `Pending Leave Approval` queue (filterable list, request detail drawer, supporting file preview, Approve / Reject with reason).
  - Automatic quota update and live count sync on Admin/HR Dashboard.
- **Exit Criteria**: User submits a dated leave request; Admin/HR approves/rejects it; User sees updated status and remaining quota.

---

## Slice 3: Overtime Loop (User Request ↔ Admin/HR Approval)
**Goal**: Complete the end-to-end Overtime workflow across **User** and **Admin/HR**.
- **Figma Coverage**: `1:3841` (`Overtime Request` entry) + `1:4168` (`Pending Overtime Approval` KPI) + missing Overtime Request & Approval screens.
- **Scope**:
  - **User**: Overtime Request form (date, start/end time, calculated duration, reason) + Overtime History/Status list.
  - **Admin/HR**: `Pending Overtime Approval` queue (list, detail drawer, Approve / Reject with reason).
  - Live pending count sync on Admin/HR Dashboard.
- **Exit Criteria**: User submits overtime; Admin/HR approves/rejects it; both roles see consistent status.

---

## Slice 4: Admin/HR Dashboard, Attendance Monitoring & Full Timesheets
**Goal**: Replace static showcase numbers on `HRIS Desktop` (`1:4168`) with live operational data.
- **Figma Coverage**: `1:4168` (KPIs, Weekly Attendance Chart, Probation Ending Soon) + missing Attendance Logs & Full Timesheets.
- **Scope**:
  - **Admin/HR Dashboard**: Live `Office Attendance`, `On-Target Employees`, `New Employees (This Month)`, `Average Employee Tenure`, `Weekly Attendance` stacked chart (`On Time`, `Late`, `Absent`), `Probation Ending Soon` list.
  - **Admin/HR Attendance Logs**: Filterable daily/weekly employee attendance table (status, work arrangement, clock-in/out times).
  - **User Full Timesheets**: Filterable monthly timesheet view + day detail.
- **Exit Criteria**: All dashboard metrics and charts compute from real database records (with clean empty states when data is sparse).

---

## Slice 5: Employee Directory, Quotas & Client-Ready Polish
**Goal**: Enable Admin/HR to manage employees and harden the MVP for client handoff.
- **Scope**:
  - **Admin/HR Employee Directory**: Searchable employee list, Add/Edit employee, department, join date / probation end date, role (`User` / `Admin/HR`), and leave quota management.
  - **User Profile & Settings**: View profile, shift info, sign out.
  - **Optional Marketing Landing Page** (`1:5390` `Desktop - 2`) if included in MVP (`[TBD-06]`).
  - Full accessibility, responsive QA, error-boundary, and anti-slop audit.
- **Exit Criteria**: Admin/HR can onboard a new employee, who can immediately sign in and use Slices 1–4.
