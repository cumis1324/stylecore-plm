import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { addQuoteAction } from "@/app/actions/costing";
import { addWipUpdateAction } from "@/app/actions/orders";
import { updateSampleAction } from "@/app/actions/samples";
import {
  fmtDate, isOverdue, money, SAMPLE_STATUSES, WIP_STAGES, toISODate,
} from "@/lib/constants";
import { Badge, Card, PageHeader, StatusBadge } from "@/components/ui";
import { t, statusLabel } from "@/lib/i18n";
import { getLocale } from "@/lib/locale-server";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Vendor Portal" };

const selectSm = "rounded-md border border-slate-300 px-2 py-1 text-xs";

export default async function PortalPage() {
  const locale = await getLocale();
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "SUPPLIER" || !user.supplierId) {
    return (
      <div>
        <PageHeader title={t(locale, "page.portal.title")} subtitle="This area is reserved for supplier accounts." />
        <Card className="p-6 text-sm text-slate-600">
          You are signed in as {user.name} ({user.role}). The vendor portal shows each supplier only their own
          samples, RFQs and purchase orders. Sign in with a supplier account to use it.
        </Card>
      </div>
    );
  }
  const supplierId = user.supplierId;
  const [supplier, samples, pos, openRfqs, myQuotes] = await Promise.all([
    prisma.supplier.findFirst({ where: { id: supplierId, orgId: user.orgId } }),
    prisma.sample.findMany({
      where: { supplierId },
      include: { style: true },
      orderBy: { dueDate: "asc" },
    }),
    prisma.purchaseOrder.findMany({
      where: { supplierId, orgId: user.orgId },
      include: { style: true, wipUpdates: { orderBy: { createdAt: "desc" } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.rfq.findMany({
      where: { status: { in: ["OPEN", "QUOTES_RECEIVED"] }, orgId: user.orgId },
      include: { style: true, quotes: { where: { supplierId } } },
      orderBy: { dueDate: "asc" },
    }),
    prisma.rfqQuote.findMany({
      where: { supplierId },
      include: { rfq: { include: { style: true } } },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return (
    <div>
      <PageHeader
        title={`${t(locale, "page.portal.title")} — ${supplier?.name ?? "Supplier"}`}
        subtitle="Your samples, open RFQs and purchase orders. You only see data assigned to your company."
        action={<Badge tone="blue">{supplier?.country ?? ""}</Badge>}
      />

      {/* My samples */}
      <Card className="mb-6">
        <h2 className="border-b border-slate-100 px-5 py-4 text-sm font-semibold text-slate-900">My Samples ({samples.length})</h2>
        <div className="divide-y divide-slate-100">
          {samples.map((s) => (
            <div key={s.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3">
              <div className="text-sm">
                <span className="font-mono text-xs text-slate-500">{s.style.styleNumber}</span>{" "}
                <span className="font-medium text-slate-800">{s.style.name}</span>
                <div className="text-xs text-slate-400">
                  {s.type} · size {s.size} · qty {s.quantity} · due {fmtDate(s.dueDate)}
                  {isOverdue(s.dueDate, s.status) && <span className="font-medium text-rose-600"> · overdue</span>}
                </div>
                {s.fittingComments && <p className="mt-0.5 text-xs italic text-slate-500">“{s.fittingComments}”</p>}
              </div>
              <form action={updateSampleAction} className="flex items-center gap-2">
                <input type="hidden" name="id" value={s.id} />
                <input type="hidden" name="type" value={s.type} />
                <input type="hidden" name="size" value={s.size} />
                <input type="hidden" name="quantity" value={s.quantity} />
                <input type="hidden" name="supplierId" value={s.supplierId ?? ""} />
                <input type="hidden" name="dueDate" value={toISODate(s.dueDate)} />
                <input type="hidden" name="fittingComments" value={s.fittingComments} />
                <StatusBadge status={s.status} />
                <select name="status" defaultValue={s.status} className={selectSm}>
                  {SAMPLE_STATUSES.map((st) => <option key={st} value={st}>{statusLabel(locale, st)}</option>)}
                </select>
                <button type="submit" className="rounded-md bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-200">Update</button>
              </form>
            </div>
          ))}
          {samples.length === 0 && <p className="px-5 py-6 text-sm text-slate-500">No samples assigned to your company yet.</p>}
        </div>
      </Card>

      {/* Open RFQs to quote on */}
      <Card className="mb-6">
        <h2 className="border-b border-slate-100 px-5 py-4 text-sm font-semibold text-slate-900">Open RFQs — Submit a Quote ({openRfqs.length})</h2>
        <div className="divide-y divide-slate-100">
          {openRfqs.map((r) => {
            const mine = r.quotes[0];
            return (
              <div key={r.id} className="px-5 py-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm">
                    <span className="font-mono text-xs text-indigo-600">{r.code}</span>{" "}
                    <span className="font-medium text-slate-800">{r.title}</span>
                    <div className="text-xs text-slate-400">
                      {r.style.styleNumber} — {r.style.name} · quotes due {fmtDate(r.dueDate)}
                    </div>
                  </div>
                  <StatusBadge status={r.status} />
                </div>
                {mine ? (
                  <p className="mt-2 text-sm text-emerald-700">
                    Your quote: <span className="font-semibold">{money(mine.unitPrice)}</span> · MOQ {mine.moq.toLocaleString()} · {mine.leadTimeDays} days — <StatusBadge status={mine.status} />
                    <span className="ml-1 text-xs text-slate-400">(submit again to update)</span>
                  </p>
                ) : null}
                <form action={addQuoteAction} className="mt-2 flex flex-wrap items-end gap-2">
                  <input type="hidden" name="rfqId" value={r.id} />
                  <input type="hidden" name="supplierId" value={supplierId} />
                  <label className="text-xs text-slate-500">Unit price
                    <input name="unitPrice" type="number" step="0.01" min="0" required defaultValue={mine?.unitPrice ?? ""} className="mt-0.5 block w-28 rounded-md border border-slate-300 px-2 py-1 text-sm" />
                  </label>
                  <label className="text-xs text-slate-500">MOQ
                    <input name="moq" type="number" min="0" defaultValue={mine?.moq ?? 300} className="mt-0.5 block w-24 rounded-md border border-slate-300 px-2 py-1 text-sm" />
                  </label>
                  <label className="text-xs text-slate-500">Lead time (days)
                    <input name="leadTimeDays" type="number" min="0" defaultValue={mine?.leadTimeDays ?? 45} className="mt-0.5 block w-28 rounded-md border border-slate-300 px-2 py-1 text-sm" />
                  </label>
                  <label className="min-w-40 flex-1 text-xs text-slate-500">Notes
                    <input name="notes" defaultValue={mine?.notes ?? ""} className="mt-0.5 block w-full rounded-md border border-slate-300 px-2 py-1 text-sm" />
                  </label>
                  <button type="submit" className="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-sm font-medium text-white hover:bg-indigo-500">
                    {mine ? "Update quote" : "Submit quote"}
                  </button>
                </form>
              </div>
            );
          })}
          {openRfqs.length === 0 && <p className="px-5 py-6 text-sm text-slate-500">No open RFQs right now.</p>}
        </div>
        {myQuotes.length > 0 && (
          <div className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
            Your quote history: {myQuotes.map((q) => `${q.rfq.code} @ ${money(q.unitPrice)} (${q.status})`).join(" · ")}
          </div>
        )}
      </Card>

      {/* My purchase orders + WIP */}
      <Card>
        <h2 className="border-b border-slate-100 px-5 py-4 text-sm font-semibold text-slate-900">My Purchase Orders ({pos.length})</h2>
        <div className="divide-y divide-slate-100">
          {pos.map((po) => {
            const latest = po.wipUpdates[0];
            const pct = latest?.pctComplete ?? 0;
            return (
              <div key={po.id} className="px-5 py-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm">
                    <span className="font-mono font-semibold text-slate-900">{po.poNumber}</span>{" "}
                    <span className="text-slate-600">{po.style.styleNumber} — {po.style.name}</span>
                    <div className="text-xs text-slate-400">
                      {po.quantity.toLocaleString()} units @ {money(po.unitPrice)} · ex-factory {fmtDate(po.exFactoryDate)} · ship {fmtDate(po.shipDate)}
                      {po.sizeBreakdown && <> · sizes: {po.sizeBreakdown}</>}
                    </div>
                  </div>
                  <StatusBadge status={po.status} />
                </div>
                <div className="mt-2 flex items-center gap-3">
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                    <div className={`h-full rounded-full ${pct >= 100 ? "bg-emerald-500" : "bg-indigo-500"}`} style={{ width: `${pct}%` }} />
                  </div>
                  <span className="text-xs font-medium text-slate-600">{pct}% {latest ? `· ${latest.stage}` : ""}</span>
                </div>
                <form action={addWipUpdateAction} className="mt-2 flex flex-wrap items-end gap-2">
                  <input type="hidden" name="poId" value={po.id} />
                  <select name="stage" className={selectSm}>
                    {WIP_STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                  <input name="pctComplete" type="number" min={0} max={100} placeholder="% complete" required className="w-24 rounded-md border border-slate-300 px-2 py-1 text-xs" />
                  <input name="note" placeholder="Production note…" className="min-w-40 flex-1 rounded-md border border-slate-300 px-2 py-1 text-xs" />
                  <button type="submit" className="rounded-md bg-slate-900 px-2.5 py-1 text-xs font-medium text-white hover:bg-slate-700">Post WIP update</button>
                </form>
              </div>
            );
          })}
          {pos.length === 0 && <p className="px-5 py-6 text-sm text-slate-500">No purchase orders assigned to your company yet.</p>}
        </div>
      </Card>

      <p className="mt-4 text-xs text-slate-400">
        Signed in as {user.email} — contact: {supplier?.contactName} ({supplier?.contactEmail})
      </p>
    </div>
  );
}
