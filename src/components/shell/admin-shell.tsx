"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutGrid,
  BarChart3,
  CalendarDays,
  Clock3,
  Users,
  Smartphone,
  RefreshCw,
  LogOut,
  Settings,
} from "lucide-react";
import { OpsPortLogo } from "@/components/brand/opsport-logo";
import { cn } from "@/lib/cn";

interface AdminShellProps {
  title: string;
  subtitle?: string;
  lastSyncedLabel?: string;
  children: React.ReactNode;
}

const adminNavItems = [
  { href: "/admin", label: "Overview", Icon: LayoutGrid },
  { href: "/admin/attendance", label: "Attendance", Icon: BarChart3 },
  { href: "/admin/leave", label: "Leave Approvals", Icon: CalendarDays },
  { href: "/admin/overtime", label: "Overtime Approvals", Icon: Clock3 },
  { href: "/admin/employees", label: "Employees", Icon: Users },
  { href: "/admin/settings", label: "Settings", Icon: Settings },
];

export function AdminShell({
  title,
  subtitle,
  lastSyncedLabel = "Synced just now",
  children,
}: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [signingOut, setSigningOut] = React.useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="flex h-dvh flex-col md:flex-row overflow-hidden bg-ops-bg text-ops-text">
      {/* Desktop Sidebar Rail */}
      <aside className="hidden md:flex md:h-full md:w-20 lg:w-60 md:shrink-0 md:flex-col md:justify-between md:border-r md:border-ops-border/70 md:bg-ops-surface md:px-3 lg:px-4 md:py-5">
        <div className="flex flex-col gap-6">
          <Link href="/admin" className="flex items-center justify-center lg:justify-start px-1">
            <OpsPortLogo size={28} showWordmark={false} className="lg:hidden" />
            <OpsPortLogo size={28} showWordmark className="hidden lg:inline-flex" />
          </Link>

          <nav aria-label="Admin/HR navigation" className="flex flex-col gap-2">
            {adminNavItems.map(({ href, label, Icon }) => {
              const isActive =
                href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={isActive ? "page" : undefined}
                  title={label}
                  className={cn(
                    "flex min-h-[44px] items-center justify-center lg:justify-start gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-ops-primary text-white shadow-sm"
                      : "bg-ops-tint-neutral/60 text-ops-text-muted hover:bg-ops-tint-neutral hover:text-ops-text"
                  )}
                >
                  <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span className="hidden lg:inline truncate">{label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex flex-col gap-2 border-t border-ops-border/70 pt-4">
          <Link
            href="/app"
            title="Switch to My Workspace (User View)"
            className="flex min-h-[44px] items-center justify-center lg:justify-start gap-3 rounded-2xl bg-ops-tint-soft px-3 py-2.5 text-xs font-medium text-ops-primary hover:bg-ops-tint-soft/80 transition-colors"
          >
            <Smartphone className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="hidden lg:inline truncate">My Workspace</span>
          </Link>
          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            title="Sign out"
            className="flex min-h-[44px] items-center justify-center lg:justify-start gap-3 rounded-2xl bg-ops-tint-neutral/70 px-3 py-2.5 text-xs font-medium text-ops-text-muted hover:bg-ops-tint-neutral hover:text-ops-text transition-colors cursor-pointer disabled:opacity-50"
          >
            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="hidden lg:inline truncate">Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex flex-1 min-w-0 flex-col h-full overflow-hidden">
        <header className="shrink-0 border-b border-ops-border/60 bg-ops-surface/80 backdrop-blur-md">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <Link href="/admin" className="md:hidden">
                <OpsPortLogo size={24} showWordmark={false} />
              </Link>
              <div>
                <h1 className="text-xl font-semibold tracking-tight text-ops-text">{title}</h1>
                {subtitle && <p className="text-xs text-ops-text-muted">{subtitle}</p>}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-ops-tint-soft px-3 py-1.5 text-xs font-medium text-ops-primary">
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                {lastSyncedLabel}
              </span>
              <Link
                href="/app"
                className="md:hidden inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-ops-tint-neutral px-3 py-1.5 text-xs font-medium text-ops-text"
              >
                <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
                User View
              </Link>
              <button
                type="button"
                onClick={handleSignOut}
                disabled={signingOut}
                aria-label="Sign out"
                className="md:hidden inline-flex min-h-[36px] items-center justify-center rounded-full bg-ops-tint-neutral px-2.5 py-1.5 text-xs text-ops-text-muted"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

        </header>

        <div className="flex-1 overflow-y-auto">
          <main key={pathname} className="ops-enter mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
            {children}
          </main>
        </div>

        {/* Mobile Bottom Navbar (anchored to viewport bottom) */}
        <nav
          aria-label="Admin mobile navigation"
          className="shrink-0 z-30 mx-auto w-full max-w-lg px-4 pb-4 pt-2 md:hidden"
        >
          <div className="grid grid-cols-6 gap-1.5 rounded-3xl border border-ops-border/70 bg-ops-surface/95 p-2 shadow-[var(--shadow-float)] backdrop-blur-md">
            {adminNavItems.map(({ href, label, Icon }) => {
              const isActive =
                href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-label={label}
                  aria-current={isActive ? "page" : undefined}
                  title={label}
                  className={cn(
                    "flex min-h-[44px] items-center justify-center rounded-2xl transition-colors",
                    isActive
                      ? "bg-ops-primary text-white shadow-sm"
                      : "bg-ops-tint-neutral/70 text-ops-text-muted hover:text-ops-text"
                  )}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  <span className="sr-only">{label}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
}
