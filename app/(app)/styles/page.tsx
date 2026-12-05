import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { fmtDate, money, SEASONS, STYLE_STATUSES, STYLE_STATUS_LABELS } from "@/lib/constants";
import { bomTotal } from "@/lib/activity";
import { Card, PageHeader, PrimaryLink, StatusBadge, inputCls } from "@/components/ui";

export const metadata: Metadata = { title: "Styles" };
export const dynamic = "force-dynamic";

export default async function StylesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; season?: string }>;
}) {
  const { q = "", status = "", season = "" } = await searchParams;
  const styles = await prisma.style.findMany({
    where: {
      AND: [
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
      <PageHeader
        title="Styles"
        subtitle={`${styles.length} style(s) — product master data across all seasons.`}
        action={
          <div className="flex gap-2">
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- file download */}
            <a href="/api/export/styles" className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Export CSV</a>
            <PrimaryLink href="/styles/new">+ New style</PrimaryLink>
          </div>
        }
      />

      <Card className="mb-5 p-4">
        <form className="flex flex-wrap items-end gap-3" method="get">
          <div className="min-w-56 flex-1">
            <input name="q" defaultValue={q} placeholder="Search style number, name, brand, category…" className={inputCls} />
          </div>
          <select name="status" defaultValue={status} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">
            <option value="">All statuses</option>
            {STYLE_STATUSES.map((s) => (
              <option key={s} value={s}>{STYLE_STATUS_LABELS[s]}</option>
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

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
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
                      <Link href={`/styles/${s.id}`} className="font-medium text-indigo-600 hover:underline">
                        {s.styleNumber}
                      </Link>
                      <div className="text-slate-700">{s.name}</div>
                      <div className="text-xs text-slate-400">
                        {s._count.samples} sample(s) · {s._count.milestones} milestone(s)
                      </div>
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
                  <td colSpan={8} className="px-5 py-10 text-center text-slate-500">
                    No styles match the current filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
