# OpsPort — HRIS & Workforce Operations MVP

OpsPort is a role-based Human Resource Information System (HRIS) for attendance tracking, leave management, overtime requests, and workforce operations across **User** (employee) and **Admin/HR** roles.

This repository is built **solo** from an initial showcase Figma file (`OpsPort-Development`) into a clean, maintainable, client-ready end-to-end MVP.

---

## Documentation Map

Each `.md` file in this repository has a single, non-overlapping purpose:

| File | Purpose |
| :--- | :--- |
| [README.md](./README.md) | Project overview, tech stack, local setup, run/build/deploy instructions, and doc index. |
| [AGENTS.md](./AGENTS.md) | Engineering standards, AI-agent workflow rules, Figma-to-code rules, and anti-slop quality gates. |
| [spec.md](./spec.md) | MVP product specification: Figma audit, UI/UX/product gaps, role matrix, flows, copy rules, states, and `[TBD]` items. |
| [slices.md](./slices.md) | Vertical slice delivery plan (Slice 0 through Slice 5) with acceptance criteria and dependencies. |
| [decisions.md](./decisions.md) | Solo architecture & product decision log (stack, auth, face-scan behavior, leave/overtime rules). |
| [tasks.md](./tasks.md) | Active task checklist and `[TBD]` resolution queue mapped to vertical slices. |

---

## Tech Stack (Locked — see [decisions.md](./decisions.md))

- **Frontend / App Shell**: Next.js (App Router) + TypeScript (`strict: true`) + Tailwind CSS (Responsive Web App: mobile-first User UI + desktop Admin/HR UI)
- **Backend / Database / Auth**: Next.js Route Handlers + Prisma ORM + SQLite (local dev) / PostgreSQL (production) + HTTP-only signed session cookies
- **Testing & Quality**: Vitest (unit/logic) + Playwright (E2E role walkthroughs) + ESLint + TypeScript
- **Design Source**: [OpsPort-Development (Figma)](https://www.figma.com/design/mRs3vwymE87a25tKLFJGJk/OpsPort-Development?node-id=0-1&t=CS1ee6tRIvz9naDc-1)
- **Design System Font**: `Elms Sans` (from Figma Brand Guidelines `1:1426`)
- **Hosting / Deployment**: `[TBD]` (Vercel / Node / Docker compatible)

---

## Proposed Repository Structure

> Structure will be scaffolded once Slice 0 decisions are locked.

```text
opsport/
├── README.md
├── AGENTS.md
├── spec.md
├── slices.md
├── decisions.md
├── tasks.md
├── .agent/                 # Optional local Antigravity skills/workflows (proposed)
├── tools/                  # Optional validation/sync helper scripts (proposed)
└── src/                    # Application source (to be initialized in Slice 0)
```

---

## Local Setup & Run

1. Copy `.env.example` to `.env` (SQLite is pre-configured for local development).
2. Install dependencies and generate Prisma client:
   ```bash
   npm install
   npm run db:generate
   ```
3. Run the development server:
   ```bash
   npm run dev
   ```
4. Quality & verification commands:
   ```bash
   npm run typecheck
   npm run lint
   npm test
   npm run build
   ```

---

## Deployment

- **Target Environment**: `[TBD]`
- **Environment Variables**: `[TBD]`
- **Pre-deploy Checklist**: See quality gates in [AGENTS.md](./AGENTS.md).
