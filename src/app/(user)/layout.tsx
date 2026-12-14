import { UserShell } from "@/components/shell/user-shell";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function UserLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const unreadCount = await prisma.notification.count({
    where: { userId: user.id, isRead: false },
  });
  return (
    <UserShell
      userName={user.name}
      canAccessAdmin={user.role === "ADMIN_HR"}
      initialUnreadCount={unreadCount}
    >
      {children}
    </UserShell>
  );
}
