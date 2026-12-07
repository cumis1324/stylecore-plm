import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { ensureOverdueMilestoneNotifications, unreadCount } from "@/lib/notify";
import AppShell from "@/components/AppShell";
import Dashboard from "@/components/Dashboard";
import { getLocale } from "@/lib/locale-server";
import Landing from "@/components/Landing";

export const metadata: Metadata = {
  title: { absolute: "StyleCore PLM — Product Lifecycle Management for Fashion & Garment Teams" },
};
export const dynamic = "force-dynamic";

/**
 * Root route: anonymous visitors get the public product landing page;
 * signed-in staff get the dashboard (suppliers are routed to their portal
 * by the proxy and, as a safety net, here as well).
 */
export default async function RootPage({
  searchParams,
}: {
  searchParams: Promise<{ forbidden?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) return <Landing />;
  if (user.role === "SUPPLIER") redirect("/portal");

  const { forbidden } = await searchParams;
  await ensureOverdueMilestoneNotifications(user.id);
  const unread = await unreadCount(user.id);
  const locale = await getLocale();

  return (
    <AppShell user={user} unreadCount={unread} orgName={user.org?.name} locale={locale}>
      <Dashboard forbidden={forbidden} />
    </AppShell>
  );
}
