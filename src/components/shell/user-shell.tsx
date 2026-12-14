"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Home,
  BarChart3,
  CalendarDays,
  Clock3,
  ShieldCheck,
  LogOut,
  Bell,
} from "lucide-react";
import { OpsPortLogo } from "@/components/brand/opsport-logo";
import { cn } from "@/lib/cn";

interface UserShellProps {
  children: React.ReactNode;
  userName?: string;
  canAccessAdmin?: boolean;
  initialUnreadCount?: number;
}

interface NotificationItem {
  id: string;
  title: string;
  message: string;
  link: string | null;
  isRead: boolean;
  createdAt: string;
}

const navItems = [
  { href: "/app", label: "Home", Icon: Home },
  { href: "/app/timesheets", label: "Timesheets", Icon: BarChart3 },
  { href: "/app/leave", label: "Leave", Icon: CalendarDays },
  { href: "/app/overtime", label: "Overtime", Icon: Clock3 },
];

export function UserShell({
  children,
  userName,
  canAccessAdmin = false,
  initialUnreadCount = 0,
}: UserShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [signingOut, setSigningOut] = React.useState(false);
  const [showNotifications, setShowNotifications] = React.useState(false);
  const [notifications, setNotifications] = React.useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = React.useState(initialUnreadCount);

  const loadNotifications = React.useCallback(async () => {
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as {
        notifications: NotificationItem[];
        unreadCount: number;
      };
      setNotifications(data.notifications);
      setUnreadCount(data.unreadCount);
    } catch {
      // ignore transient notification errors
    }
  }, []);

  async function handleToggleNotifications() {
    const next = !showNotifications;
    setShowNotifications(next);
    if (next) {
      await loadNotifications();
      if (unreadCount > 0) {
        await fetch("/api/notifications/read", { method: "POST" });
        setUnreadCount(0);
      }
    }
  }

  async function handleSignOut() {
    setSigningOut(true);
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-ops-bg text-ops-text">
      <header className="shrink-0 z-20 border-b border-ops-border/60 bg-ops-bg/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-lg md:max-w-3xl items-center justify-between gap-2 px-4 py-3">
          <Link href="/app" aria-label="OpsPort Home">
            <OpsPortLogo size={24} />
          </Link>
          <div className="relative flex items-center gap-2">
            {userName && (
              <Link
                href="/app/profile"
                className="inline-flex min-h-[36px] items-center rounded-full px-2.5 py-1 text-xs font-medium text-ops-text-muted hover:bg-ops-tint-neutral hover:text-ops-text transition-colors"
              >
                {userName}
              </Link>
            )}

            <button
              type="button"
              onClick={() => void handleToggleNotifications()}
              aria-label="Notifications"
              className="relative inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-full bg-ops-tint-neutral/80 text-ops-text-muted hover:bg-ops-tint-neutral hover:text-ops-text transition-colors cursor-pointer"
            >
              <Bell className="h-4 w-4" aria-hidden="true" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-ops-accent px-1 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </button>

            {canAccessAdmin && (
              <Link
                href="/admin"
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-ops-tint-soft px-3 py-1.5 text-xs font-medium text-ops-primary hover:bg-ops-tint-soft/80 transition-colors"
              >
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Admin/HR
              </Link>
            )}
            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              aria-label="Sign out"
              title="Sign out"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-ops-tint-neutral/80 px-3 py-1.5 text-xs font-medium text-ops-text-muted hover:bg-ops-tint-neutral hover:text-ops-text transition-colors cursor-pointer disabled:opacity-50"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>

            {showNotifications && (
              <div className="ops-popover-enter absolute right-0 top-11 z-40 w-72 sm:w-80 rounded-2xl border border-ops-border bg-ops-surface p-3 shadow-[var(--shadow-float)]">
                <div className="flex items-center justify-between pb-2 border-b border-ops-border/60">
                  <p className="text-xs font-semibold text-ops-text">Notifications</p>
                  <button
                    type="button"
                    onClick={() => setShowNotifications(false)}
                    className="text-xs text-ops-text-muted hover:text-ops-text cursor-pointer"
                  >
                    Close
                  </button>
                </div>
                {notifications.length === 0 ? (
                  <p className="py-6 text-center text-xs text-ops-text-muted">
                    No notifications yet.
                  </p>
                ) : (
                  <ul className="max-h-72 overflow-y-auto divide-y divide-ops-border/60">
                    {notifications.map((n) => (
                      <li key={n.id} className="py-2.5 text-xs">
                        {n.link ? (
                          <Link
                            href={n.link}
                            onClick={() => setShowNotifications(false)}
                            className="block hover:opacity-80"
                          >
                            <p className="font-semibold text-ops-text">{n.title}</p>
                            <p className="text-ops-text-muted mt-0.5">{n.message}</p>
                          </Link>
                        ) : (
                          <>
                            <p className="font-semibold text-ops-text">{n.title}</p>
                            <p className="text-ops-text-muted mt-0.5">{n.message}</p>
                          </>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto">
        <main key={pathname} className="ops-enter mx-auto w-full max-w-lg md:max-w-3xl px-4 py-5">
          {children}
        </main>
      </div>

      <nav
        aria-label="User navigation"
        className="shrink-0 z-30 mx-auto w-full max-w-lg md:max-w-3xl px-4 pb-4 pt-2"
      >
        <div className="grid grid-cols-4 gap-2 rounded-3xl border border-ops-border/70 bg-ops-surface/95 p-2 shadow-[var(--shadow-float)] backdrop-blur-md">
          {navItems.map(({ href, label, Icon }) => {
            const isActive =
              href === "/app" ? pathname === "/app" : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                aria-label={label}
                aria-current={isActive ? "page" : undefined}
                title={label}
                className={cn(
                  "flex min-h-[46px] items-center justify-center rounded-2xl px-2 transition-colors",
                  isActive
                    ? "bg-ops-primary text-white shadow-sm"
                    : "bg-ops-tint-neutral/70 text-ops-text-muted hover:bg-ops-tint-neutral hover:text-ops-text"
                )}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
                <span className="sr-only md:not-sr-only md:ml-2 md:text-xs md:font-medium">
                  {label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
