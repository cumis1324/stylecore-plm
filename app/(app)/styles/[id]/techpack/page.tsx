import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { requirePermission } from "@/lib/permissions";
import { updateTechPackAction } from "@/app/actions/styles";
import { fmtDate, money } from "@/lib/constants";
import { bomTotal } from "@/lib/activity";
import { Card, Field, PageHeader, StatusBadge, inputCls } from "@/components/ui";
import PrintButton from "@/components/PrintButton";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) return { title: "Tech Pack" };
  const style = await prisma.style.findFirst({ where: { id: Number(id), orgId: user.orgId } });
  return { title: style ? `Tech Pack — ${style.styleNumber}` : "Tech Pack" };
}

export default async function TechPackPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requirePermission("STYLES", "VIEW");
  const { id } = await params;
  const style = await prisma.style.findFirst({
    where: { id: Number(id), orgId: user.orgId },
    include: {
      bomLines: { include: { material: true }, orderBy: { createdAt: "asc" } },
      techPack: { include: { measurements: true } },
    },
  });
  if (!style) notFound();
  const tp = style.techPack;
  const materialCost = bomTotal(style.bomLines);
  const totalCost = materialCost + style.laborCost + style.overheadCost;
  const rows = tp?.measurements ?? [];
  const editRows = [...rows, { id: -1, point: "", sizeS: "", sizeM: "", sizeL: "", tolerance: "±0.5" }];

  return (
    <div>
      <div className="print:hidden">
        <PageHeader
          title={`Tech Pack — ${style.styleNumber} · v${tp?.version ?? 1}`}
          subtitle="Specification sheet for sampling and production. Every save increments the version and stores a snapshot. Use Print / Save as PDF to share with suppliers."
          action={
            <div className="flex gap-2">
              <a
                href={`/api/export/techpack/${style.id}`}
                className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
              >
                Export Excel
              </a>
              <PrintButton />
            </div>
          }
        />
      </div>

      {/* Printable sheet */}
      <Card className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-slate-900 pb-4">
          <div>
            <div className="text-xs font-semibold uppercase tracking-widest text-slate-500">StyleCore PLM · Tech Pack</div>
            <h2 className="mt-1 text-2xl font-semibold text-slate-900">{style.styleNumber} — {style.name}</h2>
            <p className="mt-1 max-w-2xl text-sm text-slate-600">{style.description}</p>
          </div>
          <StatusBadge status={style.status} />
        </div>

        <dl className="grid grid-cols-2 gap-x-8 gap-y-3 py-5 text-sm sm:grid-cols-4">
          {[
            ["Brand", style.brand],
            ["Season", style.season],
            ["Category", style.category],
            ["Target date", fmtDate(style.targetDate)],
            ["Target retail price", money(style.targetPrice)],
            ["Material cost", money(materialCost)],
            ["Labor + overhead", money(style.laborCost + style.overheadCost)],
            ["Total unit cost", money(totalCost)],
          ].map(([k, v]) => (
            <div key={k}>
              <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">{k}</dt>
              <dd className="mt-0.5 font-medium text-slate-800">{v}</dd>
            </div>
          ))}
        </dl>

        <h3 className="mb-2 mt-2 text-sm font-semibold uppercase tracking-wide text-slate-700">Construction details</h3>
        <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
          {tp?.construction || "No construction details recorded yet — add them in the editor below."}
        </p>

        <h3 className="mb-2 mt-5 text-sm font-semibold uppercase tracking-wide text-slate-700">Care instructions</h3>
        <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
          {tp?.careInstructions || "No care instructions recorded yet."}
        </p>

        <h3 className="mb-2 mt-6 text-sm font-semibold uppercase tracking-wide text-slate-700">Measurements (cm)</h3>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-300 text-xs uppercase tracking-wide text-slate-500">
                <th className="py-2 pr-4 font-medium">Point of measure</th>
                <th className="py-2 pr-4 font-medium">S</th>
                <th className="py-2 pr-4 font-medium">M</th>
                <th className="py-2 pr-4 font-medium">L</th>
                <th className="py-2 font-medium">Tolerance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((m) => (
                <tr key={m.id}>
                  <td className="py-2 pr-4 font-medium text-slate-800">{m.point}</td>
                  <td className="py-2 pr-4">{m.sizeS || "—"}</td>
                  <td className="py-2 pr-4">{m.sizeM || "—"}</td>
                  <td className="py-2 pr-4">{m.sizeL || "—"}</td>
                  <td className="py-2">{m.tolerance}</td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr><td colSpan={5} className="py-4 text-slate-500">No measurements recorded yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>

        <h3 className="mb-2 mt-6 text-sm font-semibold uppercase tracking-wide text-slate-700">Bill of materials summary</h3>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-300 text-xs uppercase tracking-wide text-slate-500">
                <th className="py-2 pr-4 font-medium">Code</th>
                <th className="py-2 pr-4 font-medium">Material</th>
                <th className="py-2 pr-4 font-medium">Placement</th>
                <th className="py-2 pr-4 text-right font-medium">Qty</th>
                <th className="py-2 text-right font-medium">Line cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {style.bomLines.map((l) => (
                <tr key={l.id}>
                  <td className="py-2 pr-4 font-mono text-xs text-slate-500">{l.material.code}</td>
                  <td className="py-2 pr-4 text-slate-800">{l.material.name} <span className="text-slate-400">({l.material.color})</span></td>
                  <td className="py-2 pr-4">{l.placement || "—"}</td>
                  <td className="py-2 pr-4 text-right">{l.quantity} {l.unit}</td>
                  <td className="py-2 text-right font-medium">{money(l.quantity * l.unitPrice)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-slate-300 font-semibold">
                <td className="py-2" colSpan={4}>Total material cost</td>
                <td className="py-2 text-right">{money(materialCost)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
        <p className="mt-6 border-t border-slate-100 pt-3 text-xs text-slate-400">
          Generated by StyleCore PLM · {style.styleNumber} · last updated {fmtDate(style.updatedAt)}
        </p>
      </Card>

      {/* Editor */}
      <Card className="print:hidden mt-6 p-6">
        <h2 className="mb-4 text-sm font-semibold text-slate-900">Edit tech pack</h2>
        <form action={updateTechPackAction} className="space-y-5">
          <input type="hidden" name="styleId" value={style.id} />
          <Field label="Construction details">
            <textarea name="construction" rows={3} defaultValue={tp?.construction ?? ""} className={inputCls} placeholder="Seams, stitching, finishing, trims application…" />
          </Field>
          <Field label="Care instructions">
            <textarea name="careInstructions" rows={2} defaultValue={tp?.careInstructions ?? ""} className={inputCls} placeholder="Washing, drying, ironing…" />
          </Field>
          <div>
            <div className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-500">
              Measurements — edit values, fill the blank row to add a new point
            </div>
            <div className="space-y-2">
              <div className="grid grid-cols-12 gap-2 text-xs font-medium text-slate-400">
                <span className="col-span-4">Point</span><span className="col-span-2">S</span>
                <span className="col-span-2">M</span><span className="col-span-2">L</span>
                <span className="col-span-2">Tolerance</span>
              </div>
              {editRows.map((m) => (
                <div key={m.id} className="grid grid-cols-12 gap-2">
                  <input name="point" defaultValue={m.point} placeholder="e.g. Chest" className={`${inputCls} col-span-4`} />
                  <input name="sizeS" defaultValue={m.sizeS} className={`${inputCls} col-span-2`} />
                  <input name="sizeM" defaultValue={m.sizeM} className={`${inputCls} col-span-2`} />
                  <input name="sizeL" defaultValue={m.sizeL} className={`${inputCls} col-span-2`} />
                  <input name="tolerance" defaultValue={m.tolerance} className={`${inputCls} col-span-2`} />
                </div>
              ))}
            </div>
            <p className="mt-2 text-xs text-slate-400">Clear a row&apos;s point name to remove it on save.</p>
          </div>
          <button type="submit" className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-500">
            Save tech pack
          </button>
        </form>
      </Card>

      <p className="print:hidden mt-4 text-xs text-slate-400">
        Version history for this tech pack (v{tp?.version ?? 1}) and the style BOM is listed on the{" "}
        <Link href={`/styles/${style.id}`} className="text-indigo-600 hover:underline">style detail page</Link> — snapshots are stored on every save.
      </p>

      <Link href={`/styles/${style.id}`} className="print:hidden mt-2 inline-block text-sm text-slate-500 hover:text-slate-800">
        ← Back to style
      </Link>
    </div>
  );
}
