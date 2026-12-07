import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { createSupplierAction, updateSupplierAction, deleteSupplierAction } from "@/app/actions/suppliers";
import { Card, Field, PageHeader, Stars, inputCls } from "@/components/ui";
import { requirePermission } from "@/lib/permissions";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/locale-server";

export const metadata: Metadata = { title: "Suppliers" };
export const dynamic = "force-dynamic";

type SupplierRow = {
  id: number; name: string; country: string; contactName: string; contactEmail: string;
  phone: string; rating: number; notes: string;
};

function SupplierFields({ supplier }: { supplier?: SupplierRow }) {
  return (
    <>
      <Field label="Company name *">
        <input name="name" required defaultValue={supplier?.name ?? ""} className={inputCls} />
      </Field>
      <Field label="Country *">
        <input name="country" required defaultValue={supplier?.country ?? ""} className={inputCls} />
      </Field>
      <Field label="Contact person">
        <input name="contactName" defaultValue={supplier?.contactName ?? ""} className={inputCls} />
      </Field>
      <Field label="Contact email">
        <input name="contactEmail" type="email" defaultValue={supplier?.contactEmail ?? ""} className={inputCls} />
      </Field>
      <Field label="Phone">
        <input name="phone" defaultValue={supplier?.phone ?? ""} className={inputCls} />
      </Field>
      <Field label="Rating (0–5)">
        <input name="rating" type="number" step="0.1" min="0" max="5" defaultValue={supplier?.rating ?? 3} className={inputCls} />
      </Field>
      <Field label="Notes">
        <textarea name="notes" rows={2} defaultValue={supplier?.notes ?? ""} className={inputCls} placeholder="MOQ, lead times, certifications…" />
      </Field>
    </>
  );
}

export default async function SuppliersPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string }>;
}) {
  const locale = await getLocale();
  const user = await requirePermission("SUPPLIERS", "VIEW");
  const { edit = "" } = await searchParams;
  const suppliers = await prisma.supplier.findMany({
    where: { orgId: user.orgId },
    include: { _count: { select: { materials: true, samples: true } } },
    orderBy: { rating: "desc" },
  });
  const editing = edit ? suppliers.find((s) => s.id === Number(edit)) : undefined;

  return (
    <div>
      <PageHeader title={t(locale, "page.suppliers.title")} subtitle={t(locale, "page.suppliers.subtitle", { count: suppliers.length })} />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card className="h-fit p-5">
          <h2 className="mb-4 text-sm font-semibold text-slate-900">{editing ? `Edit ${editing.name}` : "Add supplier"}</h2>
          <form action={editing ? updateSupplierAction : createSupplierAction} className="space-y-3">
            {editing && <input type="hidden" name="id" value={editing.id} />}
            <SupplierFields supplier={editing} />
            <div className="flex gap-2 pt-1">
              <button type="submit" className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500">
                {editing ? "Save changes" : "Add supplier"}
              </button>
              {editing && (
                <Link href="/suppliers" className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50">Cancel</Link>
              )}
            </div>
          </form>
          {editing && (
            <form action={deleteSupplierAction} className="mt-4 border-t border-slate-100 pt-4">
              <input type="hidden" name="id" value={editing.id} />
              <button type="submit" className="text-sm font-medium text-rose-600 hover:underline">Delete this supplier</button>
              <p className="mt-1 text-xs text-slate-400">Linked materials and samples keep their records; the supplier link is cleared.</p>
            </form>
          )}
        </Card>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:col-span-2">
          {suppliers.map((s) => (
            <Card key={s.id} className="flex flex-col p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-semibold text-slate-900">{s.name}</h3>
                  <p className="text-xs text-slate-500">{s.country}</p>
                </div>
                <Stars rating={s.rating} />
              </div>
              <dl className="mt-3 space-y-1 text-sm text-slate-600">
                <div><span className="text-slate-400">Contact:</span> {s.contactName || "—"}</div>
                <div><span className="text-slate-400">Email:</span> {s.contactEmail || "—"}</div>
                <div><span className="text-slate-400">Phone:</span> {s.phone || "—"}</div>
              </dl>
              {s.notes && <p className="mt-3 flex-1 text-sm leading-relaxed text-slate-600">{s.notes}</p>}
              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                <span>{s._count.materials} material(s) · {s._count.samples} sample(s)</span>
                <span className="flex gap-3">
                  <Link href={`/suppliers/${s.id}`} className="font-medium text-indigo-600 hover:underline">Scorecard</Link>
                  <Link href={`/suppliers?edit=${s.id}`} className="font-medium text-indigo-600 hover:underline">Edit</Link>
                </span>
              </div>
            </Card>
          ))}
          {suppliers.length === 0 && (
            <Card className="p-8 text-center text-slate-500 sm:col-span-2">No suppliers yet. Add your first factory, mill or trim vendor.</Card>
          )}
        </div>
      </div>
    </div>
  );
}
