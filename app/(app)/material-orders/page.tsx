import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import {
  createMaterialOrderAction, receiveMaterialOrderAction,
  updateMaterialOrderStatusAction, deleteMaterialOrderAction,
} from "@/app/actions/material-orders";
import {
  fmtDate, isOverdue, money, toISODate,
  MATERIAL_ORDER_STATUSES, } from "@/lib/constants";
import { Card, Field, PageHeader, StatusBadge, inputCls } from "@/components/ui";
import { requirePermission } from "@/lib/permissions";
import { statusLabel, t } from "@/lib/i18n";
import { getLocale } from "@/lib/locale-server";

export const metadata: Metadata = { title: "Material Purchase Orders" };
export const dynamic = "force-dynamic";

const selectSm = "rounded-md border border-slate-300 px-2 py-1 text-xs";

export default async function MaterialOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const locale = await getLocale();
  const user = await requirePermission("ORDERS", "VIEW");
  const { status = "" } = await searchParams;
  const [orders, materials, suppliers] = await Promise.all([
    prisma.materialOrder.findMany({
      where: { orgId: user.orgId, ...(status ? { status } : {}) },
      include: { material: true, supplier: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.material.findMany({ where: { orgId: user.orgId }, orderBy: { code: "asc" } }),
    prisma.supplier.findMany({ where: { orgId: user.orgId }, orderBy: { name: "asc" } }),
  ]);
  const openValue = orders
    .filter((o) => !["RECEIVED", "CANCELLED"].includes(o.status))
    .reduce((s, o) => s + o.quantity * o.unitPrice, 0);

  return (
    <div>
      <PageHeader
        title={t(locale, "page.materialOrders.title")}
        subtitle={t(locale, "page.materialOrders.subtitle", { count: orders.length, value: money(openValue) })}
      />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card className="h-fit p-5">
          <h2 className="mb-4 text-sm font-semibold text-slate-900">Book material</h2>
          <form action={createMaterialOrderAction} className="space-y-3">
            <Field label="Material *">
              <select name="materialId" required className={inputCls}>
                {materials.map((m) => (
                  <option key={m.id} value={m.id}>{m.code} — {m.name} ({money(m.unitPrice)}/{m.unit})</option>
                ))}
              </select>
            </Field>
            <Field label="Supplier">
              <select name="supplierId" className={inputCls}>
                <option value="">— Material default —</option>
                {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Quantity">
                <input name="quantity" type="number" step="0.01" min="0" defaultValue={100} className={inputCls} required />
              </Field>
              <Field label="Unit price (USD)">
                <input name="unitPrice" type="number" step="0.01" min="0" placeholder="Material price" className={inputCls} />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Order date">
                <input name="orderDate" type="date" defaultValue={toISODate(new Date())} className={inputCls} />
              </Field>
              <Field label="Expected delivery">
                <input name="expectedDate" type="date" className={inputCls} />
              </Field>
            </div>
            <Field label="Status">
              <select name="status" className={inputCls} defaultValue="ORDERED">
                {MATERIAL_ORDER_STATUSES.map((s) => <option key={s} value={s}>{statusLabel(locale, s)}</option>)}
              </select>
            </Field>
            <Field label="Notes">
              <input name="notes" placeholder="Shade lot, booking ref…" className={inputCls} />
            </Field>
            <button type="submit" className="w-full rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500">
              Create material PO
            </button>
          </form>
        </Card>

        <div className="xl:col-span-2">
          <form method="get" className="mb-4 flex items-center gap-3">
            <select name="status" defaultValue={status} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
              <option value="">All statuses</option>
              {MATERIAL_ORDER_STATUSES.map((s) => <option key={s} value={s}>{statusLabel(locale, s)}</option>)}
            </select>
            <button type="submit" className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700">Filter</button>
          </form>

          <div className="space-y-4">
            {orders.map((o) => {
              const pct = o.quantity > 0 ? Math.min(100, Math.round((o.receivedQty / o.quantity) * 100)) : 0;
              const late = isOverdue(o.expectedDate, o.status === "RECEIVED" || o.status === "CANCELLED" ? "DONE" : o.status);
              return (
                <Card key={o.id} className="p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-sm font-semibold text-slate-900">{o.poNumber}</span>{" "}
                      <span className="text-sm text-slate-700">{o.material.code} — {o.material.name}</span>
                      <div className="mt-0.5 text-xs text-slate-500">
                        {o.supplier.name} · ordered {fmtDate(o.orderDate)} · expected{" "}
                        <span className={late ? "font-medium text-rose-600" : ""}>{fmtDate(o.expectedDate)}{late ? " · late" : ""}</span>
                        {o.notes && <> · {o.notes}</>}
                      </div>
                    </div>
                    <StatusBadge status={o.status} />
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-1 text-sm text-slate-600">
                    <span>Qty <span className="font-semibold text-slate-900">{o.quantity} {o.unit}</span></span>
                    <span>Received <span className="font-semibold text-slate-900">{o.receivedQty} {o.unit}</span></span>
                    <span>Value <span className="font-semibold text-slate-900">{money(o.quantity * o.unitPrice)}</span></span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-2 rounded-full bg-emerald-500" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {o.status !== "RECEIVED" && o.status !== "CANCELLED" && (
                      <form action={receiveMaterialOrderAction} className="flex items-center gap-2">
                        <input type="hidden" name="id" value={o.id} />
                        <input name="receiveQty" type="number" step="0.01" min="0" placeholder={`Receive (${o.unit})`} className="w-32 rounded-md border border-slate-300 px-2 py-1 text-xs" />
                        <button type="submit" className="rounded-md bg-emerald-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-500">Receive goods</button>
                      </form>
                    )}
                    <form action={updateMaterialOrderStatusAction} className="flex items-center gap-2">
                      <input type="hidden" name="id" value={o.id} />
                      <select name="status" defaultValue={o.status} className={selectSm}>
                        {MATERIAL_ORDER_STATUSES.map((s) => <option key={s} value={s}>{statusLabel(locale, s)}</option>)}
                      </select>
                      <button type="submit" className="rounded-md bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-200">Set status</button>
                    </form>
                    <form action={deleteMaterialOrderAction}>
                      <input type="hidden" name="id" value={o.id} />
                      <button type="submit" className="text-xs font-medium text-rose-600 hover:underline">Delete</button>
                    </form>
                  </div>
                </Card>
              );
            })}
            {orders.length === 0 && (
              <Card className="p-8 text-center text-sm text-slate-500">No material orders in this view.</Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
