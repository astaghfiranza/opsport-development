# AGENTS.md — Engineering Rules & Anti-Slop Quality Gates

This file defines the non-negotiable engineering, design-translation, and quality standards for building OpsPort. Every human or AI agent working in this repository must follow these rules.

---

## 1. Core Working Principles

1. **No Guessing on Business Rules**: Any unconfirmed rule, missing screen, or undecided stack choice must be marked `[TBD]` in `spec.md` / `decisions.md` and confirmed before implementation—never silently invented.
2. **Vertical Slices Over Horizontal Layers**: Build end-to-end working slices (UI + state + persistence + role permissions) one slice at a time. Never build disconnected static screens.
3. **Preserve Documentation Integrity**: Keep `spec.md`, `slices.md`, `decisions.md`, and `tasks.md` in sync whenever scope or decisions change.

---

## 2. Anti-Slop Quality Gates (UI, UX & Copy)

To keep OpsPort client-ready and free of "AI slop":

1. **Zero Placeholder or Showcase Copy**:
   - Never ship generic template text (e.g., *"A technology lab driven by curiosity..."* or *"This is a subheadline of the headline"*).
   - Fix all grammar/typos found in Figma before shipping (e.g., `"Write a notes here"` → `"Add optional notes..."`, `"Writes a notes here..."` → `"Explain the reason for your request..."`, `"You clock in at 8:01 AM"` → `"Clocked in at 8:01 AM"`, `"Target Achieved Employee"` → `"On-Target Employees"`).
2. **Mandatory UI States on Every Interactive View**:
   - Every list, detail view, form, and action must implement:
     - `loading` (skeleton or inline spinner without layout shift)
     - `empty` (clear explanation + primary next action)
     - `error` (human-readable message + retry path)
     - `success` (confirmation feedback / state transition)
     - `disabled` / `unauthorized` (role-gated cleanly)
3. **No Fake Interactivity**:
   - Every visible button, link, tab, filter, and `View all` trigger must either work end-to-end for the current slice or be intentionally omitted/disabled with clear scope. Never leave dead buttons.
4. **Accessible & Predictable Controls**:
   - Keyboard-navigable forms, focus states, visible labels, proper contrast (especially white text on `#0B57D0` / `#1485F7` blue surfaces), and touch-friendly targets (`>= 44px` on mobile).

---

## 3. Figma-to-Code Discipline

1. **Extract Tokens First, Not Hardcoded Hexes**:
   - The showcase Figma file currently has `0` Figma Variables. Before writing UI components, define a clean CSS/theme token layer (colors, typography `Elms Sans`, spacing, radii, shadows) in Slice 0.
2. **Strip Showcase / iOS Kit Wrapper Artifacts**:
   - Figma mobile frames are wrapped inside `Examples/Action Sheet - iPhone` (with iOS Status Bar, Home Indicator, and Bezel). Do **not** generate iOS status bars, bezels, or `Action Sheet` wrapper boilerplate into web/app components.
   - Ignore showcase-only frames (`Cover`, `Thumbnail`, `Apps`, `Phone`, `UI`, `Left`, `Right`, `1 LR`, `Landing Page Mockup`).
3. **Consistent Responsive Layouts**:
   - The `HRIS Desktop` frame (`1:4168`) is `720×450` (scaled for showcase). Implement desktop views at real responsive breakpoints (`1280px+` desktop, `768px` tablet, `375px+` mobile) with proper `max-width` containers and flex/grid rules.
4. **Single Source of Components**:
   - Reuse shared primitives (`Button`, `Card`, `Badge`, `Input`, `Modal/Drawer`, `EmptyState`, `StatusBanner`). Do not duplicate card/button markup across User and Admin/HR views.

---

## 4. Code Quality & Maintainability

- **Strict Typing**: Use TypeScript (`strict: true`) or equivalent strict schema validation for all API payloads and role models.
- **Role Enforcement**: Enforce `User` vs `Admin/HR` permissions in both UI routing and backend/API handlers—never rely on hiding a button alone.
- **Small, Single-Purpose Modules**: Keep components and business-logic helpers focused; extract shared date/time, quota, and status-formatting utilities.
- **Verification Before Done**: Every slice is only complete when typechecks, lint, build, and end-to-end role walkthroughs pass with zero console errors.
