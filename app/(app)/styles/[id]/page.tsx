import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { addBomLineAction, deleteBomLineAction, addCommentAction } from "@/app/actions/styles";
import { updateSampleAction, saveSampleMeasurementsAction } from "@/app/actions/samples";
import { createMilestoneAction, updateMilestoneStatusAction, deleteMilestoneAction } from "@/app/actions/milestones";
import { addColorAction, deleteColorAction, addSizeAction, deleteSizeAction, toggleVariantAction } from "@/app/actions/variants";
import { createScenarioAction, deleteScenarioAction, createRfqAction } from "@/app/actions/costing";
import { createApprovalAction, decideApprovalAction } from "@/app/actions/approvals";
import { duplicateStyleAction } from "@/app/actions/styles";
import {
  createPackagingItemAction, deletePackagingItemAction, addProofVersionAction, updateProofAction,
} from "@/app/actions/packaging";
import { setCurrencyAction } from "@/app/actions/settings";
import {
  fmtDate, isOverdue, money, SAMPLE_STATUSES, MILESTONE_STATUSES, toISODate,
  APPROVAL_ENTITY_TYPES, ROLES,
  PACKAGING_TYPES, PROOF_STATUSES, CURRENCIES,
} from "@/lib/constants";
import { bomTotal, bomLineCost, scenarioLanded, scenarioRetail } from "@/lib/activity";
import { parseStepsJson } from "@/lib/approvals";
import { getDisplayCurrency, getRates, fmtMoney } from "@/lib/currency";
import { getCurrentUser } from "@/lib/auth";
import { requirePermission } from "@/lib/permissions";
import { styleSustainability, compositionBreakdown } from "@/lib/sustainability";
import Attachments from "@/components/Attachments";
import MentionText from "@/components/MentionText";
import { specForSize, parseTolerance, overallResult, type PointResult } from "@/lib/measurements";
import { Badge, Card, Field, PageHeader, PrimaryLink, StatusBadge, inputCls } from "@/components/ui";
import { statusLabel, typeLabel } from "@/lib/i18n";
import { getLocale } from "@/lib/locale-server";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) return { title: "Style" };
  const style = await prisma.style.findFirst({ where: { id: Number(id), orgId: user.orgId } });
  return { title: style ? `${style.styleNumber} — ${style.name}` : "Style" };
}

const selectSm = "rounded-md border border-slate-300 px-2 py-1 text-xs";

