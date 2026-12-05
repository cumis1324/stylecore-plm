import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { computeScorecard } from "@/lib/scorecard";
import { fmtDate } from "@/lib/constants";
import { Card, PageHeader, Stars, StatusBadge } from "@/components/ui";
import { requirePermission } from "@/lib/permissions";

export const metadata: Metadata = { title: "Supplier" };
export const dynamic = "force-dynamic";

function endOfDay(d: Date): number {
  const x = new Date(d);
  x.setHours(23, 59, 59, 999);
  return x.getTime();
}

function Bar({ pct }: { pct: number | null }) {
  if (pct === null) return <div className="h-2 w-full rounded-full bg-slate-100" />;
  const tone = pct >= 80 ? "bg-emerald-500" : pct >= 60 ? "bg-amber-500" : "bg-rose-500";
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
      <div className={`h-full rounded-full ${tone}`} style={{ width: `${Math.max(0, Math.min(100, pct))}%` }} />
    </div>
  );
}

export default async function SupplierDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requirePermission("SUPPLIERS", "VIEW");
  const { id } = await params;
  const supplierId = Number(id);
  const supplier = await prisma.supplier.findFirst({ where: { id: supplierId, orgId: user.orgId } });
  if (!supplier) notFound();

  const [samples, qualityItems, pos] = await Promise.all([
    prisma.sample.findMany({ where: { supplierId, style: { orgId: user.orgId } }, include: { style: true }, orderBy: { createdAt: "desc" } }),
    prisma.qualityItem.findMany({ where: { supplierId, orgId: user.orgId }, orderBy: { createdAt: "desc" } }),
    prisma.purchaseOrder.findMany({ where: { supplierId, orgId: user.orgId }, include: { style: true }, orderBy: { createdAt: "desc" } }),
  ]);

  // On-time sample = reached a received state (RECEIVED / APPROVED / REJECTED)
  // no later than its due date (last-update timestamp is the receipt proxy).
  const evaluatedSamples = samples.filter(
    (s) => s.dueDate && ["RECEIVED", "APPROVED", "REJECTED"].includes(s.status)
  );
  const samplesOnTime = evaluatedSamples.filter(
    (s) => s.dueDate && s.updatedAt.getTime() <= endOfDay(s.dueDate)
  ).length;
  const qualityPass = qualityItems.filter((q) => q.result === "PASS").length;
  const qualityFail = qualityItems.filter((q) => q.result === "FAIL").length;
  // On-time delivery = DELIVERED no later than ship date (fallback ex-factory date).
  const delivered = pos.filter((p) => p.status === "DELIVERED" && (p.shipDate ?? p.exFactoryDate));
  const posOnTime = delivered.filter((p) => {
    const target = p.shipDate ?? p.exFactoryDate;
    return target ? p.updatedAt.getTime() <= endOfDay(target) : false;
  }).length;

  const card = computeScorecard({
    samplesTotal: evaluatedSamples.length,
    samplesOnTime,
    qualityPass,
    qualityFail,
    posDelivered: delivered.length,
    posOnTime,
    rating: supplier.rating,
  });

  return (
    <div>
      <PageHeader
        title={supplier.name}
        subtitle={`${supplier.country} · ${supplier.contactName || "—"} · ${supplier.contactEmail || "—"}`}
        action={<Stars rating={supplier.rating} />}
      />

      <Card className="mb-6 p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-900">Supplier scorecard</h2>
          <div className="text-sm text-slate-600">
            Composite score:{" "}
            <span className="text-lg font-bold text-slate-900">
              {card.composite !== null ? `${card.composite}%` : "—"}
            </span>
          </div>
        </div>
        <div className="mt-2"><Bar pct={card.composite} /></div>
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {card.components.map((c) => (
            <div key={c.key} className="rounded-lg bg-slate-50 p-3">
              <div className="flex items-baseline justify-between text-sm">
                <span className="font-medium text-slate-700">{c.label}</span>
                <span className="font-semibold text-slate-900">{c.pct !== null ? `${c.pct}%` : "No data"}</span>
              </div>
              <div className="mt-2"><Bar pct={c.pct} /></div>
              <div className="mt-1.5 text-xs text-slate-400">{c.detail} · weight {c.weight}%</div>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-slate-400">
          Composite is the weighted mean of the components that have data (on-time samples 30%, quality pass 30%,
          PO delivery 25%, team rating 15%). Sample receipt timing uses the sample&apos;s last-update date as the
          receipt proxy; PO delivery timing uses the PO&apos;s last-update date against its ship / ex-factory date.
        </p>
      </Card>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card className="p-5">
          <h2 className="mb-3 text-sm font-semibold text-slate-900">Samples ({samples.length})</h2>
          <ul className="space-y-2 text-sm">
            {samples.slice(0, 8).map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-2">
                <span>
                  <Link href={`/styles/${s.styleId}`} className="font-medium text-indigo-600 hover:underline">{s.style.styleNumber}</Link>{" "}
                  <span className="text-slate-500">{s.type} · due {fmtDate(s.dueDate)}</span>
                </span>
                <StatusBadge status={s.status} />
              </li>
            ))}
            {samples.length === 0 && <li className="text-slate-500">No samples yet.</li>}
          </ul>
        </Card>
        <Card className="p-5">
          <h2 className="mb-3 text-sm font-semibold text-slate-900">Quality items ({qualityItems.length})</h2>
          <ul className="space-y-2 text-sm">
            {qualityItems.slice(0, 8).map((q) => (
              <li key={q.id} className="flex items-center justify-between gap-2">
                <span className="text-slate-700">{q.title}</span>
                <StatusBadge status={q.result} />
              </li>
            ))}
            {qualityItems.length === 0 && <li className="text-slate-500">No quality items yet.</li>}
          </ul>
        </Card>
        <Card className="p-5">
          <h2 className="mb-3 text-sm font-semibold text-slate-900">Purchase orders ({pos.length})</h2>
          <ul className="space-y-2 text-sm">
            {pos.slice(0, 8).map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-2">
                <span className="text-slate-700">
                  <span className="font-mono text-xs">{p.poNumber}</span> · {p.style.styleNumber} · ship {fmtDate(p.shipDate ?? p.exFactoryDate)}
                </span>
                <StatusBadge status={p.status} />
              </li>
            ))}
            {pos.length === 0 && <li className="text-slate-500">No purchase orders yet.</li>}
          </ul>
        </Card>
      </div>

      <div className="mt-6 flex gap-4 text-sm">
        <Link href="/suppliers" className="text-slate-500 hover:text-slate-800">← All suppliers</Link>
        <Link href={`/suppliers?edit=${supplier.id}`} className="text-indigo-600 hover:underline">Edit supplier →</Link>
      </div>
    </div>
  );
}
