import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { restoreBackupAction } from "@/app/actions/backup";
import { Card, Field, PageHeader, inputCls } from "@/components/ui";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/locale-server";

export const metadata: Metadata = { title: "Backup & restore" };
export const dynamic = "force-dynamic";

export default async function BackupPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; saved?: string }>;
}) {
  const locale = await getLocale();
  const admin = await requireUser();
  if (admin.role !== "ADMIN") redirect("/settings");
  const { error, saved } = await searchParams;
  return (
    <div>
      <PageHeader title={t(locale, "page.backup.title")} subtitle={`Export or restore all product data of ${admin.org.name}. User accounts are not part of organization backups.`} />
      {error && <div className="mb-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 ring-1 ring-inset ring-rose-200">{error}</div>}
      {saved && <div className="mb-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700 ring-1 ring-inset ring-emerald-200">{saved}</div>}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Card className="h-fit p-5">
          <h2 className="mb-1 text-sm font-semibold text-slate-900">Export backup (JSON)</h2>
          <p className="mb-4 text-xs text-slate-500">
            Downloads one JSON file with every style, material, supplier, order, approval and related record of this
            organization. Keep it somewhere safe — it is a complete snapshot of your workspace data.
          </p>
          <a href="/api/backup/export" className="inline-block rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500">
            Download backup
          </a>
          <p className="mt-4 text-xs text-slate-400">
            For full-instance backups (including user accounts), use PostgreSQL <span className="font-mono">pg_dump</span> /{" "}
            <span className="font-mono">pg_restore</span> — see the Deployment section of the README.
          </p>
        </Card>
        <Card className="h-fit p-5">
          <h2 className="mb-1 text-sm font-semibold text-slate-900">Restore from backup</h2>
          <p className="mb-4 text-xs text-rose-600">
            Warning: restoring replaces ALL current product data of this organization with the backup&apos;s contents.
            The operation runs in a single transaction and rolls back on failure. This cannot be undone.
          </p>
          <form action={restoreBackupAction} className="space-y-3">
            <Field label="Backup file (.json)">
              <input name="file" type="file" accept="application/json,.json" required className={inputCls} />
            </Field>
            <Field label="Type RESTORE to confirm">
              <input name="confirm" required placeholder="RESTORE" className={inputCls} />
            </Field>
            <button type="submit" className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-500">
              Restore backup
            </button>
          </form>
        </Card>
      </div>
    </div>
  );
}
