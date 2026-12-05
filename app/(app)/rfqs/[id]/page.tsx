import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { addQuoteAction, awardQuoteAction, updateRfqStatusAction } from "@/app/actions/costing";
import { fmtDate, money, RFQ_STATUSES } from "@/lib/constants";
import { Badge, Card, Field, PageHeader, StatusBadge, inputCls } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { requirePermission } from "@/lib/permissions";
import { statusLabel } from "@/lib/i18n";
import { getLocale } from "@/lib/locale-server";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) return { title: "RFQ" };
  const rfq = await prisma.rfq.findFirst({ where: { id: Number(id), orgId: user.orgId } });
  return { title: rfq ? `${rfq.code} — RFQ` : "RFQ" };
}

export default async function RfqDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const locale = await getLocale();
  const user = await requirePermission("STYLES", "VIEW");
  const { id } = await params;
  const [rfq, suppliers] = await Promise.all([
    prisma.rfq.findFirst({
      where: { id: Number(id), orgId: user.orgId },
      include: { style: true, quotes: { include: { supplier: true }, orderBy: { unitPrice: "asc" } } },
    }),
    prisma.supplier.findMany({ where: { orgId: user.orgId }, orderBy: { name: "asc" } }),
  ]);
  if (!rfq) notFound();
  const best = rfq.quotes.length ? Math.min(...rfq.quotes.map((q) => q.unitPrice)) : null;

  return (
    <div>
      <PageHeader
        title={`${rfq.code} — ${rfq.title}`}
        subtitle={
          <>
            Style <Link href={`/styles/${rfq.style.id}`} className="font-mono text-indigo-600 hover:underline">{rfq.style.styleNumber}</Link>{" "}
            {rfq.style.name} · quotes due {fmtDate(rfq.dueDate)}
          </>
        }
        action={
          <form action={updateRfqStatusAction} className="flex items-center gap-2">
            <input type="hidden" name="id" value={rfq.id} />
            <select name="status" defaultValue={rfq.status} className="rounded-md border border-slate-300 px-2 py-1.5 text-sm">
              {RFQ_STATUSES.map((s) => <option key={s} value={s}>{statusLabel(locale, s)}</option>)}
            </select>
            <button type="submit" className="rounded-lg bg-slate-100 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-200">Set status</button>
          </form>
        }
      />
      <div className="mb-4"><StatusBadge status={rfq.status} /></div>
      {rfq.notes && <p className="mb-6 max-w-3xl text-sm text-slate-600">{rfq.notes}</p>}

      <Card className="mb-6">
        <h2 className="border-b border-slate-100 px-5 py-4 text-sm font-semibold text-slate-900">
          Supplier Quotes ({rfq.quotes.length})
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                <th className="px-5 py-2.5 font-medium">Supplier</th>
                <th className="px-5 py-2.5 text-right font-medium">Unit price</th>
                <th className="px-5 py-2.5 text-right font-medium">MOQ</th>
                <th className="px-5 py-2.5 text-right font-medium">Lead time</th>
                <th className="px-5 py-2.5 font-medium">Notes</th>
                <th className="px-5 py-2.5 font-medium">Status</th>
                <th className="px-5 py-2.5"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rfq.quotes.map((q) => (
                <tr key={q.id} className={q.status === "AWARDED" ? "bg-emerald-50/60" : "hover:bg-slate-50"}>
                  <td className="px-5 py-2.5 font-medium text-slate-800">
                    {q.supplier.name}
                    <div className="text-xs font-normal text-slate-400">{q.supplier.country}</div>
                  </td>
                  <td className="px-5 py-2.5 text-right font-medium">
                    {money(q.unitPrice)}
                    {best !== null && q.unitPrice === best && q.status !== "REJECTED" && <span className="ml-2"><Badge tone="green">Best price</Badge></span>}
                  </td>
                  <td className="px-5 py-2.5 text-right">{q.moq.toLocaleString()}</td>
                  <td className="px-5 py-2.5 text-right">{q.leadTimeDays} days</td>
                  <td className="px-5 py-2.5 text-slate-600">{q.notes || "—"}</td>
                  <td className="px-5 py-2.5"><StatusBadge status={q.status} /></td>
                  <td className="px-5 py-2.5 text-right">
                    {q.status !== "AWARDED" && rfq.status !== "CLOSED" && (
                      <form action={awardQuoteAction}>
                        <input type="hidden" name="quoteId" value={q.id} />
                        <button type="submit" className="rounded-md bg-emerald-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-500">Award</button>
                      </form>
                    )}
                  </td>
                </tr>
              ))}
              {rfq.quotes.length === 0 && (
                <tr><td colSpan={7} className="px-5 py-6 text-center text-slate-500">No quotes yet — record the first quote below, or suppliers can submit from the vendor portal.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <form action={addQuoteAction} className="grid grid-cols-2 gap-3 border-t border-slate-100 p-5 md:grid-cols-5">
          <input type="hidden" name="rfqId" value={rfq.id} />
          <Field label="Supplier">
            <select name="supplierId" className={inputCls} required>
              {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </Field>
          <Field label="Unit price"><input name="unitPrice" type="number" step="0.01" min="0" required className={inputCls} /></Field>
          <Field label="MOQ (units)"><input name="moq" type="number" min="0" defaultValue={300} className={inputCls} /></Field>
          <Field label="Lead time (days)"><input name="leadTimeDays" type="number" min="0" defaultValue={45} className={inputCls} /></Field>
          <div className="flex items-end gap-2">
            <input name="notes" placeholder="Notes…" className={inputCls} />
            <button type="submit" className="whitespace-nowrap rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700">+ Add quote</button>
          </div>
        </form>
      </Card>

      <Link href="/rfqs" className="text-sm text-slate-500 hover:text-slate-800">← All RFQs</Link>
    </div>
  );
}
