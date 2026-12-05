import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { savePermissionsAction } from "@/app/actions/users";
import { DEFAULT_PERMISSIONS, MODULE_LABELS, PERMISSION_MODULES, type PermissionLevel } from "@/lib/permissions";
import { ROLES } from "@/lib/constants";
import { Card, PageHeader } from "@/components/ui";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/locale-server";

export const metadata: Metadata = { title: "Permissions" };
export const dynamic = "force-dynamic";

const LEVELS: PermissionLevel[] = ["NONE", "VIEW", "EDIT"];

export default async function PermissionsPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string }>;
}) {
  const locale = await getLocale();
  const admin = await requireUser();
  if (admin.role !== "ADMIN") redirect("/settings");
  const { saved } = await searchParams;
  const rows = await prisma.rolePermission.findMany({ where: { orgId: admin.orgId } });
  const stored = new Map(rows.map((r) => [`${r.role}:${r.module}`, r.level as PermissionLevel]));
  const levelFor = (role: string, module: string): PermissionLevel =>
    stored.get(`${role}:${module}`) ?? DEFAULT_PERMISSIONS[role]?.[module as keyof typeof DEFAULT_PERMISSIONS.ADMIN] ?? "NONE";

  return (
    <div>
      <PageHeader
        title={t(locale, "page.permissions.title")}
        subtitle="Control what each role can see and change, per module. Admins always have full access. Supplier accounts use the vendor portal and are not affected."
      />
      {saved && <div className="mb-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700 ring-1 ring-inset ring-emerald-200">Permissions saved.</div>}
      <Card className="p-5">
        <form action={savePermissionsAction}>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-500">
                  <th className="py-2 pr-4">Role</th>
                  {PERMISSION_MODULES.map((m) => <th key={m} className="px-2 py-2">{MODULE_LABELS[m]}</th>)}
                </tr>
              </thead>
              <tbody>
                {ROLES.filter((r) => r !== "ADMIN").map((role) => (
                  <tr key={role} className="border-b border-slate-100">
                    <td className="py-3 pr-4 font-medium text-slate-800">{role}</td>
                    {PERMISSION_MODULES.map((module) => (
                      <td key={module} className="px-2 py-3">
                        <select
                          name={`perm_${role}_${module}`}
                          defaultValue={levelFor(role, module)}
                          disabled={role === "SUPPLIER"}
                          className="rounded-md border border-slate-300 px-2 py-1 text-xs disabled:opacity-40"
                        >
                          {LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
                        </select>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button type="submit" className="mt-4 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500">
            Save permissions
          </button>
        </form>
      </Card>
    </div>
  );
}
