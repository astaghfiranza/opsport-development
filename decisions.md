# decisions.md — Solo Product & Architecture Decision Log

Record confirmed decisions here as `[TBD]` items are resolved. Never guess or overwrite an existing decision silently—append or update with the date and rationale.

---

## Decision Status Summary

| ID | Topic | Status | Decision |
| :--- | :--- | :--- | :--- |
| `DEC-01` | Tech Stack (Frontend / Backend / DB) | **Decided** | Next.js (App Router) + TypeScript (`strict`) + Tailwind CSS + Prisma ORM (SQLite local, PostgreSQL-ready) + Vitest/Playwright. |
| `DEC-02` | Target Form Factor for MVP | **Decided** | Responsive Web App (mobile-first User UI at `375px+`, desktop Admin/HR UI at `1280px+`, tablet `768px`). |
| `DEC-03` | Face Scan Verification Behavior | **Decided** | Skipped for MVP (`1:5180` omitted). Clock In proceeds directly to Work Arrangement & Notes, with a pluggable verification hook. |
| `DEC-04` | Admin/HR Personal Clock-In | **Decided** | Single account per person: Admin/HR has one login with access to both Admin/HR Console and personal Attendance/Requests. |
| `DEC-05` | Shift & Late/Absent Rules | **Decided** | Default shift `08:00–17:00` with `15 min` grace period (`<= 08:15` On Time, `> 08:15` Late); previous unclosed shifts flagged `Incomplete`. |
| `DEC-06` | Leave & Overtime Business Rules | **Decided** | Date range + Half/Full day; quota deducted on Approval (pending requests reserve quota); User can cancel `Pending` requests; Overtime `0.5h–8h`. |
| `DEC-07` | Marketing Landing Page in MVP | **Decided** | Post-MVP (`Desktop - 2` `1:5390` deferred). Root `/` routes directly to Login / active role workspace. |
| `DEC-08` | Overtime vs Leave Independence | **Decided** | Overtime does not auto-credit Compensatory Leave; quotas are managed manually by Admin/HR. |
| `DEC-09` | Timezone & Working Hours | **Decided** | Single organization timezone + configurable shift start/end and grace period in Organization Settings. |
| `DEC-10` | Public Holidays in Leave Days | **Decided** | Public holidays are excluded from business-day leave counts; managed by Admin/HR. |
| `DEC-11` | Employee Archiving | **Decided** | Soft-delete via `isActive: false` (blocks sign-in while preserving historical records). |

---

## Decision Log

### DEC-01: Tech Stack
- **Date**: 2026-12-14
- **Status**: Decided
- **Choice**: Next.js (App Router) + TypeScript (`strict: true`) + Tailwind CSS + Prisma ORM + SQLite (local dev) / PostgreSQL (production) + HTTP-only signed session cookies + Vitest & Playwright.
- **Rationale**: Single full-stack TypeScript codebase ideal for solo development, strong server-side role enforcement, zero external DB friction locally via SQLite, and clean production upgrade path to Postgres.
- **Impact**: `README.md`, `slices.md` (Slice 0), `tasks.md`.

### DEC-02: Target Form Factor
- **Date**: 2026-12-14
- **Status**: Decided
- **Choice**: Responsive Web App (`375px+` mobile-first for User, `768px` tablet, `1280px+` desktop for Admin/HR).
- **Rationale**: Covers both mobile employee workflows and desktop HR workflows in one deployable app without native app-store overhead.
- **Impact**: `AGENTS.md`, `spec.md`, Slice 0 shells.

### DEC-03: Face Scan Verification
- **Date**: 2026-12-14
- **Status**: Decided
- **Choice**: Skip Face Scan (`1:5180`) for MVP. User `Clock In` transitions directly to Work Arrangement + Notes (`1:4103`), while keeping a `verificationMethod` field in the attendance model for future camera/face integration.
- **Rationale**: Avoids camera/liveness complexity in MVP while keeping the schema extensible.
- **Impact**: `spec.md`, `slices.md` (Slice 1), `tasks.md`.

### DEC-04: Admin/HR Personal Clock-In (Single Account)
- **Date**: 2026-12-14
- **Status**: Decided
- **Choice**: Single account per person. An `ADMIN_HR` user is also an employee record and can clock in/out, view own timesheets, and submit personal leave/overtime requests from one account (via the Dashboard personal status card and a role-view switcher).
- **Rationale**: Industry-standard HRIS practice (one identity per employee); avoids forcing HR staff to maintain two separate logins.
- **Impact**: `spec.md` Role Matrix, Slice 1 & Slice 4.

### DEC-05: Shift & Attendance Rules
- **Date**: 2026-12-14
- **Status**: Decided
- **Choice**: Default shift `08:00–17:00` (local org timezone), `15 min` grace period (`<= 08:15` = `On Time`, `> 08:15` = `Late`, no clock-in = `Absent`). Unclosed shifts from prior days are marked `Incomplete` so they don't block today's clock-in.
- **Rationale**: Matches the `8:01 AM` / `8:05 AM` on-time timestamps shown in Figma while preventing stuck shift states.
- **Impact**: `spec.md`, Slice 1 & Slice 4.

### DEC-06: Leave & Overtime Business Rules
- **Date**: 2026-12-14
- **Status**: Decided
- **Choice**:
  - **Leave**: Date range picker + Full/Half-day toggle; quota is **reserved** while `Pending` and **deducted** on `Approved`; Users can cancel `Pending` requests; `More` includes `Unpaid Leave`. Supporting file upload is optional (recommended for Sick Leave > 1 day).
  - **Overtime**: Date + Start/End time (`0.5h` min, `8h` max per request) + required reason; Users can cancel `Pending` requests.
- **Rationale**: Prevents double-spending leave quotas while keeping submission friction low.
- **Impact**: `spec.md`, Slice 2 & Slice 3.

### DEC-07: Marketing Landing Page
- **Date**: 2026-12-14
- **Status**: Decided
- **Choice**: Defer `Desktop - 2` (`1:5390`) to post-MVP. Root `/` routes to `/login` (or `/app` / `/admin` when authenticated).
- **Rationale**: Focuses MVP effort on core end-to-end HRIS workflows.
- **Impact**: `spec.md`, `slices.md` (Slice 5).
