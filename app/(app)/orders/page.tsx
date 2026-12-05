import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { createPoAction, updatePoStatusAction, updatePoTradeTermsAction, addWipUpdateAction, deletePoAction } from "@/app/actions/orders";
import { fmtDate, money, PO_STATUSES, WIP_STAGES } from "@/lib/constants";
import { breakdownPairs } from "@/lib/po";
import { INCOTERMS } from "@/lib/tradedocs";
import { Badge, Card, Field, PageHeader, StatusBadge, inputCls } from "@/components/ui";
import { requirePermission } from "@/lib/permissions";
import { t, statusLabel } from "@/lib/i18n";
import { getLocale } from "@/lib/locale-server";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Purchase Orders & WIP" };

const selectSm = "rounded-md border border-slate-300 px-2 py-1 text-xs";

export default async function OrdersPage() {
  const locale = await getLocale();
  const user = await requirePermission("ORDERS", "VIEW");
  const [pos, styles, suppliers] = await Promise.all([
    prisma.purchaseOrder.findMany({
      where: { orgId: user.orgId },
      include: { style: true, supplier: true, wipUpdates: { orderBy: { createdAt: "desc" } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.style.findMany({ where: { orgId: user.orgId }, orderBy: { styleNumber: "asc" } }),
    prisma.supplier.findMany({ where: { orgId: user.orgId }, orderBy: { name: "asc" } }),
  ]);
  const totalUnits = pos.filter((p) => p.status !== "CANCELLED").reduce((s, p) => s + p.quantity, 0);
  const totalValue = pos.filter((p) => p.status !== "CANCELLED").reduce((s, p) => s + p.quantity * p.unitPrice, 0);

  return (
    <div>
      <PageHeader
        title={t(locale, "page.orders.title")}
        subtitle={t(locale, "page.orders.subtitle")}
        action={
          <div className="flex gap-2">
            <Badge tone="blue">{totalUnits.toLocaleString()} units open</Badge>
            <Badge tone="green">{money(totalValue)} order value</Badge>
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- file download */}
            <a href="/api/export/purchase-orders" className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">Export CSV</a>
          </div>
        }
      />

      <div className="space-y-6">
        {pos.map((po) => {
          const latest = po.wipUpdates[0];
          const pct = latest?.pctComplete ?? 0;
          return (
            <Card key={po.id}>
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-semibold text-slate-900">{po.poNumber}</span>
                    <StatusBadge status={po.status} />
                    <span className="text-sm text-slate-500">
                      <Link href={`/styles/${po.style.id}`} className="font-mono text-xs text-indigo-600 hover:underline">{po.style.styleNumber}</Link>{" "}
                      {po.style.name} · {po.supplier.name}
                    </span>
                  </div>
                  <div className="mt-1 text-xs text-slate-500">
                    {po.quantity.toLocaleString()} units @ {money(po.unitPrice)} = <span className="font-medium text-slate-700">{money(po.quantity * po.unitPrice)}</span>
                    {" · "}Ex-factory {fmtDate(po.exFactoryDate)} · Ship {fmtDate(po.shipDate)}
                    {po.notes && <> · {po.notes}</>}
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Trade docs:</span>
                    <a href={`/orders/${po.id}/invoice`} className="rounded bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700 ring-1 ring-inset ring-indigo-200 hover:bg-indigo-100">Commercial Invoice</a>
                    <a href={`/orders/${po.id}/packing-list`} className="rounded bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700 ring-1 ring-inset ring-indigo-200 hover:bg-indigo-100">Packing List</a>
                    <a href={`/orders/${po.id}/certificate-of-origin`} className="rounded bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700 ring-1 ring-inset ring-indigo-200 hover:bg-indigo-100">Certificate of Origin</a>
                  </div>
                  <form action={updatePoTradeTermsAction} className="mt-2 flex flex-wrap items-center gap-1.5">
                    <input type="hidden" name="id" value={po.id} />
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Terms:</span>
                    <select name="incoterm" defaultValue={po.incoterm} className={selectSm}>
                      {INCOTERMS.map((i) => <option key={i} value={i}>{i}</option>)}
                    </select>
                    <input name="paymentTerms" defaultValue={po.paymentTerms} placeholder="Payment terms, e.g. T/T 30 days" className="w-52 rounded-md border border-slate-300 px-2 py-1 text-xs" />
                    <button type="submit" className="rounded-md bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-200">Save terms</button>
                  </form>
                  {po.sizeBreakdown && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {breakdownPairs(po.sizeBreakdown).map(([size, qty]) => (
                        <span key={size} className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-600">{size}: <span className="font-medium">{qty.toLocaleString()}</span></span>
                      ))}
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <form action={updatePoStatusAction} className="flex items-center gap-1.5">
                    <input type="hidden" name="id" value={po.id} />
                    <select name="status" defaultValue={po.status} className={selectSm}>
                      {PO_STATUSES.map((s) => <option key={s} value={s}>{statusLabel(locale, s)}</option>)}
                    </select>
                    <button type="submit" className="rounded-md bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-200">Save</button>
                  </form>
                  <form action={deletePoAction}>
                    <input type="hidden" name="id" value={po.id} />
                    <button type="submit" className="text-xs font-medium text-rose-600 hover:underline">Delete</button>
                  </form>
                </div>
              </div>

              <div className="px-5 py-4">
                <div className="mb-1 flex items-center justify-between text-xs text-slate-500">
                  <span>Production progress {latest ? `— ${latest.stage}` : ""}</span>
                  <span className="font-semibold text-slate-700">{pct}%</span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div className={`h-full rounded-full ${pct >= 100 ? "bg-emerald-500" : "bg-indigo-500"}`} style={{ width: `${pct}%` }} />
                </div>
                <div className="mt-3 grid grid-cols-1 gap-4 lg:grid-cols-2">
                  <ul className="space-y-1.5">
                    {po.wipUpdates.slice(0, 4).map((w) => (
                      <li key={w.id} className="text-xs text-slate-600">
                        <span className="font-medium text-slate-800">{w.stage}</span> · {w.pctComplete}% · {fmtDate(w.createdAt)}
                        {w.note && <span className="text-slate-400"> — {w.note}</span>}
                      </li>
                    ))}
                    {po.wipUpdates.length === 0 && <li className="text-xs text-slate-400">No WIP updates yet.</li>}
                  </ul>
                  <form action={addWipUpdateAction} className="flex flex-wrap items-end gap-2">
                    <input type="hidden" name="poId" value={po.id} />
                    <select name="stage" className={selectSm}>
                      {WIP_STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                    <input name="pctComplete" type="number" min={0} max={100} placeholder="% complete" className="w-24 rounded-md border border-slate-300 px-2 py-1 text-xs" />
                    <input name="note" placeholder="Note…" className="min-w-32 flex-1 rounded-md border border-slate-300 px-2 py-1 text-xs" />
                    <button type="submit" className="rounded-md bg-slate-900 px-2.5 py-1 text-xs font-medium text-white hover:bg-slate-700">+ WIP update</button>
                  </form>
                </div>
              </div>
            </Card>
          );
        })}
        {pos.length === 0 && (
          <Card className="p-8 text-center text-sm text-slate-500">No purchase orders yet — create the first one below.</Card>
        )}
      </div>

      <Card className="mt-6">
        <h2 className="border-b border-slate-100 px-5 py-4 text-sm font-semibold text-slate-900">New purchase order</h2>
        <form action={createPoAction} className="grid grid-cols-2 gap-3 p-5 md:grid-cols-4">
          <Field label="PO number (blank = auto)"><input name="poNumber" placeholder="PO-2605" className={inputCls} /></Field>
          <Field label="Style">
            <select name="styleId" className={inputCls} required>
              {styles.map((s) => <option key={s.id} value={s.id}>{s.styleNumber} — {s.name}</option>)}
            </select>
          </Field>
          <Field label="Supplier">
            <select name="supplierId" className={inputCls} required>
              {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </Field>
          <Field label="Unit price"><input name="unitPrice" type="number" step="0.01" min="0" required className={inputCls} /></Field>
          <div className="md:col-span-2">
            <Field label="Size breakdown (e.g. XS:100, S:300, M:400, L:200)"><input name="sizeBreakdown" placeholder="S:300, M:400, L:300" className={inputCls} /></Field>
          </div>
          <Field label="Quantity (if no breakdown)"><input name="quantity" type="number" min="0" defaultValue={0} className={inputCls} /></Field>
          <Field label="Status">
            <select name="status" className={inputCls}>
              {PO_STATUSES.map((s) => <option key={s} value={s}>{statusLabel(locale, s)}</option>)}
            </select>
          </Field>
          <Field label="Ex-factory date"><input name="exFactoryDate" type="date" className={inputCls} /></Field>
          <Field label="Ship date"><input name="shipDate" type="date" className={inputCls} /></Field>
          <Field label="Incoterm">
            <select name="incoterm" className={inputCls}>
              {INCOTERMS.map((i) => <option key={i} value={i}>{i}</option>)}
            </select>
          </Field>
          <Field label="Payment terms"><input name="paymentTerms" placeholder="T/T 30 days after B/L" className={inputCls} /></Field>
          <div className="md:col-span-2">
            <Field label="Notes"><input name="notes" placeholder="Vessel, forwarder…" className={inputCls} /></Field>
          </div>
          <div className="flex items-end">
            <button type="submit" className="w-full rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500">+ Create PO</button>
          </div>
        </form>
      </Card>
    </div>
  );
}
