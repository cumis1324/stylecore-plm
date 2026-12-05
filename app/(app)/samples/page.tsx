import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { createSampleAction, updateSampleAction, deleteSampleAction } from "@/app/actions/samples";
import {
  fmtDate, isOverdue, toISODate, SAMPLE_STATUSES, SAMPLE_TYPES, } from "@/lib/constants";
import { Card, Field, PageHeader, StatusBadge, inputCls } from "@/components/ui";
import { requirePermission } from "@/lib/permissions";
import Attachments from "@/components/Attachments";
import { t, statusLabel, typeLabel } from "@/lib/i18n";
import { getLocale } from "@/lib/locale-server";

export const metadata: Metadata = { title: "Samples" };
export const dynamic = "force-dynamic";

const selectSm = "rounded-md border border-slate-300 px-2 py-1 text-xs";

export default async function SamplesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const locale = await getLocale();
  const user = await requirePermission("SAMPLES", "VIEW");
  const { status = "" } = await searchParams;
  const [samples, styles, suppliers] = await Promise.all([
    prisma.sample.findMany({
      where: { ...(status ? { status } : {}), style: { orgId: user.orgId } },
      include: { style: true, supplier: true, measurements: { select: { result: true } } },
      orderBy: [{ dueDate: "asc" }, { createdAt: "desc" }],
    }),
    prisma.style.findMany({ where: { orgId: user.orgId }, orderBy: { styleNumber: "asc" } }),
    prisma.supplier.findMany({ where: { orgId: user.orgId }, orderBy: { name: "asc" } }),
  ]);
  const sampleAttachments = await prisma.attachment.findMany({
    where: { entityType: "SAMPLE", entityId: { in: samples.map((s) => s.id) } },
    orderBy: { createdAt: "asc" },
  });
  const attachmentsBySample = new Map<number, typeof sampleAttachments>();
  for (const a of sampleAttachments) {
    const list = attachmentsBySample.get(a.entityId) ?? [];
    list.push(a);
    attachmentsBySample.set(a.entityId, list);
  }

  return (
    <div>
      <PageHeader title={t(locale, "page.samples.title")} subtitle={t(locale, "page.samples.subtitle", { count: samples.length })} />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card className="h-fit p-5">
          <h2 className="mb-4 text-sm font-semibold text-slate-900">Request a sample</h2>
          <form action={createSampleAction} className="space-y-3">
            <Field label="Style *">
              <select name="styleId" required className={inputCls}>
                {styles.map((s) => <option key={s.id} value={s.id}>{s.styleNumber} — {s.name}</option>)}
              </select>
            </Field>
            <Field label="Sample type">
              <select name="type" className={inputCls}>
                {SAMPLE_TYPES.map((t) => <option key={t} value={t}>{typeLabel(locale, "sampleType", t)}</option>)}
              </select>
            </Field>
            <Field label="Supplier">
              <select name="supplierId" className={inputCls}>
                <option value="">— None —</option>
                {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Size">
                <input name="size" defaultValue="M" className={inputCls} />
              </Field>
              <Field label="Quantity">
                <input name="quantity" type="number" min="1" defaultValue={1} className={inputCls} />
              </Field>
            </div>
            <Field label="Due date">
              <input name="dueDate" type="date" className={inputCls} />
            </Field>
            <Field label="Fitting / request notes">
              <textarea name="fittingComments" rows={2} className={inputCls} placeholder="What should the factory pay attention to?" />
            </Field>
            <button type="submit" className="w-full rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500">
              Request sample
            </button>
          </form>
        </Card>

        <div className="xl:col-span-2">
          <form method="get" className="mb-4 flex items-center gap-3">
            <select name="status" defaultValue={status} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
              <option value="">All statuses</option>
              {SAMPLE_STATUSES.map((s) => <option key={s} value={s}>{statusLabel(locale, s)}</option>)}
            </select>
            <button type="submit" className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700">Filter</button>
            {status && <Link href="/samples" className="text-sm text-slate-500 hover:text-slate-800">Clear</Link>}
          </form>

          <Card>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                    <th className="px-5 py-3 font-medium">Style</th>
                    <th className="px-5 py-3 font-medium">Type</th>
                    <th className="px-5 py-3 font-medium">Supplier</th>
                    <th className="px-5 py-3 font-medium">Size · Qty</th>
                    <th className="px-5 py-3 font-medium">Due</th>
                    <th className="px-5 py-3 font-medium">Workflow</th>
                    <th className="px-5 py-3 font-medium">Photos & files</th>
                    <th className="px-5 py-3"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {samples.map((s) => {
                    const overdue = isOverdue(s.dueDate, s.status);
                    return (
                      <tr key={s.id} className="align-top hover:bg-slate-50">
                        <td className="px-5 py-3">
                          <Link href={`/styles/${s.styleId}`} className="font-medium text-indigo-600 hover:underline">{s.style.styleNumber}</Link>
                          <div className="text-xs text-slate-500">{s.style.name}</div>
                          {s.fittingComments && <div className="mt-1 max-w-56 text-xs italic text-slate-400">“{s.fittingComments}”</div>}
                        </td>
                        <td className="px-5 py-3 text-slate-700">{typeLabel(locale, "sampleType", s.type)}</td>
                        <td className="px-5 py-3 text-slate-600">{s.supplier?.name ?? "—"}</td>
                        <td className="px-5 py-3 text-slate-600">{s.size} · {s.quantity}</td>
                        <td className={`px-5 py-3 ${overdue ? "font-medium text-rose-600" : "text-slate-600"}`}>
                          {fmtDate(s.dueDate)}{overdue ? " · overdue" : ""}
                        </td>
                        <td className="px-5 py-3">
                          <form action={updateSampleAction} className="space-y-1.5">
                            <input type="hidden" name="id" value={s.id} />
                            <input type="hidden" name="type" value={s.type} />
                            <input type="hidden" name="size" value={s.size} />
                            <input type="hidden" name="quantity" value={s.quantity} />
                            <input type="hidden" name="supplierId" value={s.supplierId ?? ""} />
                            <input type="hidden" name="dueDate" value={toISODate(s.dueDate)} />
                            <div className="flex items-center gap-2">
                              <select name="status" defaultValue={s.status} className={selectSm}>
                                {SAMPLE_STATUSES.map((st) => <option key={st} value={st}>{statusLabel(locale, st)}</option>)}
                              </select>
                              <button type="submit" className="rounded-md bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-200">Save</button>
                            </div>
                            <input
                              name="fittingComments"
                              defaultValue={s.fittingComments}
                              placeholder="Fitting comment…"
                              className="w-52 rounded-md border border-slate-200 px-2 py-1 text-xs"
                            />
                          </form>
                          <div className="mt-1.5 flex items-center gap-1.5">
                            <StatusBadge status={s.status} />
                            {s.measurements.length > 0 && (
                              <span className="text-xs text-slate-500">
                                Measurements:{" "}
                                <StatusBadge status={s.measurements.every((m) => m.result === "PASS") ? "PASS" : "FAIL"} />
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-5 py-3">
                          <div className="w-64">
                            <Attachments
                              attachments={attachmentsBySample.get(s.id) ?? []}
                              entityType="SAMPLE"
                              entityId={s.id}
                              returnTo="/samples"
                              compact
                            />
                          </div>
                        </td>
                        <td className="px-5 py-3 text-right">
                          <form action={deleteSampleAction}>
                            <input type="hidden" name="id" value={s.id} />
                            <button type="submit" className="text-xs text-rose-600 hover:underline">Delete</button>
                          </form>
                        </td>
                      </tr>
                    );
                  })}
                  {samples.length === 0 && (
                    <tr><td colSpan={8} className="px-5 py-10 text-center text-slate-500">No samples in this view.</td></tr>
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
