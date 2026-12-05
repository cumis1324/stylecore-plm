import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import {
  createChangeRequestAction, reviewChangeRequestAction, markChangeRequestAppliedAction,
} from "@/app/actions/change-requests";
import {
  fmtDate, CR_STATUSES, STYLE_STATUSES, money,
} from "@/lib/constants";
import { Card, Field, PageHeader, StatusBadge, inputCls } from "@/components/ui";
import { requirePermission, hasPermission } from "@/lib/permissions";
import { t, statusLabel, typeLabel } from "@/lib/i18n";
import { getLocale } from "@/lib/locale-server";

export const metadata: Metadata = { title: "Change Requests" };
export const dynamic = "force-dynamic";

const AUTO_APPLY_NOTE =
  "Style status and target-price changes are applied automatically on approval. All other changes are tracked here and applied manually by the team — use “Mark applied” once the change has been made.";

export default async function ChangeRequestsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const locale = await getLocale();
  const user = await requirePermission("CHANGE_REQUESTS", "VIEW");
  const { status = "" } = await searchParams;
  const [requests, styles, suppliers, materials, pos, users] = await Promise.all([
    prisma.changeRequest.findMany({
      where: { orgId: user.orgId, ...(status ? { status } : {}) },
      orderBy: { createdAt: "desc" },
    }),
    prisma.style.findMany({ where: { orgId: user.orgId }, orderBy: { styleNumber: "asc" } }),
    prisma.supplier.findMany({ where: { orgId: user.orgId }, orderBy: { name: "asc" } }),
    prisma.material.findMany({ where: { orgId: user.orgId }, orderBy: { code: "asc" } }),
    prisma.purchaseOrder.findMany({ where: { orgId: user.orgId }, orderBy: { poNumber: "asc" } }),
    prisma.user.findMany({ where: { orgId: user.orgId }, select: { id: true, name: true } }),
  ]);
  const userName = (id: number | null) => (id ? users.find((u) => u.id === id)?.name ?? "—" : "—");
  const canEdit = await hasPermission(user, "CHANGE_REQUESTS", "EDIT");

  return (
    <div>
      <PageHeader
        title={t(locale, "page.changeRequests.title")}
        subtitle={`${requests.length} request(s) — proposed changes to styles, suppliers, materials and purchase orders, with review and tracked application.`}
      />
      <p className="mb-6 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">{AUTO_APPLY_NOTE}</p>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card className="h-fit p-5">
          <h2 className="mb-4 text-sm font-semibold text-slate-900">New change request</h2>
          <form action={createChangeRequestAction} className="space-y-3">
            <Field label="Entity *">
              <select name="entity" required className={inputCls}>
                <optgroup label="Styles">
                  {styles.map((s) => <option key={`STYLE:${s.id}`} value={`STYLE:${s.id}`}>{s.styleNumber} — {s.name}</option>)}
                </optgroup>
                <optgroup label="Suppliers">
                  {suppliers.map((s) => <option key={`SUPPLIER:${s.id}`} value={`SUPPLIER:${s.id}`}>{s.name}</option>)}
                </optgroup>
                <optgroup label="Materials">
                  {materials.map((m) => <option key={`MATERIAL:${m.id}`} value={`MATERIAL:${m.id}`}>{m.code} — {m.name}</option>)}
                </optgroup>
                <optgroup label="Purchase orders">
                  {pos.map((p) => <option key={`PO:${p.id}`} value={`PO:${p.id}`}>{p.poNumber}</option>)}
                </optgroup>
              </select>
            </Field>
            <Field label="Change type">
              <select name="changeType" className={inputCls}>
                <option value="STATUS">Status change (styles — auto-applies)</option>
                <option value="TARGET_PRICE">Target price change (styles — auto-applies)</option>
                <option value="OTHER">Other change (tracked, applied manually)</option>
              </select>
            </Field>
            <Field label="Field (for “Other” changes)">
              <input name="field" placeholder="e.g. Contact email, Lead time, Notes" className={inputCls} />
            </Field>
            <Field label="Proposed value *">
              <input name="proposedValue" required placeholder="New status (CONCEPT…COMPLETED), new price, or new value" className={inputCls} />
            </Field>
            <p className="text-xs text-slate-400">
              For a style status change use one of: {STYLE_STATUSES.map((s) => statusLabel(locale, s)).join(", ")} (enter the code, e.g. PRODUCTION).
            </p>
            <Field label="Reason">
              <textarea name="reason" rows={2} className={inputCls} placeholder="Why is this change needed?" />
            </Field>
            <button type="submit" className="w-full rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500">
              Submit request
            </button>
          </form>
        </Card>

        <div className="xl:col-span-2">
          <form method="get" className="mb-4 flex items-center gap-3">
            <select name="status" defaultValue={status} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
              <option value="">All statuses</option>
              {CR_STATUSES.map((s) => <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</option>)}
            </select>
            <button type="submit" className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700">Filter</button>
            {status && <Link href="/change-requests" className="text-sm text-slate-500 hover:text-slate-800">Clear</Link>}
          </form>

          <div className="space-y-4">
            {requests.map((cr) => (
              <Card key={cr.id} className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="text-sm">
                      <span className="font-mono text-xs text-slate-400">#{cr.id}</span>{" "}
                      <span className="font-semibold text-slate-900">{cr.entityLabel}</span>{" "}
                      <span className="text-slate-500">· {typeLabel(locale, "crEntity", cr.entityType)}</span>
                    </div>
                    <div className="mt-0.5 text-sm text-slate-600">
                      {typeLabel(locale, "crChange", cr.changeType)}
                      {cr.field ? ` — ${cr.field}` : ""}:{" "}
                      <span className="text-slate-400 line-through">{cr.currentValue || "—"}</span> →{" "}
                      <span className="font-medium text-slate-900">
                        {cr.changeType === "TARGET_PRICE" && Number.isFinite(parseFloat(cr.proposedValue))
                          ? money(parseFloat(cr.proposedValue))
                          : cr.proposedValue}
                      </span>
                    </div>
                    {cr.reason && <p className="mt-1 text-sm text-slate-500">{cr.reason}</p>}
                    <p className="mt-1 text-xs text-slate-400">
                      Requested by {userName(cr.requestedById)} · {fmtDate(cr.createdAt)}
                      {cr.reviewedById ? ` · reviewed by ${userName(cr.reviewedById)}` : ""}
                      {cr.appliedAt ? ` · applied ${fmtDate(cr.appliedAt)}` : ""}
                    </p>
                    {cr.reviewNote && <p className="mt-1 text-xs italic text-slate-500">Review note: “{cr.reviewNote}”</p>}
                  </div>
                  <StatusBadge status={cr.status} />
                </div>

                {canEdit && cr.status === "PENDING" && (
                  <form action={reviewChangeRequestAction} className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                    <input type="hidden" name="id" value={cr.id} />
                    <input name="reviewNote" placeholder="Review note (optional)" className="min-w-52 flex-1 rounded-md border border-slate-300 px-2 py-1.5 text-xs" />
                    <button type="submit" name="decision" value="approve" className="rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-500">
                      Approve{cr.entityType === "STYLE" && cr.changeType !== "OTHER" ? " & apply" : ""}
                    </button>
                    <button type="submit" name="decision" value="reject" className="rounded-md bg-rose-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-rose-500">
                      Reject
                    </button>
                  </form>
                )}
                {canEdit && cr.status === "APPROVED" && (
                  <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-3">
                    <p className="flex-1 text-xs text-slate-500">
                      Approved — this change type is applied manually by the team. Mark it applied once it has been made in the source record.
                    </p>
                    <form action={markChangeRequestAppliedAction}>
                      <input type="hidden" name="id" value={cr.id} />
                      <button type="submit" className="rounded-md bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-700">Mark applied</button>
                    </form>
                  </div>
                )}
              </Card>
            ))}
            {requests.length === 0 && (
              <Card className="p-8 text-center text-sm text-slate-500">No change requests in this view.</Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
