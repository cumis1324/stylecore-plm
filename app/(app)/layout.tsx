import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { ensureOverdueMilestoneNotifications, unreadCount } from "@/lib/notify";
import { getLocale } from "@/lib/locale-server";
import AppShell from "@/components/AppShell";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const locale = await getLocale();
  let unread = 0;
  if (user.role !== "SUPPLIER") {
    // deterministic overdue check on app load (no cron) + inbox badge count
    await ensureOverdueMilestoneNotifications(user.id);
    unread = await unreadCount(user.id);
  }
  return (
    <AppShell user={user} unreadCount={unread} orgName={user.org?.name} locale={locale}>
      {children}
    </AppShell>
  );
}
