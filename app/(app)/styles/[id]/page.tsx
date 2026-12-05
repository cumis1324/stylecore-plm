import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { addBomLineAction, deleteBomLineAction, addCommentAction } from "@/app/actions/styles";
import { updateSampleAction } from "@/app/actions/samples";
import { createMilestoneAction, updateMilestoneStatusAction, deleteMilestoneAction } from "@/app/actions/milestones";
import {
  fmtDate, isOverdue, money, SAMPLE_STATUSES, SAMPLE_STATUS_LABELS, SAMPLE_TYPE_LABELS,
  MILESTONE_STATUSES, MILESTONE_STATUS_LABELS, toISODate,
} from "@/lib/constants";
import { bomTotal } from "@/lib/activity";
import { Badge, Card, Field, PageHeader, PrimaryLink, StatusBadge, inputCls } from "@/components/ui";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const style = await prisma.style.findUnique({ where: { id: Number(id) } });
  return { title: style ? `${style.styleNumber} — ${style.name}` : "Style" };
}

const selectSm = "rounded-md border border-slate-300 px-2 py-1 text-xs";

export default async function StyleDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const styleId = Number(id);
  const [style, materials, suppliers] = await Promise.all([
    prisma.style.findUnique({
      where: { id: styleId },
      include: {
        bomLines: { include: { material: true }, orderBy: { createdAt: "asc" } },
        samples: { include: { supplier: true }, orderBy: { createdAt: "desc" } },
        milestones: { orderBy: { dueDate: "asc" } },
        comments: { include: { user: true }, orderBy: { createdAt: "desc" } },
        activities: { include: { user: true }, orderBy: { createdAt: "desc" }, take: 20 },
      },
    }),
    prisma.material.findMany({ orderBy: { code: "asc" } }),
    prisma.supplier.findMany({ orderBy: { name: "asc" } }),
  ]);
  if (!style) notFound();

  const materialCost = bomTotal(style.bomLines);
  const totalCost = materialCost + style.laborCost + style.overheadCost;
  const margin = style.targetPrice > 0 ? ((style.targetPrice - totalCost) / style.targetPrice) * 100 : 0;

  return (
    <div>
      <PageHeader
        title={`${style.styleNumber} — ${style.name}`}
        subtitle={`${style.brand} · ${style.season} · ${style.category}`}
        action={
          <div className="flex gap-2">
            <Link href={`/styles/${style.id}/techpack`} className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
              Tech pack
            </Link>
            <PrimaryLink href={`/styles/${style.id}/edit`}>Edit style</PrimaryLink>
          </div>
        }
      />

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
      <div className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
        {[
          { label: "Material cost (BOM)", value: money(materialCost) },
          { label: "Labor + overhead", value: money(style.laborCost + style.overheadCost) },
          { label: "Total unit cost", value: money(totalCost) },
          { label: "Target price · margin", value: `${money(style.targetPrice)} · ${margin.toFixed(1)}%` },
        ].map((k) => (
          <Card key={k.label} className="p-4">
            <div className="text-xs font-medium uppercase tracking-wide text-slate-500">{k.label}</div>
            <div className="mt-1 text-xl font-semibold text-slate-900">{k.value}</div>
          </Card>
        ))}
      </div>

      {/* BOM */}
      <Card className="mb-6">
        <h2 className="border-b border-slate-100 px-5 py-4 text-sm font-semibold text-slate-900">
          Bill of Materials ({style.bomLines.length} lines)
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                <th className="px-5 py-2.5 font-medium">Material</th>
                <th className="px-5 py-2.5 font-medium">Placement</th>
                <th className="px-5 py-2.5 text-right font-medium">Qty</th>
                <th className="px-5 py-2.5 font-medium">Unit</th>
                <th className="px-5 py-2.5 text-right font-medium">Unit price</th>
                <th className="px-5 py-2.5 text-right font-medium">Line cost</th>
                <th className="px-5 py-2.5"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {style.bomLines.map((l) => (
                <tr key={l.id} className="hover:bg-slate-50">
                  <td className="px-5 py-2.5">
                    <span className="font-mono text-xs text-slate-500">{l.material.code}</span>{" "}
                    <span className="font-medium text-slate-800">{l.material.name}</span>
                    <div className="text-xs text-slate-400">{l.material.composition} · {l.material.color}</div>
                  </td>
                  <td className="px-5 py-2.5 text-slate-600">{l.placement || "—"}</td>
                  <td className="px-5 py-2.5 text-right">{l.quantity}</td>
                  <td className="px-5 py-2.5 text-slate-600">{l.unit}</td>
                  <td className="px-5 py-2.5 text-right">{money(l.unitPrice)}</td>
                  <td className="px-5 py-2.5 text-right font-medium">{money(l.quantity * l.unitPrice)}</td>
                  <td className="px-5 py-2.5 text-right">
                    <form action={deleteBomLineAction}>
                      <input type="hidden" name="id" value={l.id} />
                      <button className="text-xs font-medium text-rose-600 hover:underline" type="submit">Remove</button>
                    </form>
                  </td>
                </tr>
              ))}
              {style.bomLines.length === 0 && (
                <tr><td colSpan={7} className="px-5 py-6 text-center text-slate-500">No BOM lines yet — add the first material below.</td></tr>
              )}
            </tbody>
            <tfoot>
              <tr className="border-t border-slate-200 bg-slate-50 text-sm font-semibold">
                <td className="px-5 py-2.5" colSpan={5}>Total material cost</td>
                <td className="px-5 py-2.5 text-right">{money(materialCost)}</td>
                <td></td>
              </tr>
            </tfoot>
          </table>
        </div>
        <form action={addBomLineAction} className="grid grid-cols-1 gap-3 border-t border-slate-100 p-5 sm:grid-cols-5">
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
          <Field label="Quantity">
            <input name="quantity" type="number" step="0.01" min="0" defaultValue={1} className={inputCls} required />
          </Field>
          <div className="flex items-end">
            <button type="submit" className="w-full rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700">
              + Add BOM line
            </button>
          </div>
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
                    <span className="font-medium text-slate-800">{SAMPLE_TYPE_LABELS[s.type] ?? s.type}</span>{" "}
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
                      {SAMPLE_STATUSES.map((st) => <option key={st} value={st}>{SAMPLE_STATUS_LABELS[st]}</option>)}
                    </select>
                    <button type="submit" className="rounded-md bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-200">Save</button>
                  </form>
                </div>
                <div className="mt-1.5 flex items-center gap-2">
                  <StatusBadge status={s.status} />
                  {s.fittingComments && <p className="text-xs italic text-slate-500">“{s.fittingComments}”</p>}
                </div>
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
                        {MILESTONE_STATUSES.map((st) => <option key={st} value={st}>{MILESTONE_STATUS_LABELS[st]}</option>)}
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
                <p className="mt-1 text-sm text-slate-700">{c.body}</p>
              </div>
            ))}
            {style.comments.length === 0 && <p className="px-5 py-6 text-sm text-slate-500">No comments yet.</p>}
          </div>
          <form action={addCommentAction} className="border-t border-slate-100 p-5">
            <input type="hidden" name="styleId" value={style.id} />
            <textarea name="body" required rows={2} placeholder="Add a comment — fitting notes, supplier updates, decisions…" className={inputCls} />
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

      <div className="mt-6 flex gap-4 text-sm">
        <Link href="/styles" className="text-slate-500 hover:text-slate-800">← All styles</Link>
        <Link href={`/styles/${style.id}/techpack`} className="text-indigo-600 hover:underline">Open tech pack →</Link>
        <span className="text-slate-400">Suppliers available: {suppliers.length}</span>
      </div>
    </div>
  );
}
