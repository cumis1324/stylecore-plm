import type { Metadata } from "next";
import Link from "next/link";
import { REPORT_DEFS, REPORT_ENTITIES } from "@/lib/reports";
import { Card, PageHeader, labelCls } from "@/components/ui";
import { requirePermission } from "@/lib/permissions";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/locale-server";

export const metadata: Metadata = { title: "Reports" };
export const dynamic = "force-dynamic";

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ entity?: string; cols?: string | string[]; status?: string }>;
}) {
  const locale = await getLocale();
  const user = await requirePermission("REPORTS", "VIEW");
  const sp = await searchParams;
  const entity = sp.entity && REPORT_DEFS[sp.entity] ? sp.entity : "styles";
  const def = REPORT_DEFS[entity];
  // Repeated checkbox params arrive as an array; a single value may be comma-joined.
  const colsRaw = Array.isArray(sp.cols) ? sp.cols.join(",") : sp.cols;
  const selectedCols = colsRaw
    ? def.columns.filter((c) => colsRaw.split(",").includes(c.key))
    : def.columns;
  const status = sp.status || "";
  const rows = await def.fetchRows(status || undefined, user.orgId);

  const exportQs = new URLSearchParams({
    entity,
    cols: selectedCols.map((c) => c.key).join(","),
    ...(status ? { status } : {}),
  }).toString();

  return (
    <div>
      <PageHeader
        title={t(locale, "page.reports.title")}
        subtitle={t(locale, "page.reports.subtitle")}
        action={
          <a href={`/api/reports/export?${exportQs}`} className="inline-flex items-center rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-indigo-500">
            Download CSV ({rows.length} rows)
          </a>
        }
      />

      <Card className="mb-5 p-5">
        <form method="get" className="space-y-4">
          <div className="flex flex-wrap items-end gap-4">
            <label className="block">
              <span className={labelCls}>Entity</span>
              <select name="entity" defaultValue={entity} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
                {REPORT_ENTITIES.map((e) => (
                  <option key={e} value={e}>{REPORT_DEFS[e].label}</option>
                ))}
              </select>
            </label>
            {def.statuses && (
              <label className="block">
                <span className={labelCls}>Status filter</span>
                <select name="status" defaultValue={status} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
                  <option value="">All statuses</option>
                  {def.statuses.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </label>
            )}
            <button type="submit" className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700">
              Build report
            </button>
            <Link href="/reports" className="text-sm text-slate-500 hover:text-slate-800">Reset</Link>
          </div>
          <div>
            <span className={labelCls}>Columns</span>
            <div className="flex flex-wrap gap-x-4 gap-y-1.5">
              {def.columns.map((c) => (
                <label key={c.key} className="flex items-center gap-1.5 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    name="cols"
                    value={c.key}
                    defaultChecked={selectedCols.some((s) => s.key === c.key)}
                    className="h-4 w-4 rounded border-slate-300 accent-indigo-600"
                  />
                  {c.label}
                </label>
              ))}
            </div>
            <p className="mt-1 text-xs text-slate-400">Tip: changing the entity resets the column selection — press Build report after switching.</p>
          </div>
        </form>
      </Card>

      <Card>
        <div className="border-b border-slate-100 px-5 py-3 text-sm font-semibold text-slate-900">
          {def.label} — {rows.length} row(s){status ? ` · status = ${status}` : ""}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                {selectedCols.map((c) => (
                  <th key={c.key} className="px-4 py-2.5 font-medium">{c.label}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.slice(0, 200).map((r, i) => (
                <tr key={i} className="hover:bg-slate-50">
                  {selectedCols.map((c) => (
                    <td key={c.key} className="whitespace-nowrap px-4 py-2 text-slate-700">{String(r[c.key] ?? "")}</td>
                  ))}
                </tr>
              ))}
              {rows.length === 0 && (
                <tr><td colSpan={Math.max(1, selectedCols.length)} className="px-4 py-8 text-center text-slate-500">No rows match this report.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        {rows.length > 200 && <p className="px-5 py-3 text-xs text-slate-400">Showing first 200 rows — the CSV download contains all {rows.length} rows.</p>}
      </Card>
    </div>
  );
}
