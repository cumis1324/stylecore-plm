import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { Badge, Card, PageHeader, inputCls } from "@/components/ui";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/locale-server";

export const metadata: Metadata = { title: "Audit log" };
export const dynamic = "force-dynamic";

export default async function AuditPage({
  searchParams,
}: {
  searchParams: Promise<{ action?: string; entityType?: string; userId?: string }>;
}) {
  const locale = await getLocale();
  const admin = await requireUser();
  if (admin.role !== "ADMIN") redirect("/settings");
  const { action, entityType, userId } = await searchParams;
  const [entries, users, actions, entityTypes] = await Promise.all([
    prisma.activity.findMany({
      where: {
        orgId: admin.orgId,
        ...(action ? { action } : {}),
        ...(entityType ? { entityType } : {}),
        ...(userId ? { userId: Number(userId) } : {}),
      },
      include: { user: true, style: true },
      orderBy: { createdAt: "desc" },
      take: 200,
    }),
    prisma.user.findMany({ where: { orgId: admin.orgId }, orderBy: { name: "asc" } }),
    prisma.activity.findMany({ where: { orgId: admin.orgId }, select: { action: true }, distinct: ["action"], orderBy: { action: "asc" } }),
    prisma.activity.findMany({ where: { orgId: admin.orgId, entityType: { not: "" } }, select: { entityType: true }, distinct: ["entityType"], orderBy: { entityType: "asc" } }),
  ]);

  return (
    <div>
      <PageHeader title={t(locale, "page.audit.title")} subtitle={`Every significant action in ${admin.org.name}, newest first (latest 200).`} />
      <Card className="mb-5 p-4">
        <form className="flex flex-wrap items-end gap-3" method="get">
          <label className="block">
            <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-500">Action</span>
            <select name="action" defaultValue={action ?? ""} className={inputCls}>
              <option value="">All actions</option>
              {actions.map((a) => <option key={a.action} value={a.action}>{a.action}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-500">Entity</span>
            <select name="entityType" defaultValue={entityType ?? ""} className={inputCls}>
              <option value="">All entities</option>
              {entityTypes.map((a) => <option key={a.entityType} value={a.entityType}>{a.entityType}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-500">User</span>
            <select name="userId" defaultValue={userId ?? ""} className={inputCls}>
              <option value="">All users</option>
              {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
          </label>
          <button type="submit" className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700">Filter</button>
          <Link href="/settings/audit" className="px-2 py-2 text-sm text-slate-500 hover:text-slate-800">Reset</Link>
        </form>
      </Card>
      <Card className="divide-y divide-slate-100">
        {entries.length === 0 && <p className="p-5 text-sm text-slate-500">No audit entries match these filters.</p>}
        {entries.map((e) => (
          <div key={e.id} className="flex flex-wrap items-center gap-3 px-5 py-3 text-sm">
            <span className="w-36 shrink-0 text-xs text-slate-400">
              {e.createdAt.toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}
            </span>
            <Badge tone="violet">{e.action}</Badge>
            {e.entityType && <Badge tone="slate">{e.entityType}{e.entityId ? ` #${e.entityId}` : ""}</Badge>}
            <span className="min-w-0 flex-1 truncate text-slate-700">{e.detail || (e.style ? e.style.styleNumber : "")}</span>
            <span className="text-xs text-slate-400">{e.user?.name ?? "system"}</span>
          </div>
        ))}
      </Card>
    </div>
  );
}
