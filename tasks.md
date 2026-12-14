# tasks.md — Active Backlog & Slice Checklist

Track immediate `[TBD]` blockers and slice execution tasks here. Keep only actionable items; move completed specs into `spec.md` and decisions into `decisions.md`.

---

## Pre-Slice 0: Decisions (Locked in `decisions.md`)
- [x] `DEC-01`: Choose tech stack (Next.js App Router + TypeScript + Tailwind + Prisma/SQLite + Vitest/Playwright).
- [x] `DEC-02`: Confirm MVP form factor (Responsive Web App).
- [x] `DEC-03`: Decide Face Scan verification behavior for Clock In (Skipped for MVP).
- [x] `DEC-04`: Decide Admin/HR personal Clock In/Out (Single account with Admin/HR + personal Employee access).
- [x] `DEC-05`: Define shift start/end times (`08:00–17:00`, `15 min` grace) and incomplete shift handling.
- [x] `DEC-06`: Define leave date/half-day rules, quota reservation/deduction, and overtime limits (`0.5h–8h`).
- [x] `DEC-07`: Confirm Marketing Landing Page (`1:5390`) is post-MVP.

---

## Slice 0: Foundation, Design Tokens & App Shell
- [x] Scaffold project repository and TypeScript/lint/test config.
- [x] Extract brand colors, `Elms Sans` font, spacing, and radii from Figma `Guidelines` (`1:1426`) into theme tokens.
- [x] Build shared UI primitives (`Button`, `Card`, `Badge`, `Input`, `Textarea`, `Banner`, `EmptyState`, `Skeleton`).
- [x] Build `User` responsive shell and `Admin/HR` desktop sidebar shell.

## Slice 1: Auth & User Attendance Loop
- [x] Implement Sign In / Sign Out and role-based routing (`User` / `Admin/HR`).
- [x] Build User Home (`1:3841`) with live shift state (`Prepare to Work`, `Working`, `On Break`, `Clocked Out`).
- [x] Build Clock-In Work Arrangement & Notes form (`1:4103`, skipping Face Scan per `DEC-03`).
- [x] Build Break & Clock-Out flow and persist real Timesheets.

## Slice 2: Leave Management Loop
- [x] Build User Leave Request form (`1:5086`) + **Date Range picker** + file upload + Leave History.
- [x] Build Admin/HR Pending Leave Approval queue + Approve/Reject with reason.

## Slice 3: Overtime Loop
- [x] Build User Overtime Request form + Overtime History.
- [x] Build Admin/HR Pending Overtime Approval queue + Approve/Reject with reason.

## Slice 4: Admin/HR Dashboard & Monitoring
- [x] Wire live KPIs, `Weekly Attendance` chart, and `Probation Ending Soon` on `HRIS Desktop` (`1:4168`).
- [x] Build Admin/HR Attendance Logs and User Full Timesheets view.

## Slice 5: Employee Directory & Polish
- [x] Build Admin/HR Employee Directory (CRUD + quotas + probation dates).
- [x] Build User Profile & Sign Out view.
- [x] Run full anti-slop, accessibility, responsive, and error-state QA.
