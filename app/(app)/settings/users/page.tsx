import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { createUserAction, resetUserPasswordAction, toggleUserActiveAction } from "@/app/actions/users";
import { ROLES } from "@/lib/constants";
import { Badge, Card, Field, PageHeader, inputCls } from "@/components/ui";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/locale-server";

export const metadata: Metadata = { title: "User administration" };
export const dynamic = "force-dynamic";

export default async function UsersAdminPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; saved?: string }>;
}) {
  const locale = await getLocale();
  const admin = await requireUser();
  if (admin.role !== "ADMIN") redirect("/settings");
  const { error, saved } = await searchParams;
  const [users, suppliers] = await Promise.all([
    prisma.user.findMany({ where: { orgId: admin.orgId }, orderBy: { createdAt: "asc" }, include: { supplier: true } }),
    prisma.supplier.findMany({ where: { orgId: admin.orgId }, orderBy: { name: "asc" } }),
  ]);

  return (
    <div>
      <PageHeader title={t(locale, "page.users.title")} subtitle={`Team members of ${admin.org.name}. Deactivated users cannot sign in.`} />
      {error && <div className="mb-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 ring-1 ring-inset ring-rose-200">{error}</div>}
      {saved && <div className="mb-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700 ring-1 ring-inset ring-emerald-200">Saved.</div>}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card className="h-fit p-5">
          <h2 className="mb-4 text-sm font-semibold text-slate-900">Invite / create user</h2>
          <form action={createUserAction} className="space-y-3">
            <Field label="Full name"><input name="name" required className={inputCls} /></Field>
            <Field label="Email"><input name="email" type="email" required className={inputCls} /></Field>
            <Field label="Role">
              <select name="role" defaultValue="MERCHANDISER" className={inputCls}>
                {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
            </Field>
            <Field label="Linked supplier (SUPPLIER role only)">
              <select name="supplierId" defaultValue="" className={inputCls}>
                <option value="">— none —</option>
                {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </Field>
            <Field label="Temporary password">
              <input name="password" type="text" required className={inputCls} />
            </Field>
            <p className="text-xs text-slate-400">Minimum 10 characters with uppercase, lowercase and a number. Share it with the user; they can change it under Settings → Change password.</p>
            <button type="submit" className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500">Create user</button>
          </form>
        </Card>

        <div className="space-y-4 xl:col-span-2">
          {users.map((u) => (
            <Card key={u.id} className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900">{u.name}</span>
                    <Badge tone={u.role === "ADMIN" ? "violet" : "slate"}>{u.role}</Badge>
                    {u.active ? <Badge tone="green">Active</Badge> : <Badge tone="red">Deactivated</Badge>}
                    {u.lockedUntil && u.lockedUntil > new Date() && <Badge tone="amber">Locked</Badge>}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500">
                    {u.email}{u.supplier ? ` · supplier: ${u.supplier.name}` : ""} · joined {u.createdAt.toLocaleDateString("en-GB")}
                  </div>
                </div>
                <form action={toggleUserActiveAction}>
                  <input type="hidden" name="id" value={u.id} />
                  <button type="submit" disabled={u.id === admin.id} className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-200 disabled:opacity-40">
                    {u.active ? "Deactivate" : "Reactivate"}
                  </button>
                </form>
              </div>
              <form action={resetUserPasswordAction} className="mt-3 flex items-end gap-2">
                <input type="hidden" name="id" value={u.id} />
                <div className="flex-1">
                  <Field label="Reset password">
                    <input name="password" type="text" required placeholder="New temporary password" className={inputCls} />
                  </Field>
                </div>
                <button type="submit" className="rounded-lg bg-slate-900 px-3 py-2 text-xs font-medium text-white hover:bg-slate-700">Reset</button>
              </form>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
