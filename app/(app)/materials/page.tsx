import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { createMaterialAction, updateMaterialAction, deleteMaterialAction } from "@/app/actions/materials";
import { importMaterialsAction } from "@/app/actions/imports";
import { MATERIAL_TYPES, money } from "@/lib/constants";
import { Badge, Card, Field, PageHeader, inputCls } from "@/components/ui";
import { requirePermission } from "@/lib/permissions";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/locale-server";

export const metadata: Metadata = { title: "Material Library" };
export const dynamic = "force-dynamic";

const UNITS = ["m", "kg", "pcs", "set"];

function MaterialFields({ suppliers, material }: {
  suppliers: { id: number; name: string }[];
  material?: {
    id: number; code: string; name: string; type: string; composition: string;
    color: string; unit: string; unitPrice: number; supplierId: number | null;
    sustainabilityScore: number; certifications: string; carbonFactor: number;
  };
}) {
  return (
    <>
      <Field label="Code *">
        <input name="code" required defaultValue={material?.code ?? ""} placeholder="FAB-1010" className={inputCls} />
      </Field>
      <Field label="Name *">
        <input name="name" required defaultValue={material?.name ?? ""} placeholder="e.g. Linen Canvas" className={inputCls} />
      </Field>
      <Field label="Type">
        <select name="type" defaultValue={material?.type ?? "Fabric"} className={inputCls}>
          {MATERIAL_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </Field>
      <Field label="Composition">
        <input name="composition" defaultValue={material?.composition ?? ""} placeholder="100% Cotton" className={inputCls} />
      </Field>
      <Field label="Color">
        <input name="color" defaultValue={material?.color ?? ""} placeholder="Ecru" className={inputCls} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Unit">
          <select name="unit" defaultValue={material?.unit ?? "m"} className={inputCls}>
            {UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
          </select>
        </Field>
        <Field label="Unit price (USD)">
          <input name="unitPrice" type="number" step="0.01" min="0" defaultValue={material?.unitPrice ?? 0} className={inputCls} />
        </Field>
      </div>
      <Field label="Supplier">
        <select name="supplierId" defaultValue={material?.supplierId ?? ""} className={inputCls}>
          <option value="">— None —</option>
          {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Eco score (0–100)">
          <input name="sustainabilityScore" type="number" step="1" min="0" max="100" defaultValue={material?.sustainabilityScore ?? 0} className={inputCls} />
        </Field>
        <Field label="Carbon (kg CO2e / unit)">
          <input name="carbonFactor" type="number" step="0.01" min="0" defaultValue={material?.carbonFactor ?? 0} className={inputCls} />
        </Field>
      </div>
      <Field label="Certifications">
        <input name="certifications" defaultValue={material?.certifications ?? ""} placeholder="e.g. GOTS, GRS, OEKO-TEX" className={inputCls} />
      </Field>
    </>
  );
}

export default async function MaterialsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; type?: string; edit?: string; error?: string; importReport?: string; importError?: string }>;
}) {
  const locale = await getLocale();
  const user = await requirePermission("MATERIALS", "VIEW");
  const { q = "", type = "", edit = "", error = "", importReport = "", importError = "" } = await searchParams;
  const [materials, suppliers] = await Promise.all([
    prisma.material.findMany({
      where: {
        AND: [
          { orgId: user.orgId },
          q ? { OR: [{ name: { contains: q } }, { code: { contains: q } }, { composition: { contains: q } }, { color: { contains: q } }] } : {},
          type ? { type } : {},
        ],
      },
      include: { supplier: true, _count: { select: { bomLines: true } } },
      orderBy: { code: "asc" },
    }),
    prisma.supplier.findMany({ where: { orgId: user.orgId }, orderBy: { name: "asc" } }),
  ]);
  const editing = edit ? materials.find((m) => m.id === Number(edit)) : undefined;

  return (
    <div>
      <PageHeader
        title={t(locale, "page.materials.title")}
        subtitle={t(locale, "page.materials.subtitle", { count: materials.length })}
        action={
          <div className="flex gap-2">
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- file download */}
            <a href="/api/export/materials" className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Export CSV</a>
          </div>
        }
      />
      {error && (
        <div className="mb-4 rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-700 ring-1 ring-inset ring-rose-200">{error}</div>
      )}
      {importError && (
        <div className="mb-4 rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-700 ring-1 ring-inset ring-rose-200">Import failed: {importError}</div>
      )}
      {importReport && (
        <div className="mb-4 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-700 ring-1 ring-inset ring-emerald-200">{importReport}</div>
      )}
      <Card className="mb-6 p-5">
        <h2 className="mb-1 text-sm font-semibold text-slate-900">Import materials from CSV</h2>
        <p className="mb-3 text-xs text-slate-500">
          Header row required: <span className="font-mono">code,name,type,composition,color,unit,unitPrice,supplierId</span> (supplierId optional).
          Existing codes are updated in place; a validation report is shown after import.
        </p>
        <form action={importMaterialsAction} className="flex flex-wrap items-center gap-3">
          <input name="file" type="file" accept=".csv,text/csv" required className="text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-900 file:px-3.5 file:py-2 file:text-sm file:font-medium file:text-white hover:file:bg-slate-700" />
          <button type="submit" className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500">Import CSV</button>
        </form>
      </Card>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card className="h-fit p-5">
          <h2 className="mb-4 text-sm font-semibold text-slate-900">{editing ? `Edit ${editing.code}` : "Add material"}</h2>
          <form action={editing ? updateMaterialAction : createMaterialAction} className="space-y-3">
            {editing && <input type="hidden" name="id" value={editing.id} />}
            <MaterialFields suppliers={suppliers} material={editing} />
            <div className="flex gap-2 pt-1">
              <button type="submit" className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500">
                {editing ? "Save changes" : "Add material"}
              </button>
              {editing && (
                <Link href="/materials" className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50">
                  Cancel
                </Link>
              )}
            </div>
          </form>
          {editing && (
            <form action={deleteMaterialAction} className="mt-4 border-t border-slate-100 pt-4">
              <input type="hidden" name="id" value={editing.id} />
              <button type="submit" className="text-sm font-medium text-rose-600 hover:underline">
                Delete this material
              </button>
              <p className="mt-1 text-xs text-slate-400">Materials used in a BOM cannot be deleted.</p>
            </form>
          )}
        </Card>

        <div className="xl:col-span-2">
          <Card className="mb-4 p-4">
            <form method="get" className="flex flex-wrap items-center gap-3">
              <input name="q" defaultValue={q} placeholder="Search code, name, composition, color…" className={`${inputCls} min-w-52 flex-1`} />
              <select name="type" defaultValue={type} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">
                <option value="">All types</option>
                {MATERIAL_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
              <button type="submit" className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700">Filter</button>
            </form>
          </Card>

          <Card>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                    <th className="px-5 py-3 font-medium">Material</th>
                    <th className="px-5 py-3 font-medium">Type</th>
                    <th className="px-5 py-3 font-medium">Color</th>
                    <th className="px-5 py-3 font-medium">Supplier</th>
                    <th className="px-5 py-3 font-medium">Eco</th>
                    <th className="px-5 py-3 text-right font-medium">Price</th>
                    <th className="px-5 py-3 text-right font-medium">Used in</th>
                    <th className="px-5 py-3"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {materials.map((m) => (
                    <tr key={m.id} className="hover:bg-slate-50">
                      <td className="px-5 py-3">
                        <span className="font-mono text-xs text-slate-500">{m.code}</span>{" "}
                        <span className="font-medium text-slate-800">{m.name}</span>
                        <div className="text-xs text-slate-400">{m.composition}</div>
                      </td>
                      <td className="px-5 py-3"><Badge tone="blue">{m.type}</Badge></td>
                      <td className="px-5 py-3 text-slate-600">
                        <span className="mr-2 inline-block h-3 w-3 rounded-full border border-slate-300 bg-slate-100 align-middle" />
                        {m.color || "—"}
                      </td>
                      <td className="px-5 py-3 text-slate-600">{m.supplier?.name ?? "—"}</td>
                      <td className="px-5 py-3">
                        <Badge tone={m.sustainabilityScore >= 75 ? "green" : m.sustainabilityScore >= 50 ? "amber" : "slate"}>
                          {m.sustainabilityScore.toFixed(0)} / 100
                        </Badge>
                        <div className="mt-0.5 text-[11px] text-slate-400">
                          {m.carbonFactor} kg CO2e/{m.unit}{m.certifications ? ` · ${m.certifications}` : ""}
                        </div>
                      </td>
                      <td className="px-5 py-3 text-right font-medium">{money(m.unitPrice)}<span className="text-slate-400">/{m.unit}</span></td>
                      <td className="px-5 py-3 text-right text-slate-600">{m._count.bomLines} BOM(s)</td>
                      <td className="px-5 py-3 text-right">
                        <Link href={`/materials?edit=${m.id}`} className="text-xs font-medium text-indigo-600 hover:underline">Edit</Link>
                      </td>
                    </tr>
                  ))}
                  {materials.length === 0 && (
                    <tr><td colSpan={8} className="px-5 py-10 text-center text-slate-500">No materials match the filters.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
