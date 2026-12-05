import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { PLANS, PLAN_ORDER, formatIdr, getOrgUsage, getPlanDef, platformOrgSlug, usagePct } from "@/lib/plans";
import { decideUpgradeRequestAction, requestUpgradeAction } from "@/app/actions/billing";
import { fmtDate } from "@/lib/constants";
import { Badge, Card, PageHeader, inputCls } from "@/components/ui";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/locale-server";

export const metadata: Metadata = { title: "Plan & billing" };
export const dynamic = "force-dynamic";

function UsageBar({ label, used, limit }: { label: string; used: number; limit: number | null }) {
  const pct = usagePct(used, limit);
  const near = limit !== null && pct >= 80;
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-sm">
        <span className="font-medium text-slate-700">{label}</span>
        <span className="text-slate-500">
          {used} / {limit === null ? "Unlimited" : limit}
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-2 rounded-full ${near ? "bg-amber-500" : "bg-indigo-500"}`}
          style={{ width: limit === null ? "12%" : `${pct}%` }}
        />
      </div>
    </div>
  );
}

export default async function BillingPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; saved?: string }>;
}) {
  const locale = await getLocale();
  const { error, saved } = await searchParams;
  const user = await requireUser();
  const isAdmin = user.role === "ADMIN";
  const org = await prisma.organization.findUnique({ where: { id: user.orgId } });
  if (!org) return null;
  const plan = getPlanDef(org.plan);
  const usage = await getOrgUsage(org.id);
  const isPlatform = org.slug === platformOrgSlug();

  const [ownRequests, pendingAll] = await Promise.all([
    prisma.upgradeRequest.findMany({ where: { orgId: org.id }, orderBy: { createdAt: "desc" }, take: 10 }),
    isPlatform && isAdmin
      ? prisma.upgradeRequest.findMany({
          where: { status: "PENDING" },
          include: { org: true },
          orderBy: { createdAt: "asc" },
        })
      : Promise.resolve([]),
  ]);
  const hasPending = ownRequests.some((r) => r.status === "PENDING");
  const upgradeOptions = PLAN_ORDER.filter((c) => c !== org.plan);

  return (
    <div>
      <PageHeader
        title={t(locale, "page.billing.title")}
        subtitle="Your subscription plan, current usage against its limits, and upgrade requests."
      />
      {error && <div className="mb-4 rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-700 ring-1 ring-inset ring-rose-200">{error}</div>}
      {saved && <div className="mb-4 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-700 ring-1 ring-inset ring-emerald-200">Saved.</div>}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Card className="h-fit p-5">
          <div className="mb-1 flex items-center gap-2">
            <h2 className="text-sm font-semibold text-slate-900">Current plan</h2>
            <Badge tone="violet">{plan.name}</Badge>
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {formatIdr(plan.priceIdr)}
            <span className="text-sm font-normal text-slate-400"> /month · ≈ US${plan.priceUsd}</span>
          </div>
          <p className="mb-5 mt-1 text-xs text-slate-500">{plan.tagline}</p>
          <div className="space-y-4">
            <UsageBar label="Users" used={usage.users} limit={plan.userLimit} />
            <UsageBar label="Styles" used={usage.styles} limit={plan.styleLimit} />
          </div>
          <p className="mt-5 text-xs leading-relaxed text-slate-400">
            Billing is handled manually by the StyleCore team — no payment is processed in the app and you are
            never charged automatically. To change plans, send an upgrade request below.
          </p>
        </Card>

        <div className="space-y-6">
          <Card className="p-5">
            <h2 className="mb-3 text-sm font-semibold text-slate-900">Compare plans</h2>
            <div className="space-y-3">
              {PLAN_ORDER.map((code) => {
                const p = PLANS[code];
                const current = code === org.plan;
                return (
                  <div key={code} className={`flex items-center justify-between rounded-lg border px-4 py-3 ${current ? "border-indigo-300 bg-indigo-50/50" : "border-slate-200"}`}>
                    <div>
                      <div className="text-sm font-semibold text-slate-900">
                        {p.name} {current && <span className="ml-1 text-xs font-medium text-indigo-600">· current</span>}
                      </div>
                      <div className="text-xs text-slate-500">
                        {p.userLimit === null ? "Unlimited users" : `Up to ${p.userLimit} users`} ·{" "}
                        {p.styleLimit === null ? "unlimited styles" : `up to ${p.styleLimit} styles`}
                      </div>
                    </div>
                    <div className="text-right text-sm font-semibold text-slate-900">
                      {formatIdr(p.priceIdr)}
                      <span className="block text-xs font-normal text-slate-400">≈ US${p.priceUsd}/mo</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          {isAdmin && (
            <Card className="p-5">
              <h2 className="mb-1 text-sm font-semibold text-slate-900">Request a plan change</h2>
              <p className="mb-4 text-xs text-slate-500">
                Our team reviews requests and activates the new plan — usually within one business day.
              </p>
              {hasPending ? (
                <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800 ring-1 ring-inset ring-amber-200">
                  You have a pending request under review. We&apos;ll notify your admins when it&apos;s decided.
                </p>
              ) : (
                <form action={requestUpgradeAction} className="space-y-3">
                  <select name="requestedPlan" required className={inputCls} defaultValue={upgradeOptions[0]}>
                    {upgradeOptions.map((code) => (
                      <option key={code} value={code}>
                        {PLANS[code].name} — {formatIdr(PLANS[code].priceIdr)}/mo
                      </option>
                    ))}
                  </select>
                  <textarea name="note" rows={2} className={inputCls} placeholder="Anything we should know? (team size, timeline…)" />
                  <button type="submit" className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500">
                    Send upgrade request
                  </button>
                </form>
              )}
              {ownRequests.length > 0 && (
                <ul className="mt-5 divide-y divide-slate-100">
                  {ownRequests.map((r) => (
                    <li key={r.id} className="flex items-center justify-between py-2.5 text-sm">
                      <span className="text-slate-700">
                        → {PLANS[r.requestedPlan]?.name ?? r.requestedPlan}
                        <span className="ml-2 text-xs text-slate-400">{fmtDate(r.createdAt)}</span>
                      </span>
                      <Badge tone={r.status === "APPROVED" ? "green" : r.status === "REJECTED" ? "red" : "amber"}>{r.status}</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          )}
        </div>
      </div>

      {isPlatform && isAdmin && (
        <Card className="mt-6 p-5">
          <h2 className="mb-1 text-sm font-semibold text-slate-900">Upgrade requests — platform review</h2>
          <p className="mb-4 text-xs text-slate-500">
            Your organization operates this StyleCore deployment, so pending requests from all workspaces appear here.
            Approving activates the new plan immediately.
          </p>
          {pendingAll.length === 0 ? (
            <p className="text-sm text-slate-500">No pending requests.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {pendingAll.map((r) => (
                <li key={r.id} className="flex flex-wrap items-center gap-3 py-3">
                  <div className="flex-1">
                    <div className="text-sm font-medium text-slate-800">
                      {r.org.name} → {PLANS[r.requestedPlan]?.name ?? r.requestedPlan}
                    </div>
                    <div className="text-xs text-slate-500">
                      Requested {fmtDate(r.createdAt)}{r.note ? ` · “${r.note}”` : ""}
                    </div>
                  </div>
                  <form action={decideUpgradeRequestAction} className="flex gap-2">
                    <input type="hidden" name="id" value={r.id} />
                    <button name="decision" value="APPROVE" className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-500">
                      Approve &amp; activate
                    </button>
                    <button name="decision" value="REJECT" className="rounded-lg bg-white px-3 py-1.5 text-xs font-medium text-slate-600 ring-1 ring-inset ring-slate-300 hover:bg-slate-50">
                      Reject
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}
    </div>
  );
}
