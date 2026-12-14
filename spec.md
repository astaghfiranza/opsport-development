# spec.md — OpsPort MVP Specification & Figma Audit

**Source Figma**: [OpsPort-Development](https://www.figma.com/design/mRs3vwymE87a25tKLFJGJk/OpsPort-Development?node-id=0-1&t=CS1ee6tRIvz9naDc-1) (`fileKey: mRs3vwymE87a25tKLFJGJk`, Page `0:1` `RAW`)  
**Roles**: `User` (Employee) and `Admin/HR`  
**Status**: Initial Audit & MVP Spec Draft (Pre-Slice 0)

---

## 1. Figma Inventory & Classification

### 1.1 Product & Brand Frames
| Node ID | Figma Name | Role / Surface | Status | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `1:1426` | `Guidelines` | Brand / Tokens | `Needs Improvement` | Shows OpsPort logo mark, blue palette, and `Elms Sans` font family (Thin–Black). `0` Figma Variables defined; lacks spacing, radius, and semantic status tokens. |
| `1:5390` | `Desktop - 2` | Marketing Landing | `Needs Improvement` | Hero ("Better Teams, Better Operations.") + nav. Contains placeholder subheadline copy (*"A technology lab..."*). |
| `1:3841` | `Examples/Action Sheet - iPhone` | User Mobile Home | `Needs Improvement` | Greeting, 7-day strip, `Prepare to Work` / `Clock In` card, Leave/Overtime shortcuts, Timesheets list, 4-tab floating nav. Missing profile/logout, active/break states, and real nav targets. |
| `1:5180` | `Camera` | User Face Scan | `Needs Improvement` | Full-screen camera overlay (*"Almost there, keep your face in the frame"*). Missing back/cancel, permission denied, retry/fallback states. |
| `1:4103` | `Examples/Action Sheet - iPhone` | User Clock-In Form | `Needs Improvement` | Verified banner, 2×2 `Work Arrangement` (`Office`, `Remote`, `Business Trip`, `Field`), notes, `Submit Clock In`. Typo in placeholder; missing back nav and Clock-Out/Break screens. |
| `1:5086` | `Examples/Action Sheet - iPhone` | User Leave Request | `Needs Improvement` | 4 Leave Types with `Quota` (`Annual: 10`, `Sick: 6`, `Compensatory: 1`, `Menstrual: 2`), `More`, `Supporting files`, `Additional Notes`, `Request Leave`. **Missing date range / duration picker**. |
| `1:4168` | `HRIS Desktop` | Admin/HR Dashboard | `Needs Improvement` | 720×450 scaled frame. Left icon rail, `Working` personal card, `Pending Leave Approval (12)`, `Pending Overtime Approval (23)`, 4 KPIs, `Weekly Attendance` chart, `Probation Ending Soon`. All drill-down views missing. |

### 1.2 Showcase-Only Frames (Out of MVP App Scope)
- `1:1349`, `1:1358`, `1:1360` (`Apps` — iOS lockscreen/dock mockups)
- `1:1369`, `1:1378`, `1:1396` (`Thumbnail`, `Cover`)
- `1:2415` (`Phone`), `1:2859` (`UI`), `1:5195` (`Left`), `1:5230` (`Right`), `1:5292` (`1 LR`), `1:6373` (`Landing Page Mockup`)

### 1.3 Missing Screens (`Missing/TBD`)
- **Auth & Account**: Login, Forgot/Reset Password, Role Switch/Redirect, Profile & Logout (mobile).
- **User**:
  - Clock-Out & Break flow (confirmation, worked hours summary, optional notes).
  - Overtime Request form (date, start/end time, duration, reason) + Overtime History/Status list.
  - Leave Request Date Picker + Leave History/Detail view (status: Pending / Approved / Rejected, cancel pending request).
  - Full Timesheets list (filter by month/status, day detail).
- **Admin/HR**:
  - Leave Approval Queue (table/list, filters, employee detail, Approve / Reject with reason).
  - Overtime Approval Queue (table/list, filters, Approve / Reject with reason).
  - Employee Directory (list, search, create/edit employee, role assignment, leave quotas, probation dates).
  - Attendance Monitoring (daily/weekly attendance logs, late/absent breakdown, manual correction `[TBD]`).

---

## 2. Gap Audit (Product Capability, UX & UI)

### 2.1 Product Capability Gaps
1. **Incomplete Core Loops**:
   - **Attendance**: User can initiate `Clock In` in Figma, but there is no mobile `Break` or `Clock Out` flow, and no Admin/HR view to inspect employee attendance records.
   - **Leave**: User can pick a leave type, but **cannot select dates or duration**; Admin/HR sees a `12` badge on `Pending Leave Approval` but has no approval/rejection screen.
   - **Overtime**: Referenced in both User Home (`Overtime Request`) and Admin/HR Dashboard (`Pending Overtime Approval: 23`), but **zero** overtime screens exist for either role.
2. **Role & Permission Boundaries**:
   - `HRIS Desktop` (`1:4168`) mixes a personal `"Working / Break / Clock Out"` card onto the Admin/HR overview. Need to confirm whether Admin/HR also clocks in as an employee `[TBD]`.
   - Access rules for `Admin` vs `HR` (are they one combined `Admin/HR` role for MVP?) `[TBD]`.
3. **Business Rules Undefined (`[TBD]`)**:
   - Face scan requirement: real camera + face/liveness check vs photo capture vs mock verification for MVP `[TBD]`.
   - Leave quota deduction timing (on submit vs on approval) and attachment rules (required for Sick Leave?) `[TBD]`.
   - Shift schedule & late/absent thresholds (e.g., 08:00 AM start, grace period) `[TBD]`.

### 2.2 UX Gaps
1. **Missing Entry/Exit Points**:
   - No Login or role-routing entry point.
   - Mobile screens (`1:4103`, `1:5086`, `1:5180`) lack back buttons or close/cancel affordances.
   - Mobile has no Profile / Settings / Sign Out entry point.
2. **Missing System States**:
   - No `empty` states (e.g., 0 timesheets, 0 pending leave requests, 0 probation endings).
   - No `loading` states (skeletons/spinners during clock-in, file upload, or approval actions).
   - No `error` states (camera permission denied, network failure, validation errors, exceeded leave quota).
   - No `success` states (confirmation toast/screen after Clock In, Leave Request, or Approval).
3. **Unclear Branching & Edge Cases**:
   - What happens if User forgets to Clock Out the previous day? `[TBD]`
   - Can User cancel a `Pending` Leave or Overtime request? `[TBD]`
   - What happens when `More` is tapped on Leave Types (`1:5086`)? `[TBD]`

### 2.3 UI Gaps
1. **No Design Tokens**: `0` Figma Variables; colors, spacing, radii, and shadows are ad-hoc.
2. **Scaled / Non-Standard Artboard**: `HRIS Desktop` (`1:4168`) is `720×450`, causing tiny text and cramped chart proportions if translated 1:1.
3. **Copywriting & Typos**:
   - `"Write a notes here"` (`1:4103`) → `"Add optional notes..."`
   - `"Writes a notes here..."` (`1:5086`) → `"Add reason or notes..."`
   - `"You clock in at 8:01 AM"` (`1:4168`) → `"Clocked in at 8:01 AM"`
   - `"Target Achieved Employee"` (`1:4168`) → `"On-Target Employees"`
   - `"This is a subheadline of the headline"` (in `1:1426` thumbnail / hidden layer `1:2433`) → Remove completely.
   - Landing page `"A technology lab driven by curiosity..."` (`1:5390`) → Replace with OpsPort HRIS value proposition.
4. **Figma Layer Hygiene**:
   - Mobile screens sit inside `Examples/Action Sheet - iPhone` with hidden `Contents` and `Action Sheet - iPhone` instances—must be ignored during code generation.

---

## 3. MVP Role Matrix & End-to-End Flows

### 3.1 Role Matrix
| Capability | User (Employee) | Admin/HR (Single Account) |
| :--- | :--- | :--- |
| Sign In / Sign Out / Session | Yes | Yes |
| Clock In (Work Arrangement + Notes; Face Scan skipped for MVP) | Yes | Yes (Own profile) |
| Break / Clock Out | Yes | Yes (Own profile) |
| View Own Timesheets & Attendance Status | Yes | Yes (Own profile) |
| Submit Leave Request (Type, Dates, File, Notes) | Yes | Yes (Own profile) |
| View / Cancel Own `Pending` Leave Requests | Yes | Yes (Own profile) |
| Submit Overtime Request (Date, Hours, Reason) | Yes | Yes (Own profile) |
| View / Cancel Own `Pending` Overtime Requests | Yes | Yes (Own profile) |
| View HRIS Dashboard KPIs & Charts | No | Yes |
| Review / Approve / Reject Leave Requests | No | Yes |
| Review / Approve / Reject Overtime Requests | No | Yes |
| View & Manage Employee Directory / Quotas | No | Yes |
| Monitor Company-Wide Attendance Logs | No | Yes |

### 3.2 End-to-End MVP Flows
- **User Loop**:
  `Sign In` → `Home Dashboard (Today's Shift + Quick Actions)` → `Clock In (Work Arrangement + Notes)` → `Working State (Break / Clock Out)` → `Timesheets History` | `Request Leave (Type + Date Range + File + Notes)` → `Track / Cancel Pending` | `Request Overtime (Date + Time + Reason)` → `Track / Cancel Pending`.
- **Admin/HR Loop**:
  `Sign In` → `HRIS Dashboard Overview (Personal Status + KPIs + Pending Counts + Weekly Chart + Probation)` → `Pending Leave Queue (Inspect + Approve/Reject)` → `Pending Overtime Queue (Inspect + Approve/Reject)` → `Attendance Monitoring` → `Employee Directory & Quotas` (plus switcher to personal `User` view).

---

## 4. Business Rules & Decision Status (Locked in `decisions.md`)

1. `DEC-01` **Tech Stack**: Next.js (App Router) + TypeScript + Tailwind CSS + Prisma (SQLite local / Postgres prod).
2. `DEC-02` **Form Factor**: Responsive Web App (`375px+` mobile-first User, `1280px+` desktop Admin/HR).
3. `DEC-03` **Face Verification**: Skipped for MVP (`1:5180` omitted); `verificationMethod` kept extensible in schema.
4. `DEC-04` **Admin/HR Personal Attendance**: Single account per person—Admin/HR can clock in/out and submit personal requests under the same login.
5. `DEC-05` **Shift & Attendance Rules**: `08:00–17:00` default shift, `15 min` grace period (`<= 08:15` On Time, `> 08:15` Late), prior unclosed shifts marked `Incomplete`.
6. `DEC-06` **Leave & Overtime Rules**: Date range + Full/Half-day; quota reserved on `Pending` and deducted on `Approved`; `Pending` requests cancellable by User; Overtime `0.5h–8h` per request.
7. `DEC-07` **Landing Page**: Post-MVP (`Desktop - 2` deferred).
