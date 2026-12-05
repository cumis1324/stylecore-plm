import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { fmtDate, money, SEASONS, STYLE_STATUSES } from "@/lib/constants";
import { bomTotal } from "@/lib/activity";
import { Card, PageHeader, PrimaryLink, StatusBadge, inputCls } from "@/components/ui";
import { bulkStylesAction } from "@/app/actions/styles";
import { importStylesAction } from "@/app/actions/imports";
import { requirePermission } from "@/lib/permissions";
import { t, statusLabel } from "@/lib/i18n";
import { getLocale } from "@/lib/locale-server";

export const metadata: Metadata = { title: "Styles" };
export const dynamic = "force-dynamic";

export default async function StylesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; season?: string; archived?: string; error?: string; importReport?: string; importError?: string }>;
}) {
  const locale = await getLocale();
  const user = await requirePermission("STYLES", "VIEW");
  const { q = "", status = "", season = "", archived = "", error = "", importReport = "", importError = "" } = await searchParams;
  const showArchived = archived === "1";
  const styles = await prisma.style.findMany({
    where: {
      AND: [
        { orgId: user.orgId },
        { archived: showArchived },
        q
          ? {
              OR: [
                { name: { contains: q } },
                { styleNumber: { contains: q } },
                { brand: { contains: q } },
                { category: { contains: q } },
              ],
            }
          : {},
        status ? { status } : {},
        season ? { season } : {},
      ],
    },
    include: { bomLines: true, _count: { select: { samples: true, milestones: true } } },
    orderBy: { updatedAt: "desc" },
  });

  return (
    <div>
      {error && (
        <div className="mb-4 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800 ring-1 ring-inset ring-amber-200">
          {error}{" "}
          <Link href="/settings/billing" className="font-medium underline">View plan &amp; billing</Link>
        </div>
      )}
      <PageHeader
        title={t(locale, "page.styles.title")}
        subtitle={`${t(locale, "page.styles.subtitle", { count: styles.length })}${showArchived ? t(locale, "page.styles.subtitleArchive") : ""}`}
        action={
          <div className="flex gap-2">
            <Link href={showArchived ? "/styles" : "/styles?archived=1"} className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
              {showArchived ? "Active styles" : "Archive"}
            </Link>
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- file download */}
            <a href="/api/export/styles" className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Export CSV</a>
            <PrimaryLink href="/styles/new">+ New style</PrimaryLink>
          </div>
        }
      />

      {importError && (
        <div className="mb-4 rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-700 ring-1 ring-inset ring-rose-200">Import failed: {importError}</div>
      )}
      {importReport && (
        <div className="mb-4 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-700 ring-1 ring-inset ring-emerald-200">{importReport}</div>
      )}
      <Card className="mb-5 p-5">
        <h2 className="mb-1 text-sm font-semibold text-slate-900">Import styles from CSV</h2>
        <p className="mb-3 text-xs text-slate-500">
          Header row required: <span className="font-mono">styleNumber,name,brand,season,category,status,targetPrice,description</span> (status, targetPrice and description optional; status defaults to Concept).
          Rows with a duplicate style number, an invalid status or price, or beyond your plan&apos;s style limit are skipped — a validation report is shown after import.
        </p>
        <form action={importStylesAction} className="flex flex-wrap items-center gap-3">
          <input name="file" type="file" accept=".csv,text/csv" required className="text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-900 file:px-3.5 file:py-2 file:text-sm file:font-medium file:text-white hover:file:bg-slate-700" />
          <button type="submit" className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500">Import CSV</button>
        </form>
      </Card>

      <Card className="mb-5 p-4">
        <form className="flex flex-wrap items-end gap-3" method="get">
          <div className="min-w-56 flex-1">
            <input name="q" defaultValue={q} placeholder="Search style number, name, brand, category…" className={inputCls} />
          </div>
          <select name="status" defaultValue={status} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">
            <option value="">All statuses</option>
            {STYLE_STATUSES.map((s) => (
              <option key={s} value={s}>{statusLabel(locale, s)}</option>
            ))}
          </select>
          <select name="season" defaultValue={season} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">
            <option value="">All seasons</option>
            {SEASONS.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <button className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700" type="submit">
            Filter
          </button>
          {(q || status || season) && (
            <Link href="/styles" className="text-sm text-slate-500 hover:text-slate-800">Clear</Link>
          )}
        </form>
      </Card>

      <form action={bulkStylesAction}>
      <Card>
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 px-5 py-3">
          <span className="text-xs font-medium uppercase tracking-wide text-slate-500">Bulk actions</span>
          <select name="bulkOp" className="rounded-md border border-slate-300 px-2 py-1.5 text-xs" defaultValue="">
            <option value="" disabled>Choose an action…</option>
            <optgroup label="Set lifecycle status">
              {STYLE_STATUSES.map((s) => (
                <option key={s} value={`STATUS:${s}`}>Status → {statusLabel(locale, s)}</option>
              ))}
            </optgroup>
            <option value="ARCHIVE">Archive selected</option>
            <option value="UNARCHIVE">Restore from archive</option>
            <option value="DELETE">Delete selected</option>
          </select>
          <button type="submit" className="rounded-md bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-700">
            Apply to selected
          </button>
          <span className="text-xs text-slate-400">Tick styles below, or use “Duplicate” on a row to copy it as a template.</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                <th className="px-5 py-3 font-medium"></th>
                <th className="px-5 py-3 font-medium">Style</th>
                <th className="px-5 py-3 font-medium">Brand</th>
                <th className="px-5 py-3 font-medium">Season</th>
                <th className="px-5 py-3 font-medium">Category</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 text-right font-medium">Unit cost</th>
                <th className="px-5 py-3 text-right font-medium">Target price</th>
                <th className="px-5 py-3 font-medium">Target date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {styles.map((s) => {
                const cost = bomTotal(s.bomLines) + s.laborCost + s.overheadCost;
                return (
                  <tr key={s.id} className="hover:bg-slate-50">
                    <td className="px-5 py-3">
                      <input type="checkbox" name="ids" value={s.id} className="h-4 w-4 rounded border-slate-300 accent-indigo-600" aria-label={`Select ${s.styleNumber}`} />
                    </td>
                    <td className="px-5 py-3">
                      <Link href={`/styles/${s.id}`} className="font-medium text-indigo-600 hover:underline">
                        {s.styleNumber}
                      </Link>
                      <div className="text-slate-700">{s.name}</div>
                      <div className="text-xs text-slate-400">
                        {s._count.samples} sample(s) · {s._count.milestones} milestone(s)
                      </div>
                      <a
                        href={`/api/duplicate?id=${s.id}`}
                        className="mt-0.5 inline-block text-xs font-medium text-indigo-600 hover:underline"
                      >
                        Duplicate as template
                      </a>
                    </td>
                    <td className="px-5 py-3 text-slate-600">{s.brand}</td>
                    <td className="px-5 py-3 text-slate-600">{s.season}</td>
                    <td className="px-5 py-3 text-slate-600">{s.category}</td>
                    <td className="px-5 py-3"><StatusBadge status={s.status} /></td>
                    <td className="px-5 py-3 text-right font-medium text-slate-800">{money(cost)}</td>
                    <td className="px-5 py-3 text-right text-slate-600">{money(s.targetPrice)}</td>
                    <td className="px-5 py-3 text-slate-600">{fmtDate(s.targetDate)}</td>
                  </tr>
                );
              })}
              {styles.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-5 py-10 text-center text-slate-500">
                    No styles match the current filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
      </form>
    </div>
  );
}
