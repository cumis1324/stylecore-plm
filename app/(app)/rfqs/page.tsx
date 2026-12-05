import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { createRfqAction } from "@/app/actions/costing";
import { fmtDate, isOverdue, money } from "@/lib/constants";
import { Card, Field, PageHeader, StatusBadge, inputCls } from "@/components/ui";
import { requirePermission } from "@/lib/permissions";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/locale-server";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "RFQs & Costing" };

export default async function RfqsPage() {
  const locale = await getLocale();
  const user = await requirePermission("STYLES", "VIEW");
  const [rfqs, styles] = await Promise.all([
    prisma.rfq.findMany({
      where: { orgId: user.orgId },
      include: { style: true, quotes: { include: { supplier: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.style.findMany({ where: { orgId: user.orgId }, orderBy: { styleNumber: "asc" } }),
  ]);

  return (
    <div>
      <PageHeader
        title={t(locale, "page.rfqs.title")}
        subtitle={t(locale, "page.rfqs.subtitle")}
      />
      <Card className="mb-6">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                <th className="px-5 py-3 font-medium">RFQ</th>
                <th className="px-5 py-3 font-medium">Style</th>
                <th className="px-5 py-3 font-medium">Quotes</th>
                <th className="px-5 py-3 font-medium">Best quote</th>
                <th className="px-5 py-3 font-medium">Due</th>
                <th className="px-5 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rfqs.map((r) => {
                const best = r.quotes.length ? Math.min(...r.quotes.map((q) => q.unitPrice)) : null;
                const overdue = isOverdue(r.dueDate, r.status === "AWARDED" || r.status === "CLOSED" ? "DONE" : r.status);
                return (
                  <tr key={r.id} className="hover:bg-slate-50">
                    <td className="px-5 py-3">
                      <Link href={`/rfqs/${r.id}`} className="font-mono text-xs text-indigo-600 hover:underline">{r.code}</Link>
                      <div className="font-medium text-slate-800">{r.title}</div>
                    </td>
                    <td className="px-5 py-3">
                      <Link href={`/styles/${r.style.id}`} className="font-mono text-xs text-indigo-600 hover:underline">{r.style.styleNumber}</Link>
                      <div className="text-slate-600">{r.style.name}</div>
                    </td>
                    <td className="px-5 py-3 text-slate-600">{r.quotes.length}</td>
                    <td className="px-5 py-3 font-medium">{best !== null ? money(best) : "—"}</td>
                    <td className={`px-5 py-3 ${overdue ? "font-medium text-rose-600" : "text-slate-600"}`}>{fmtDate(r.dueDate)}{overdue ? " · overdue" : ""}</td>
                    <td className="px-5 py-3"><StatusBadge status={r.status} /></td>
                  </tr>
                );
              })}
              {rfqs.length === 0 && (
                <tr><td colSpan={6} className="px-5 py-8 text-center text-slate-500">No RFQs yet — open the first one below or from a style page.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Card>
        <h2 className="border-b border-slate-100 px-5 py-4 text-sm font-semibold text-slate-900">Open a new RFQ</h2>
        <form action={createRfqAction} className="flex flex-wrap items-end gap-3 p-5">
          <input type="hidden" name="fromPage" value="rfqs" />
          <div className="min-w-52">
            <Field label="Style">
              <select name="styleId" className={inputCls} required>
                {styles.map((s) => <option key={s.id} value={s.id}>{s.styleNumber} — {s.name}</option>)}
              </select>
            </Field>
          </div>
          <div className="min-w-52 flex-1">
            <Field label="Title"><input name="title" required placeholder="e.g. AW26 bulk costing" className={inputCls} /></Field>
          </div>
          <Field label="Quotes due"><input name="dueDate" type="date" className={inputCls} /></Field>
          <button type="submit" className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500">+ Open RFQ</button>
        </form>
      </Card>
    </div>
  );
}
