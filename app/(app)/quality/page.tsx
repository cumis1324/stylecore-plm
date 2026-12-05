import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { createQualityItemAction, updateQualityItemAction, deleteQualityItemAction } from "@/app/actions/quality";
import {
  fmtDate, isOverdue, QUALITY_TYPES, QUALITY_STATUSES, QUALITY_RESULTS, toISODate,
} from "@/lib/constants";
import { Badge, Card, Field, PageHeader, StatusBadge, inputCls } from "@/components/ui";
import { requirePermission } from "@/lib/permissions";
import { t, typeLabel } from "@/lib/i18n";
import { getLocale } from "@/lib/locale-server";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Quality & Compliance" };

const selectSm = "rounded-md border border-slate-300 px-2 py-1 text-xs";

export default async function QualityPage() {
  const locale = await getLocale();
  const user = await requirePermission("QUALITY", "VIEW");
  const [items, styles, suppliers] = await Promise.all([
    prisma.qualityItem.findMany({
      where: { orgId: user.orgId },
      include: { style: true, supplier: true },
      orderBy: [{ dueDate: "asc" }, { createdAt: "desc" }],
    }),
    prisma.style.findMany({ where: { orgId: user.orgId }, orderBy: { styleNumber: "asc" } }),
    prisma.supplier.findMany({ where: { orgId: user.orgId }, orderBy: { name: "asc" } }),
  ]);
  const open = items.filter((i) => !["APPROVED", "CLOSED"].includes(i.status));
  const overdueCount = items.filter((i) => isOverdue(i.dueDate, i.status)).length;
  const failCount = items.filter((i) => i.result === "FAIL").length;

  return (
    <div>
      <PageHeader
        title={t(locale, "page.quality.title")}
        subtitle={t(locale, "page.quality.subtitle")}
        action={
          <div className="flex gap-2">
            <Badge tone="amber">{open.length} open</Badge>
            <Badge tone="red">{overdueCount} overdue</Badge>
            <Badge tone="red">{failCount} failed results</Badge>
          </div>
        }
      />

      <Card className="mb-6">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                <th className="px-5 py-3 font-medium">Type</th>
                <th className="px-5 py-3 font-medium">Item</th>
                <th className="px-5 py-3 font-medium">Style / Supplier</th>
                <th className="px-5 py-3 font-medium">Due</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium">Result</th>
                <th className="px-5 py-3 font-medium">Update</th>
                <th className="px-5 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((i) => {
                const overdue = isOverdue(i.dueDate, i.status);
                return (
                  <tr key={i.id} className="align-top hover:bg-slate-50">
                    <td className="px-5 py-3"><Badge tone="violet">{typeLabel(locale, "qualityType", i.type)}</Badge></td>
                    <td className="px-5 py-3">
                      <div className="font-medium text-slate-800">{i.title}</div>
                      {i.comments && <div className="mt-0.5 max-w-60 text-xs text-slate-500">{i.comments}</div>}
                    </td>
                    <td className="px-5 py-3 text-slate-600">
                      {i.style ? (
                        <Link href={`/styles/${i.style.id}`} className="font-mono text-xs text-indigo-600 hover:underline">{i.style.styleNumber}</Link>
                      ) : "—"}
                      <div className="text-xs text-slate-400">{i.supplier?.name ?? ""}</div>
                    </td>
                    <td className={`px-5 py-3 ${overdue ? "font-medium text-rose-600" : "text-slate-600"}`}>
                      {fmtDate(i.dueDate)}{overdue ? " · overdue" : ""}
                    </td>
                    <td className="px-5 py-3"><StatusBadge status={i.status} /></td>
                    <td className="px-5 py-3"><StatusBadge status={i.result} /></td>
                    <td className="px-5 py-3">
                      <form action={updateQualityItemAction} className="flex flex-wrap items-center gap-1.5">
                        <input type="hidden" name="id" value={i.id} />
                        <input type="hidden" name="dueDate" value={toISODate(i.dueDate)} />
                        <select name="status" defaultValue={i.status} className={selectSm}>
                          {QUALITY_STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}
                        </select>
                        <select name="result" defaultValue={i.result} className={selectSm}>
                          {QUALITY_RESULTS.map((r) => <option key={r} value={r}>{r}</option>)}
                        </select>
                        <input name="comments" defaultValue={i.comments} placeholder="Comment…" className="w-36 rounded-md border border-slate-300 px-2 py-1 text-xs" />
                        <button type="submit" className="rounded-md bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-200">Save</button>
                      </form>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <form action={deleteQualityItemAction}>
                        <input type="hidden" name="id" value={i.id} />
                        <button type="submit" className="text-xs font-medium text-rose-600 hover:underline">Delete</button>
                      </form>
                    </td>
                  </tr>
                );
              })}
              {items.length === 0 && (
                <tr><td colSpan={8} className="px-5 py-8 text-center text-slate-500">No quality items yet — create the first one below.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Card>
        <h2 className="border-b border-slate-100 px-5 py-4 text-sm font-semibold text-slate-900">New quality / compliance item</h2>
        <form action={createQualityItemAction} className="grid grid-cols-2 gap-3 p-5 md:grid-cols-4">
          <Field label="Type">
            <select name="type" className={inputCls}>
              {QUALITY_TYPES.map((t) => <option key={t} value={t}>{typeLabel(locale, "qualityType", t)}</option>)}
            </select>
          </Field>
          <Field label="Title"><input name="title" required placeholder="e.g. Lab dip round 2 — Sage" className={inputCls} /></Field>
          <Field label="Style">
            <select name="styleId" className={inputCls}>
              <option value="">—</option>
              {styles.map((s) => <option key={s.id} value={s.id}>{s.styleNumber} — {s.name}</option>)}
            </select>
          </Field>
          <Field label="Supplier">
            <select name="supplierId" className={inputCls}>
              <option value="">—</option>
              {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </Field>
          <Field label="Due date"><input name="dueDate" type="date" className={inputCls} /></Field>
          <Field label="Status">
            <select name="status" className={inputCls}>
              {QUALITY_STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}
            </select>
          </Field>
          <Field label="Result">
            <select name="result" className={inputCls}>
              {QUALITY_RESULTS.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </Field>
          <Field label="Comments"><input name="comments" placeholder="Lab, standard, remarks…" className={inputCls} /></Field>
          <div className="flex items-end md:col-start-4">
            <button type="submit" className="w-full rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500">+ Add item</button>
          </div>
        </form>
      </Card>
    </div>
  );
}
