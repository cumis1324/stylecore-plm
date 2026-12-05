import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { ensureOverdueMilestoneNotifications } from "@/lib/notify";
import { markNotificationReadAction, markAllNotificationsReadAction } from "@/app/actions/notifications";
import { fmtDate } from "@/lib/constants";
import { Badge, Card, PageHeader } from "@/components/ui";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/locale-server";

export const metadata: Metadata = { title: "My Tasks & Inbox" };
export const dynamic = "force-dynamic";

const TYPE_TONES: Record<string, string> = {
  APPROVAL_REQUESTED: "violet",
  APPROVAL_STEP: "violet",
  SAMPLE_STATUS: "blue",
  RFQ_QUOTE: "amber",
  MILESTONE_OVERDUE: "red",
  GENERAL: "slate",
};

export default async function InboxPage() {
  const locale = await getLocale();
  const user = await requireUser();
  await ensureOverdueMilestoneNotifications(user.id);
  const notifications = await prisma.notification.findMany({
    where: { userId: user.id },
    orderBy: [{ read: "asc" }, { createdAt: "desc" }],
    take: 100,
  });
  const unread = notifications.filter((n) => !n.read).length;

  return (
    <div>
      <PageHeader
        title={t(locale, "page.inbox.title")}
        subtitle={t(locale, "page.inbox.subtitle", { count: unread })}
        action={
          unread > 0 ? (
            <form action={markAllNotificationsReadAction}>
              <button type="submit" className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
                Mark all read
              </button>
            </form>
          ) : undefined
        }
      />
      <Card>
        <ul className="divide-y divide-slate-100">
          {notifications.map((n) => (
            <li key={n.id} className={`flex items-start justify-between gap-3 px-5 py-3.5 ${n.read ? "opacity-60" : "bg-indigo-50/40"}`}>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={TYPE_TONES[n.type] ?? "slate"}>{n.type.replace(/_/g, " ")}</Badge>
                  {!n.read && <span className="h-2 w-2 rounded-full bg-indigo-500" />}
                  <span className="text-xs text-slate-400">{fmtDate(n.createdAt)}</span>
                </div>
                <div className="mt-1 text-sm font-medium text-slate-800">{n.title}</div>
                {n.body && <div className="text-xs text-slate-500">{n.body}</div>}
                {n.link && (
                  <Link href={n.link} className="mt-0.5 inline-block text-xs font-medium text-indigo-600 hover:underline">
                    Open →
                  </Link>
                )}
              </div>
              {!n.read && (
                <form action={markNotificationReadAction}>
                  <input type="hidden" name="id" value={n.id} />
                  <button type="submit" className="shrink-0 rounded-md bg-white px-2.5 py-1 text-xs font-medium text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50">
                    Mark read
                  </button>
                </form>
              )}
            </li>
          ))}
          {notifications.length === 0 && (
            <li className="px-5 py-10 text-center text-sm text-slate-500">
              Inbox zero. Approvals, sample updates, RFQ quotes and overdue milestones will land here.
            </li>
          )}
        </ul>
      </Card>
    </div>
  );
}