export default async function StyleDetailPage({
  params, searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ bomColor?: string; uploadError?: string; uploaded?: string }>;
}) {
  const locale = await getLocale();
  const user = await requirePermission("STYLES", "VIEW");
  const { id } = await params;
  const { bomColor, uploadError, uploaded } = await searchParams;
  const styleId = Number(id);
  const [style, materials, suppliers, approvals, versions, attachments, packaging, displayCurrency, rates, orgUsers] = await Promise.all([
    prisma.style.findFirst({
      where: { id: styleId, orgId: user.orgId },
      include: {
        bomLines: { include: { material: true }, orderBy: { createdAt: "asc" } },
        samples: { include: { supplier: true, measurements: { orderBy: { id: "asc" } } }, orderBy: { createdAt: "desc" } },
        milestones: { orderBy: { dueDate: "asc" } },
        techPack: { include: { measurements: { orderBy: { id: "asc" } } } },
        comments: { include: { user: true }, orderBy: { createdAt: "desc" } },
        activities: { include: { user: true }, orderBy: { createdAt: "desc" }, take: 20 },
        colors: { orderBy: { id: "asc" } },
        sizes: { orderBy: { sortOrder: "asc" } },
        variants: { include: { color: true, size: true }, orderBy: { sku: "asc" } },
        costScenarios: { include: { supplier: true }, orderBy: { createdAt: "asc" } },
        rfqs: { include: { quotes: { include: { supplier: true } } }, orderBy: { createdAt: "desc" } },
      },
    }),
    prisma.material.findMany({ where: { orgId: user.orgId }, orderBy: { code: "asc" } }),
    prisma.supplier.findMany({ where: { orgId: user.orgId }, orderBy: { name: "asc" } }),
    prisma.approval.findMany({ where: { styleId, orgId: user.orgId }, orderBy: { createdAt: "desc" } }),
    prisma.versionHistory.findMany({ where: { styleId }, orderBy: { createdAt: "desc" }, take: 20 }),
    prisma.attachment.findMany({ where: { entityType: "STYLE", entityId: styleId, orgId: user.orgId }, orderBy: { createdAt: "asc" } }),
    prisma.packagingItem.findMany({
      where: { styleId },
      include: { proofs: { orderBy: { version: "asc" } } },
      orderBy: { createdAt: "asc" },
    }),
    getDisplayCurrency(),
    getRates(user.orgId),
    prisma.user.findMany({ where: { orgId: user.orgId, active: true }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);
  if (!style) notFound();
  const sustainability = styleSustainability(style.bomLines);
  const composition = compositionBreakdown(style.bomLines);
  const dm = (usd: number) => fmtMoney(usd, displayCurrency, rates);

  const materialCost = bomTotal(style.bomLines);
  const totalCost = materialCost + style.laborCost + style.overheadCost;
  const margin = style.targetPrice > 0 ? ((style.targetPrice - totalCost) / style.targetPrice) * 100 : 0;
  const visibleBomLines = bomColor
    ? style.bomLines.filter((l) => l.colorScope === "ALL" || l.colorScope === bomColor)
    : style.bomLines;
  const filteredBomCost = bomTotal(visibleBomLines);

  return (
    <div>
      <PageHeader
        title={`${style.styleNumber} — ${style.name}`}
        subtitle={`${style.brand} · ${style.season} · ${style.category}`}
        action={
          <div className="flex gap-2">
            <Link href={`/dpp/${style.id}`} className="inline-flex items-center rounded-lg border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-sm font-medium text-emerald-700 hover:bg-emerald-100">
              Digital Product Passport
            </Link>
            <Link href={`/styles/${style.id}/techpack`} className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
              Tech pack
            </Link>
            <form action={duplicateStyleAction}>
              <input type="hidden" name="id" value={style.id} />
              <button type="submit" className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
                Duplicate
              </button>
            </form>
            <PrimaryLink href={`/styles/${style.id}/edit`}>Edit style</PrimaryLink>
          </div>
        }
      />
      {uploadError && (
        <div className="mb-4 rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-700 ring-1 ring-inset ring-rose-200">Upload failed: {uploadError}</div>
      )}
      {uploaded && (
        <div className="mb-4 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-700 ring-1 ring-inset ring-emerald-200">File uploaded.</div>
      )}

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <StatusBadge status={style.status} />
        <span className="text-sm text-slate-500">Target date: <span className="font-medium text-slate-800">{fmtDate(style.targetDate)}</span></span>
        {style.actualDate && (
          <span className="text-sm text-slate-500">Completed: <span className="font-medium text-slate-800">{fmtDate(style.actualDate)}</span></span>
        )}
        <span className="text-sm text-slate-500">Last updated {fmtDate(style.updatedAt)}</span>
      </div>
      {style.description && <p className="mb-6 max-w-3xl text-sm leading-relaxed text-slate-600">{style.description}</p>}

      {/* Costing summary */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-slate-900">Costing summary</h2>
        <form action={setCurrencyAction} className="flex items-center gap-2 text-xs text-slate-500">
          <input type="hidden" name="returnTo" value={`/styles/${style.id}`} />
          <span>Display currency</span>
          <select name="currency" defaultValue={displayCurrency} className="rounded-md border border-slate-300 px-2 py-1 text-xs">
            {CURRENCIES.map((c) => <option key={c.code} value={c.code}>{c.code}</option>)}
          </select>
          <button type="submit" className="rounded-md bg-slate-100 px-2 py-1 font-medium text-slate-700 hover:bg-slate-200">Apply</button>
          {displayCurrency !== "USD" && <span>· converted at {rates[displayCurrency]} {displayCurrency}/USD</span>}
        </form>
      </div>
      <div className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
        {[
          { label: "Material cost (BOM)", value: dm(materialCost) },
          { label: "Labor + overhead", value: dm(style.laborCost + style.overheadCost) },
          { label: "Total unit cost", value: dm(totalCost) },
          { label: "Target price · margin", value: `${dm(style.targetPrice)} · ${margin.toFixed(1)}%` },
        ].map((k) => (
          <Card key={k.label} className="p-4">
            <div className="text-xs font-medium uppercase tracking-wide text-slate-500">{k.label}</div>
            <div className="mt-1 text-xl font-semibold text-slate-900">{k.value}</div>
          </Card>
        ))}
      </div>

      <div className="mb-6 grid grid-cols-1 gap-6 xl:grid-cols-2">
        {/* Photos & attachments */}
        <Card className="p-5">
          <h2 className="mb-3 text-sm font-semibold text-slate-900">Photos & Attachments ({attachments.length})</h2>
          <Attachments attachments={attachments} entityType="STYLE" entityId={style.id} returnTo={`/styles/${style.id}`} />
        </Card>

        {/* Sustainability */}
        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Sustainability</h2>
            <Link href={`/dpp/${style.id}`} className="text-xs font-medium text-emerald-700 hover:underline">Open Digital Product Passport →</Link>
          </div>
          <div className="flex flex-wrap gap-6">
            <div>
              <div className="text-xs font-medium uppercase tracking-wide text-slate-500">Eco score (BOM-weighted)</div>
              <div className="mt-1 text-2xl font-semibold text-slate-900">{sustainability.score.toFixed(0)} <span className="text-sm font-normal text-slate-400">/ 100</span></div>
            </div>
            <div>
              <div className="text-xs font-medium uppercase tracking-wide text-slate-500">Est. carbon per unit</div>
              <div className="mt-1 text-2xl font-semibold text-slate-900">{sustainability.carbonKg.toFixed(2)} <span className="text-sm font-normal text-slate-400">kg CO2e</span></div>
            </div>
          </div>
          {composition.length > 0 && (
            <div className="mt-4 space-y-2">
              {composition.slice(0, 4).map((b) => (
                <div key={b.composition}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700">{b.composition}</span>
                    <span className="text-slate-500">{b.pct.toFixed(1)}%</span>
                  </div>
                  <div className="mt-1 h-1.5 rounded-full bg-slate-100">
                    <div className="h-1.5 rounded-full bg-emerald-500" style={{ width: `${b.pct}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* BOM */}
      <Card className="mb-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
          <h2 className="text-sm font-semibold text-slate-900">
            Bill of Materials v{style.bomVersion} ({style.bomLines.length} lines){" "}
            <a href={`/api/export/bom?styleId=${style.id}`} className="ml-2 text-xs font-medium text-indigo-600 hover:underline">Export CSV</a>
          </h2>
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-slate-400">Filter by color:</span>
            <Link href={`/styles/${style.id}`} className={`rounded-full px-2 py-0.5 font-medium ring-1 ring-inset ${!bomColor ? "bg-indigo-600 text-white ring-indigo-600" : "bg-white text-slate-600 ring-slate-300"}`}>All</Link>
            {style.colors.map((c) => (
              <Link key={c.id} href={`/styles/${style.id}?bomColor=${c.code}`} className={`rounded-full px-2 py-0.5 font-medium ring-1 ring-inset ${bomColor === c.code ? "bg-indigo-600 text-white ring-indigo-600" : "bg-white text-slate-600 ring-slate-300"}`}>
                {c.name}
              </Link>
            ))}
            {bomColor && <span className="ml-1 text-slate-500">Filtered material cost: <span className="font-semibold text-slate-800">{money(filteredBomCost)}</span></span>}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                <th className="px-5 py-2.5 font-medium">Material</th>
                <th className="px-5 py-2.5 font-medium">Placement</th>
                <th className="px-5 py-2.5 font-medium">Color / Size scope</th>
                <th className="px-5 py-2.5 text-right font-medium">Qty</th>
                <th className="px-5 py-2.5 text-right font-medium">Waste %</th>
                <th className="px-5 py-2.5 text-right font-medium">Unit price</th>
                <th className="px-5 py-2.5 text-right font-medium">Line cost (incl. waste)</th>
                <th className="px-5 py-2.5"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleBomLines.map((l) => (
                <tr key={l.id} className="hover:bg-slate-50">
                  <td className="px-5 py-2.5">
                    <span className="font-mono text-xs text-slate-500">{l.material.code}</span>{" "}
                    <span className="font-medium text-slate-800">{l.material.name}</span>
                    <div className="text-xs text-slate-400">{l.material.composition} · {l.material.color}</div>
                  </td>
                  <td className="px-5 py-2.5 text-slate-600">{l.placement || "—"}</td>
                  <td className="px-5 py-2.5 text-slate-600">{l.colorScope} / {l.sizeScope}</td>
                  <td className="px-5 py-2.5 text-right">{l.quantity} {l.unit}</td>
                  <td className="px-5 py-2.5 text-right">{l.wastePct}%</td>
                  <td className="px-5 py-2.5 text-right">{money(l.unitPrice)}</td>
                  <td className="px-5 py-2.5 text-right font-medium">{money(bomLineCost(l))}</td>
                  <td className="px-5 py-2.5 text-right">
                    <form action={deleteBomLineAction}>
                      <input type="hidden" name="id" value={l.id} />
                      <button className="text-xs font-medium text-rose-600 hover:underline" type="submit">Remove</button>
                    </form>
                  </td>
                </tr>
              ))}
              {visibleBomLines.length === 0 && (
                <tr><td colSpan={8} className="px-5 py-6 text-center text-slate-500">No BOM lines match — add the first material below.</td></tr>
              )}
            </tbody>
            <tfoot>
              <tr className="border-t border-slate-200 bg-slate-50 text-sm font-semibold">
                <td className="px-5 py-2.5" colSpan={6}>Total material cost{bomColor ? ` (color: ${bomColor})` : ""}</td>
                <td className="px-5 py-2.5 text-right">{money(bomColor ? filteredBomCost : materialCost)}</td>
                <td></td>
              </tr>
            </tfoot>
          </table>
        </div>
        <form action={addBomLineAction} className="grid grid-cols-1 gap-3 border-t border-slate-100 p-5 sm:grid-cols-6">
          <input type="hidden" name="styleId" value={style.id} />
          <div className="sm:col-span-2">
            <Field label="Material">
              <select name="materialId" className={inputCls} required>
                {materials.map((m) => (
                  <option key={m.id} value={m.id}>{m.code} — {m.name} ({money(m.unitPrice)}/{m.unit})</option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="Placement">
            <input name="placement" placeholder="Shell, Lining…" className={inputCls} />
          </Field>
          <Field label="Color scope">
            <select name="colorScope" className={inputCls}>
              <option value="ALL">All colors</option>
              {style.colors.map((c) => <option key={c.id} value={c.code}>{c.name} ({c.code})</option>)}
            </select>
          </Field>
          <Field label="Quantity">
            <input name="quantity" type="number" step="0.01" min="0" defaultValue={1} className={inputCls} required />
          </Field>
          <Field label="Waste %">
            <input name="wastePct" type="number" step="0.5" min="0" defaultValue={3} className={inputCls} />
          </Field>
          <div className="flex items-end">
            <button type="submit" className="w-full rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700">
              + Add BOM line
            </button>
          </div>
          <input type="hidden" name="sizeScope" value="ALL" />
        </form>
      </Card>

      {/* Variants & SKU matrix */}
      <Card className="mb-6">
        <h2 className="border-b border-slate-100 px-5 py-4 text-sm font-semibold text-slate-900">
          Colors, Sizes & SKU Matrix ({style.variants.filter((v) => v.active).length} active SKUs)
        </h2>
        <div className="grid grid-cols-1 gap-6 p-5 lg:grid-cols-2">
          <div>
            <div className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-500">Colors</div>
            <div className="flex flex-wrap gap-2">
              {style.colors.map((c) => (
                <span key={c.id} className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 py-1 pl-2 pr-1 text-xs font-medium text-slate-700">
                  {c.hex && <span className="h-3 w-3 rounded-full ring-1 ring-slate-300" style={{ backgroundColor: c.hex }} />}
                  {c.name} <span className="font-mono text-slate-400">{c.code}</span>
                  <form action={deleteColorAction}>
                    <input type="hidden" name="id" value={c.id} />
                    <button type="submit" className="rounded-full px-1 text-rose-500 hover:bg-rose-50" title="Remove color">×</button>
                  </form>
                </span>
              ))}
              {style.colors.length === 0 && <span className="text-sm text-slate-500">No colors yet. Add the first colorway.</span>}
            </div>
            <form action={addColorAction} className="mt-3 flex flex-wrap items-end gap-2">
              <input type="hidden" name="styleId" value={style.id} />
              <input name="name" required placeholder="Color name (Black)" className="w-36 rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm" />
              <input name="code" required placeholder="Code (BLK)" className="w-24 rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm uppercase" />
              <input name="hex" type="color" className="h-9 w-10 rounded-lg border border-slate-300" defaultValue="#333333" />
              <button type="submit" className="rounded-lg bg-slate-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-slate-700">+ Color</button>
            </form>
          </div>
          <div>
            <div className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-500">Sizes</div>
            <div className="flex flex-wrap gap-2">
              {style.sizes.map((s) => (
                <span key={s.id} className="inline-flex items-center gap-1 rounded-md bg-slate-100 py-1 pl-2 pr-1 text-xs font-medium text-slate-700">
                  {s.label}
                  <form action={deleteSizeAction}>
                    <input type="hidden" name="id" value={s.id} />
                    <button type="submit" className="rounded px-1 text-rose-500 hover:bg-rose-50" title="Remove size">×</button>
                  </form>
                </span>
              ))}
              {style.sizes.length === 0 && <span className="text-sm text-slate-500">No sizes yet. Add the first size.</span>}
            </div>
            <form action={addSizeAction} className="mt-3 flex items-end gap-2">
              <input type="hidden" name="styleId" value={style.id} />
              <input name="label" required placeholder="Size (XXL)" className="w-28 rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm uppercase" />
              <button type="submit" className="rounded-lg bg-slate-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-slate-700">+ Size</button>
            </form>
          </div>
        </div>
        {style.colors.length > 0 && style.sizes.length > 0 ? (
          <div className="overflow-x-auto border-t border-slate-100">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="px-5 py-2 font-medium">Color \ Size</th>
                  {style.sizes.map((s) => <th key={s.id} className="px-3 py-2 font-medium">{s.label}</th>)}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {style.colors.map((c) => (
                  <tr key={c.id}>
                    <td className="px-5 py-2 font-medium text-slate-700">{c.name}</td>
                    {style.sizes.map((s) => {
                      const v = style.variants.find((x) => x.colorId === c.id && x.sizeId === s.id);
                      return (
                        <td key={s.id} className="px-3 py-2">
                          {v ? (
                            <form action={toggleVariantAction} className="inline">
                              <input type="hidden" name="id" value={v.id} />
                              <button type="submit" title={v.active ? "Click to deactivate SKU" : "Click to activate SKU"} className={`rounded px-1.5 py-0.5 font-mono ring-1 ring-inset ${v.active ? "bg-emerald-50 text-emerald-700 ring-emerald-200" : "bg-slate-50 text-slate-400 line-through ring-slate-200"}`}>
                                {v.sku}
                              </button>
                            </form>
                          ) : "—"}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="border-t border-slate-100 px-5 py-4 text-sm text-slate-500">Add at least one color and one size to generate the SKU matrix.</p>
        )}
      </Card>

      {/* Costing scenarios */}
      <Card className="mb-6">
        <h2 className="border-b border-slate-100 px-5 py-4 text-sm font-semibold text-slate-900">
          Costing Scenarios ({style.costScenarios.length})
        </h2>
        {style.costScenarios.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                  <th className="px-5 py-2.5 font-medium">Scenario</th>
                  <th className="px-5 py-2.5 font-medium">Supplier</th>
                  <th className="px-5 py-2.5 text-right font-medium">Materials</th>
                  <th className="px-5 py-2.5 text-right font-medium">Labor + OH</th>
                  <th className="px-5 py-2.5 text-right font-medium">Freight</th>
                  <th className="px-5 py-2.5 text-right font-medium">Duty</th>
                  <th className="px-5 py-2.5 text-right font-medium">Landed cost</th>
                  <th className="px-5 py-2.5 text-right font-medium">Sugg. retail</th>
                  <th className="px-5 py-2.5"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {style.costScenarios.map((sc) => {
                  const landed = scenarioLanded(sc);
                  const cheapest = Math.min(...style.costScenarios.map(scenarioLanded));
                  return (
                    <tr key={sc.id} className={landed === cheapest ? "bg-emerald-50/50" : "hover:bg-slate-50"}>
                      <td className="px-5 py-2.5 font-medium text-slate-800">
                        {sc.name}
                        {landed === cheapest && <span className="ml-2"><Badge tone="green">Lowest landed</Badge></span>}
                        {sc.notes && <div className="text-xs font-normal text-slate-400">{sc.notes}</div>}
                      </td>
                      <td className="px-5 py-2.5 text-slate-600">{sc.supplier?.name ?? "—"}</td>
                      <td className="px-5 py-2.5 text-right">{dm(sc.materialCost)}</td>
                      <td className="px-5 py-2.5 text-right">{dm(sc.laborCost + sc.overheadCost)}</td>
                      <td className="px-5 py-2.5 text-right">{dm(sc.freightCost)}</td>
                      <td className="px-5 py-2.5 text-right">{sc.dutyPct}%</td>
                      <td className="px-5 py-2.5 text-right font-semibold">{dm(landed)}</td>
                      <td className="px-5 py-2.5 text-right">{dm(scenarioRetail(landed, sc.marginPct))} <span className="text-xs text-slate-400">@{sc.marginPct}%</span></td>
                      <td className="px-5 py-2.5 text-right">
                        <form action={deleteScenarioAction}>
                          <input type="hidden" name="id" value={sc.id} />
                          <button type="submit" className="text-xs font-medium text-rose-600 hover:underline">Delete</button>
                        </form>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="px-5 py-4 text-sm text-slate-500">No costing scenarios yet. Add one below to compare factory options.</p>
        )}
        <form action={createScenarioAction} className="grid grid-cols-2 gap-3 border-t border-slate-100 p-5 md:grid-cols-4">
          <input type="hidden" name="styleId" value={style.id} />
          <Field label="Scenario name"><input name="name" required placeholder="e.g. Jakarta FOB" className={inputCls} /></Field>
          <Field label="Supplier">
            <select name="supplierId" className={inputCls}>
              <option value="">—</option>
              {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </Field>
          <Field label="Material cost (blank = BOM)"><input name="materialCost" type="number" step="0.01" min="0" placeholder={materialCost.toFixed(2)} className={inputCls} /></Field>
          <Field label="Use current BOM cost">
            <select name="useBom" className={inputCls}><option value="1">Yes — snapshot BOM</option><option value="0">No — manual</option></select>
          </Field>
          <Field label="Labor"><input name="laborCost" type="number" step="0.01" min="0" defaultValue={style.laborCost} className={inputCls} /></Field>
          <Field label="Overhead"><input name="overheadCost" type="number" step="0.01" min="0" defaultValue={style.overheadCost} className={inputCls} /></Field>
          <Field label="Freight / unit"><input name="freightCost" type="number" step="0.01" min="0" defaultValue={0} className={inputCls} /></Field>
          <Field label="Duty %"><input name="dutyPct" type="number" step="0.1" min="0" defaultValue={0} className={inputCls} /></Field>
          <Field label="Target margin %"><input name="marginPct" type="number" step="1" min="0" max="95" defaultValue={55} className={inputCls} /></Field>
          <Field label="Notes"><input name="notes" placeholder="Terms, incoterm…" className={inputCls} /></Field>
          <div className="flex items-end">
            <button type="submit" className="w-full rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700">+ Add scenario</button>
          </div>
        </form>
      </Card>

      {/* RFQs for this style */}
      <Card className="mb-6">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 className="text-sm font-semibold text-slate-900">RFQs ({style.rfqs.length})</h2>
          <Link href="/rfqs" className="text-xs font-medium text-indigo-600 hover:underline">Open RFQ board →</Link>
        </div>
        <div className="divide-y divide-slate-100">
          {style.rfqs.map((r) => (
            <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3">
              <div className="text-sm">
                <Link href={`/rfqs/${r.id}`} className="font-mono text-xs text-indigo-600 hover:underline">{r.code}</Link>{" "}
                <span className="font-medium text-slate-800">{r.title}</span>
                <div className="text-xs text-slate-400">{r.quotes.length} quote(s) · due {fmtDate(r.dueDate)}</div>
              </div>
              <StatusBadge status={r.status} />
            </div>
          ))}
          {style.rfqs.length === 0 && <p className="px-5 py-4 text-sm text-slate-500">No RFQs yet for this style.</p>}
        </div>
        <form action={createRfqAction} className="flex flex-wrap items-end gap-3 border-t border-slate-100 p-5">
          <input type="hidden" name="styleId" value={style.id} />
          <div className="min-w-52 flex-1">
            <Field label="New RFQ title"><input name="title" required placeholder="e.g. AW26 bulk costing — 3 factories" className={inputCls} /></Field>
          </div>
          <Field label="Quotes due"><input name="dueDate" type="date" className={inputCls} /></Field>
          <button type="submit" className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700">+ Open RFQ</button>
        </form>
      </Card>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {/* Samples */}
        <Card>
          <h2 className="border-b border-slate-100 px-5 py-4 text-sm font-semibold text-slate-900">
            Samples ({style.samples.length})
          </h2>
          <div className="divide-y divide-slate-100">
            {style.samples.map((s) => (
              <div key={s.id} className="px-5 py-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-sm">
                    <span className="font-medium text-slate-800">{typeLabel(locale, "sampleType", s.type)}</span>{" "}
                    <span className="text-slate-500">· size {s.size} · qty {s.quantity}</span>
                    <div className="text-xs text-slate-400">
                      {s.supplier?.name ?? "No supplier"} · due {fmtDate(s.dueDate)}
                      {isOverdue(s.dueDate, s.status) && <span className="font-medium text-rose-600"> · overdue</span>}
                    </div>
                  </div>
                  <form action={updateSampleAction} className="flex items-center gap-2">
                    <input type="hidden" name="id" value={s.id} />
                    <input type="hidden" name="type" value={s.type} />
                    <input type="hidden" name="size" value={s.size} />
                    <input type="hidden" name="quantity" value={s.quantity} />
                    <input type="hidden" name="supplierId" value={s.supplierId ?? ""} />
                    <input type="hidden" name="dueDate" value={toISODate(s.dueDate)} />
                    <input type="hidden" name="fittingComments" value={s.fittingComments} />
                    <select name="status" defaultValue={s.status} className={selectSm}>
                      {SAMPLE_STATUSES.map((st) => <option key={st} value={st}>{statusLabel(locale, st)}</option>)}
                    </select>
                    <button type="submit" className="rounded-md bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-200">Save</button>
                  </form>
                </div>
                <div className="mt-1.5 flex items-center gap-2">
                  <StatusBadge status={s.status} />
                  {s.fittingComments && <p className="text-xs italic text-slate-500">“{s.fittingComments}”</p>}
                </div>
                {(() => {
                  const tpPoints = style.techPack?.measurements ?? [];
                  const measured = new Map(s.measurements.map((m) => [m.measurementId, m]));
                  const overall = overallResult(s.measurements.map((m) => m.result as PointResult));
                  return (
                    <div className="mt-2 rounded-lg bg-slate-50 p-3">
                      <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                        <span>Measurement evaluation (size {s.size})</span>
                        {overall && <StatusBadge status={overall} />}
                        {s.measurements.length > 0 && (
                          <span className="font-normal text-slate-400">
                            {s.measurements.filter((m) => m.result === "PASS").length}/{s.measurements.length} points in tolerance
                          </span>
                        )}
                      </div>
                      {tpPoints.length === 0 ? (
                        <p className="mt-1 text-xs text-slate-500">No tech-pack measurement points for this style yet.</p>
                      ) : (
                        <form action={saveSampleMeasurementsAction} className="mt-2">
                          <input type="hidden" name="sampleId" value={s.id} />
                          <table className="w-full text-left text-xs">
                            <thead>
                              <tr className="text-slate-400">
                                <th className="py-1 font-medium">Point</th>
                                <th className="py-1 font-medium">Spec</th>
                                <th className="py-1 font-medium">Tol ±</th>
                                <th className="py-1 font-medium">Actual</th>
                                <th className="py-1 font-medium">Result</th>
                              </tr>
                            </thead>
    <tbody>
                              {tpPoints.map((p) => {
                                const spec = specForSize(p, s.size);
                                const entry = measured.get(p.id);
                                return (
                                  <tr key={p.id} className="border-t border-slate-100">
                                    <td className="py-1 pr-2 text-slate-700">{p.point}</td>
                                    <td className="py-1 pr-2 text-slate-500">{spec ?? "—"}</td>
                                    <td className="py-1 pr-2 text-slate-500">{parseTolerance(p.tolerance)}</td>
                                    <td className="py-1 pr-2">
                                      <input type="hidden" name="measurementId" value={p.id} />
                                      <input
                                        name="actual"
                                        type="number"
                                        step="0.1"
                                        defaultValue={entry ? entry.actualValue : ""}
                                        placeholder="—"
                                        className="w-20 rounded-md border border-slate-200 px-1.5 py-0.5 text-xs"
                                      />
                                    </td>
                                    <td className="py-1">{entry ? <StatusBadge status={entry.result} /> : <span className="text-slate-400">not measured</span>}</td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                          <button type="submit" className="mt-2 rounded-md bg-slate-900 px-2.5 py-1 text-xs font-medium text-white hover:bg-slate-700">
                            Save measurements
                          </button>
                        </form>
                      )}
                    </div>
                  );
                })()}
              </div>
            ))}
            {style.samples.length === 0 && <p className="px-5 py-6 text-sm text-slate-500">No samples yet. Request one from the Samples page.</p>}
          </div>
        </Card>

        {/* Milestones */}
        <Card>
          <h2 className="border-b border-slate-100 px-5 py-4 text-sm font-semibold text-slate-900">
            Critical path ({style.milestones.length})
          </h2>
          <div className="divide-y divide-slate-100">
            {style.milestones.map((m) => {
              const overdue = isOverdue(m.dueDate, m.status);
              return (
                <div key={m.id} className="flex items-center justify-between gap-2 px-5 py-3">
                  <div>
                    <div className="text-sm font-medium text-slate-800">{m.name}</div>
                    <div className={`text-xs ${overdue ? "font-medium text-rose-600" : "text-slate-400"}`}>
                      due {fmtDate(m.dueDate)}{overdue ? " · overdue" : ""}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={overdue ? "OVERDUE" : m.status} />
                    <form action={updateMilestoneStatusAction} className="flex items-center gap-1.5">
                      <input type="hidden" name="id" value={m.id} />
                      <select name="status" defaultValue={m.status} className={selectSm}>
                        {MILESTONE_STATUSES.map((st) => <option key={st} value={st}>{statusLabel(locale, st)}</option>)}
                      </select>
                      <button type="submit" className="rounded-md bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-200">Save</button>
                    </form>
                    <form action={deleteMilestoneAction}>
                      <input type="hidden" name="id" value={m.id} />
                      <button type="submit" className="text-xs text-rose-600 hover:underline">Delete</button>
                    </form>
                  </div>
                </div>
              );
            })}
            {style.milestones.length === 0 && <p className="px-5 py-6 text-sm text-slate-500">No milestones yet.</p>}
          </div>
          <form action={createMilestoneAction} className="flex flex-wrap items-end gap-3 border-t border-slate-100 p-5">
            <input type="hidden" name="styleId" value={style.id} />
            <div className="min-w-44 flex-1">
              <Field label="Milestone name">
                <input name="name" required placeholder="e.g. PP sample approval" className={inputCls} />
              </Field>
            </div>
            <Field label="Due date">
              <input name="dueDate" type="date" required className={inputCls} />
            </Field>
            <button type="submit" className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700">
              + Add milestone
            </button>
          </form>
        </Card>
      </div>

      {/* Approvals */}
      <Card className="mb-6">
        <h2 className="border-b border-slate-100 px-5 py-4 text-sm font-semibold text-slate-900">
          Approvals ({approvals.length})
        </h2>
        <div className="divide-y divide-slate-100">
          {approvals.map((a) => {
            const steps = parseStepsJson(a.stepsJson);
            return (
            <div key={a.id} className="px-5 py-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-sm">
                  <span className="font-medium text-slate-800">{a.title}</span>{" "}
                  <Badge tone="violet">{typeLabel(locale, "approvalEntity", a.entityType)}</Badge>{" "}
                  <span className="text-slate-500">{a.entityLabel}</span>
                  <div className="text-xs text-slate-400">
                    Approver role: {a.approverRole} · requested {fmtDate(a.createdAt)}
                    {a.steps && steps.length === 0 && <> · Steps: {a.steps}</>}
                    {a.decidedAt && <> · decided {fmtDate(a.decidedAt)}</>}
                  </div>
                  {steps.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      {steps.map((s, i) => {
                        const isCurrent = a.status === "PENDING" && i === a.currentStep;
                        return (
                          <span key={i} className="inline-flex items-center gap-1">
                            <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset ${
                              s.status === "APPROVED" ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                              : s.status === "REJECTED" ? "bg-rose-50 text-rose-700 ring-rose-200"
                              : isCurrent ? "bg-indigo-600 text-white ring-indigo-600"
                              : "bg-slate-50 text-slate-500 ring-slate-200"
                            }`}>
                              {i + 1}. {s.name} · {s.approverRole}
                              {s.status === "APPROVED" ? " ✓" : s.status === "REJECTED" ? " ✗" : isCurrent ? " · current" : ""}
                            </span>
                            {i < steps.length - 1 && <span className="text-slate-300">→</span>}
                          </span>
                        );
                      })}
                    </div>
                  )}
                  {a.comment && <p className="mt-0.5 text-xs italic text-slate-500">“{a.comment}”</p>}
                </div>
                <StatusBadge status={a.status} />
              </div>
              {a.status === "PENDING" && (
                <form action={decideApprovalAction} className="mt-2 flex flex-wrap items-center gap-2">
                  <input type="hidden" name="id" value={a.id} />
                  <input name="comment" placeholder="Decision comment…" className="min-w-52 flex-1 rounded-md border border-slate-300 px-2 py-1 text-xs" />
                  <button type="submit" name="decision" value="APPROVED" className="rounded-md bg-emerald-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-500">Approve{steps.length > 0 ? " step" : ""}</button>
                  <button type="submit" name="decision" value="REJECTED" className="rounded-md bg-rose-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-rose-500">Reject</button>
                  {steps.length > 0 && (
                    <span className="text-xs text-slate-400">
                      Current step: {steps[a.currentStep]?.name} — decidable by {steps[a.currentStep]?.approverRole} or ADMIN
                    </span>
                  )}
                </form>
              )}
            </div>
            );
          })}
          {approvals.length === 0 && <p className="px-5 py-4 text-sm text-slate-500">No approval requests yet.</p>}
        </div>
        <form action={createApprovalAction} className="grid grid-cols-2 gap-3 border-t border-slate-100 p-5 md:grid-cols-4">
          <input type="hidden" name="styleId" value={style.id} />
          <Field label="Request title"><input name="title" required placeholder="e.g. PP sample sign-off" className={inputCls} /></Field>
          <Field label="Entity type">
            <select name="entityType" className={inputCls}>
              {APPROVAL_ENTITY_TYPES.map((t) => <option key={t} value={t}>{typeLabel(locale, "approvalEntity", t)}</option>)}
            </select>
          </Field>
          <Field label="Entity label"><input name="entityLabel" placeholder="e.g. Tech pack v2" className={inputCls} /></Field>
          <Field label="Approver role">
            <select name="approverRole" className={inputCls}>
              {ROLES.filter((r) => r !== "SUPPLIER").map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </Field>
          <div className="md:col-span-3">
            <Field label="Steps / checklist"><input name="steps" placeholder="e.g. Design review → Costing check → Final sign-off" className={inputCls} /></Field>
          </div>
          <div className="flex items-end">
            <button type="submit" className="w-full rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700">+ Request approval</button>
          </div>
        </form>
      </Card>

      {/* Packaging & artwork */}
      <Card className="mb-6">
        <h2 className="border-b border-slate-100 px-5 py-4 text-sm font-semibold text-slate-900">
          Packaging & Artwork ({packaging.length})
        </h2>
        <div className="divide-y divide-slate-100">
          {packaging.map((item) => (
            <div key={item.id} className="px-5 py-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <span className="text-sm font-medium text-slate-800">{item.name}</span>{" "}
                  <Badge tone="blue">{typeLabel(locale, "packagingType", item.type)}</Badge>
                  {item.spec && <div className="mt-0.5 text-xs text-slate-500">{item.spec}</div>}
                </div>
                <form action={deletePackagingItemAction}>
                  <input type="hidden" name="id" value={item.id} />
                  <button type="submit" className="text-xs font-medium text-rose-600 hover:underline">Remove item</button>
                </form>
              </div>
              <div className="mt-3 space-y-3">
                {item.proofs.map((p) => (
                  <div key={p.id} className="rounded-lg bg-slate-50 p-3 ring-1 ring-slate-100">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-slate-800">Artwork v{p.version}</span>
                      <StatusBadge status={p.status} />
                      <span className="text-[11px] text-slate-400">{fmtDate(p.createdAt)}</span>
                    </div>
                    {p.comments && (
                      <pre className="mt-1.5 whitespace-pre-wrap font-sans text-xs leading-relaxed text-slate-500">{p.comments}</pre>
                    )}
                    <form action={updateProofAction} className="mt-2 flex flex-wrap items-center gap-2">
                      <input type="hidden" name="id" value={p.id} />
                      <select name="status" defaultValue={p.status} className={selectSm}>
                        {PROOF_STATUSES.map((s) => <option key={s} value={s}>{statusLabel(locale, s)}</option>)}
                      </select>
                      <input name="comment" placeholder="Proof comment…" className="min-w-48 flex-1 rounded-md border border-slate-300 px-2 py-1 text-xs" />
                      <button type="submit" className="rounded-md bg-slate-900 px-2.5 py-1 text-xs font-medium text-white hover:bg-slate-700">Update proof</button>
                    </form>
                  </div>
                ))}
                {item.proofs.length === 0 && <p className="text-xs text-slate-400">No artwork versions yet.</p>}
              </div>
              <form action={addProofVersionAction} className="mt-3 flex flex-wrap items-center gap-2">
                <input type="hidden" name="itemId" value={item.id} />
                <select name="status" defaultValue="IN_PROOF" className={selectSm}>
                  {PROOF_STATUSES.map((s) => <option key={s} value={s}>{statusLabel(locale, s)}</option>)}
                </select>
                <input name="comment" placeholder="What changed in this version…" className="min-w-48 flex-1 rounded-md border border-slate-300 px-2 py-1 text-xs" />
                <button type="submit" className="rounded-md bg-indigo-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-indigo-500">+ New artwork version</button>
              </form>
            </div>
          ))}
          {packaging.length === 0 && <p className="px-5 py-4 text-sm text-slate-500">No packaging items yet. Add labels, hangtags and polybags below.</p>}
        </div>
        <form action={createPackagingItemAction} className="grid grid-cols-2 gap-3 border-t border-slate-100 p-5 md:grid-cols-4">
          <input type="hidden" name="styleId" value={style.id} />
          <Field label="Item name"><input name="name" required placeholder="e.g. Woven main label" className={inputCls} /></Field>
          <Field label="Type">
            <select name="type" className={inputCls}>
              {PACKAGING_TYPES.map((t) => <option key={t} value={t}>{typeLabel(locale, "packagingType", t)}</option>)}
            </select>
          </Field>
          <Field label="Specification"><input name="spec" placeholder="e.g. 45×15mm, damask weave" className={inputCls} /></Field>
          <Field label="First proof status">
            <select name="proofStatus" className={inputCls}>
              {PROOF_STATUSES.map((s) => <option key={s} value={s}>{statusLabel(locale, s)}</option>)}
            </select>
          </Field>
          <div className="md:col-span-3">
            <Field label="Proof comment"><input name="comment" placeholder="e.g. Artwork sent to printer for first proof" className={inputCls} /></Field>
          </div>
          <div className="flex items-end">
            <button type="submit" className="w-full rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700">+ Add packaging</button>
          </div>
        </form>
      </Card>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-2">
        {/* Comments */}
        <Card>
          <h2 className="border-b border-slate-100 px-5 py-4 text-sm font-semibold text-slate-900">Comments</h2>
          <div className="divide-y divide-slate-100">
            {style.comments.map((c) => (
              <div key={c.id} className="px-5 py-3">
                <div className="text-xs text-slate-400">
                  <span className="font-medium text-slate-700">{c.user.name}</span> · <Badge tone="slate">{c.user.role}</Badge> · {fmtDate(c.createdAt)}
                </div>
                <p className="mt-1 text-sm text-slate-700"><MentionText body={c.body} users={orgUsers} /></p>
              </div>
            ))}
            {style.comments.length === 0 && <p className="px-5 py-6 text-sm text-slate-500">No comments yet.</p>}
          </div>
          <form action={addCommentAction} className="border-t border-slate-100 p-5">
            <input type="hidden" name="styleId" value={style.id} />
            <textarea name="body" required rows={2} placeholder="Add a comment — fitting notes, supplier updates, decisions… Tip: @name notifies a teammate." className={inputCls} />
            <button type="submit" className="mt-3 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500">
              Post comment
            </button>
          </form>
        </Card>

        {/* Activity log */}
        <Card>
          <h2 className="border-b border-slate-100 px-5 py-4 text-sm font-semibold text-slate-900">Activity / revision log</h2>
          <ul className="divide-y divide-slate-100">
            {style.activities.map((a) => (
              <li key={a.id} className="px-5 py-3">
                <div className="text-sm text-slate-800">
                  <span className="font-mono text-xs text-indigo-600">{a.action}</span>{" "}
                  <span className="text-slate-400">·</span> <span className="font-medium">{a.user?.name ?? "System"}</span>
                </div>
                <div className="text-xs text-slate-500">{a.detail} · {fmtDate(a.createdAt)}</div>
              </li>
            ))}
            {style.activities.length === 0 && <li className="px-5 py-6 text-sm text-slate-500">No activity recorded yet.</li>}
          </ul>
        </Card>
      </div>

      {/* Version history */}
      <Card className="mt-6">
        <h2 className="border-b border-slate-100 px-5 py-4 text-sm font-semibold text-slate-900">
          Version History — BOM v{style.bomVersion} · Tech Pack v{style.techPack?.version ?? 1}
        </h2>
        <ul className="divide-y divide-slate-100">
          {versions.map((v) => (
            <li key={v.id} className="px-5 py-3">
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <Badge tone={v.entityType === "BOM" ? "blue" : "violet"}>{v.entityType}</Badge>
                <span className="font-semibold text-slate-800">v{v.version}</span>
                <span className="text-slate-600">{v.note}</span>
                <span className="text-xs text-slate-400">{fmtDate(v.createdAt)}</span>
              </div>
              <details className="mt-1">
                <summary className="cursor-pointer text-xs font-medium text-indigo-600">View snapshot (JSON)</summary>
                <pre className="mt-1 max-h-40 overflow-auto rounded-lg bg-slate-50 p-3 text-[11px] leading-relaxed text-slate-600">{v.snapshot}</pre>
              </details>
            </li>
          ))}
          {versions.length === 0 && (
            <li className="px-5 py-6 text-sm text-slate-500">No snapshots yet. Snapshots are stored automatically when the BOM or tech pack changes.</li>
          )}
        </ul>
      </Card>

      <div className="mt-6 flex gap-4 text-sm">
        <Link href="/styles" className="text-slate-500 hover:text-slate-800">← All styles</Link>
        <Link href={`/styles/${style.id}/techpack`} className="text-indigo-600 hover:underline">Open tech pack →</Link>
        <span className="text-slate-400">Suppliers available: {suppliers.length}</span>
      </div>
    </div>
  );
}
