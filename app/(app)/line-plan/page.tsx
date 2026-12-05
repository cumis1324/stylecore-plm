import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { upsertLinePlanAction, deleteLinePlanAction, carryoverSeasonAction } from "@/app/actions/lineplan";
import { money, BRANDS, SEASONS } from "@/lib/constants";
import { Badge, Card, Field, PageHeader, inputCls } from "@/components/ui";
import { requirePermission } from "@/lib/permissions";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/locale-server";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Line Plan" };

function Bar({ pct, tone }: { pct: number; tone: string }) {
  const clamped = Math.max(0, Math.min(100, pct));
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
      <div className={`h-full rounded-full ${tone}`} style={{ width: `${clamped}%` }} />
    </div>
  );
}

export default async function LinePlanPage({
  searchParams,
}: {
  searchParams: Promise<{ coCopied?: string; coSkipped?: string; coFrom?: string; coTo?: string; coDetail?: string; coError?: string }>;
}) {
  const locale = await getLocale();
  const user = await requirePermission("STYLES", "VIEW");
  const sp = await searchParams;
  const [plans, styles, pos] = await Promise.all([
    prisma.linePlan.findMany({ where: { orgId: user.orgId }, orderBy: [{ season: "asc" }, { brand: "asc" }] }),
    prisma.style.findMany({ where: { orgId: user.orgId }, select: { id: true, season: true, brand: true } }),
    prisma.purchaseOrder.findMany({
      where: { status: { not: "CANCELLED" }, orgId: user.orgId },
      include: { style: { select: { season: true, brand: true } } },
    }),
  ]);

  const actuals = (season: string, brand: string) => {
    const styleCount = styles.filter((s) => s.season === season && s.brand === brand).length;
    const seasonPos = pos.filter((p) => p.style.season === season && p.style.brand === brand);
    const units = seasonPos.reduce((sum, p) => sum + p.quantity, 0);
    const spend = seasonPos.reduce((sum, p) => sum + p.quantity * p.unitPrice, 0);
    return { styleCount, units, spend };
  };

  return (
    <div>
      <PageHeader
        title={t(locale, "page.linePlan.title")}
        subtitle={t(locale, "page.linePlan.subtitle")}
      />

      <div className="space-y-6">
        {plans.map((plan) => {
          const a = actuals(plan.season, plan.brand);
          const stylesPct = plan.targetStyles > 0 ? (a.styleCount / plan.targetStyles) * 100 : 0;
          const unitsPct = plan.targetUnits > 0 ? (a.units / plan.targetUnits) * 100 : 0;
          const budgetPct = plan.budget > 0 ? (a.spend / plan.budget) * 100 : 0;
          return (
            <Card key={plan.id}>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-semibold text-slate-900">{plan.season} — {plan.brand}</h2>
                  <Badge tone={budgetPct > 100 ? "red" : "green"}>{budgetPct > 100 ? "Over budget" : "Within budget"}</Badge>
                </div>
                <form action={deleteLinePlanAction}>
                  <input type="hidden" name="id" value={plan.id} />
                  <button type="submit" className="text-xs font-medium text-rose-600 hover:underline">Delete plan</button>
                </form>
              </div>
              {plan.notes && <p className="border-b border-slate-100 px-5 py-2.5 text-sm text-slate-500">{plan.notes}</p>}
              <div className="grid grid-cols-1 gap-6 p-5 md:grid-cols-3">
                <div>
                  <div className="mb-1 flex justify-between text-sm">
                    <span className="text-slate-500">Styles</span>
                    <span className="font-semibold text-slate-800">{a.styleCount} / {plan.targetStyles}</span>
                  </div>
                  <Bar pct={stylesPct} tone="bg-indigo-500" />
                  <div className="mt-1 text-xs text-slate-400">{stylesPct.toFixed(0)}% of target · variance {a.styleCount - plan.targetStyles}</div>
                </div>
                <div>
                  <div className="mb-1 flex justify-between text-sm">
                    <span className="text-slate-500">Units ordered</span>
                    <span className="font-semibold text-slate-800">{a.units.toLocaleString()} / {plan.targetUnits.toLocaleString()}</span>
                  </div>
                  <Bar pct={unitsPct} tone="bg-violet-500" />
                  <div className="mt-1 text-xs text-slate-400">{unitsPct.toFixed(0)}% of target · variance {(a.units - plan.targetUnits).toLocaleString()}</div>
                </div>
                <div>
                  <div className="mb-1 flex justify-between text-sm">
                    <span className="text-slate-500">Spend vs budget</span>
                    <span className="font-semibold text-slate-800">{money(a.spend)} / {money(plan.budget)}</span>
                  </div>
                  <Bar pct={budgetPct} tone={budgetPct > 100 ? "bg-rose-500" : "bg-emerald-500"} />
                  <div className="mt-1 text-xs text-slate-400">{budgetPct.toFixed(0)}% of budget · remaining {money(plan.budget - a.spend)}</div>
                </div>
              </div>
            </Card>
          );
        })}
        {plans.length === 0 && (
          <Card className="p-8 text-center text-sm text-slate-500">No line plans yet — create the first one below.</Card>
        )}
      </div>

      {sp.coError && (
        <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 px-5 py-3 text-sm text-rose-700">{sp.coError}</div>
      )}
      {sp.coCopied !== undefined && (
        <div className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 px-5 py-3 text-sm text-emerald-800">
          Season carryover {sp.coFrom} → {sp.coTo}: copied <strong>{sp.coCopied}</strong> style(s), skipped{" "}
          <strong>{sp.coSkipped ?? "0"}</strong>.
          {sp.coDetail && <div className="mt-1 text-xs text-emerald-700">Skipped: {sp.coDetail}</div>}
        </div>
      )}

      <Card className="mt-6">
        <h2 className="border-b border-slate-100 px-5 py-4 text-sm font-semibold text-slate-900">Season carryover</h2>
        <p className="border-b border-slate-100 px-5 py-2.5 text-sm text-slate-500">
          Deep-copy a season&apos;s styles into a new season as fresh Concept styles — BOM, colors, sizes, SKUs and
          tech pack carry over; samples, milestones and approvals start clean. Style numbers are kept where
          possible (a -C1 suffix is added on collision). Your plan&apos;s style limit applies.
        </p>
        <form action={carryoverSeasonAction} className="grid grid-cols-2 gap-3 p-5 md:grid-cols-5">
          <Field label="Source line plan (optional)">
            <select name="linePlanId" className={inputCls}>
              <option value="">— Use season / brand below —</option>
              {plans.map((p) => <option key={p.id} value={p.id}>{p.season} — {p.brand}</option>)}
            </select>
          </Field>
          <Field label="Source season">
            <select name="sourceSeason" className={inputCls}>
              {SEASONS.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </Field>
          <Field label="Source brand">
            <select name="sourceBrand" className={inputCls}>
              <option value="">All brands</option>
              {BRANDS.map((b) => <option key={b} value={b}>{b}</option>)}
            </select>
          </Field>
          <Field label="Target season">
            <select name="targetSeason" className={inputCls}>
              {SEASONS.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </Field>
          <div className="flex items-end">
            <button type="submit" className="w-full rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700">Carry over styles</button>
          </div>
        </form>
      </Card>

      <Card className="mt-6">
        <h2 className="border-b border-slate-100 px-5 py-4 text-sm font-semibold text-slate-900">Create / update line plan</h2>
        <form action={upsertLinePlanAction} className="grid grid-cols-2 gap-3 p-5 md:grid-cols-5">
          <Field label="Season">
            <select name="season" className={inputCls}>
              {SEASONS.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </Field>
          <Field label="Brand">
            <select name="brand" className={inputCls}>
              {BRANDS.map((b) => <option key={b} value={b}>{b}</option>)}
            </select>
          </Field>
          <Field label="Target styles"><input name="targetStyles" type="number" min="0" required className={inputCls} /></Field>
          <Field label="Target units"><input name="targetUnits" type="number" min="0" required className={inputCls} /></Field>
          <Field label="Budget (USD)"><input name="budget" type="number" step="0.01" min="0" required className={inputCls} /></Field>
          <div className="md:col-span-4">
            <Field label="Notes"><input name="notes" placeholder="Strategy notes for the season…" className={inputCls} /></Field>
          </div>
          <div className="flex items-end">
            <button type="submit" className="w-full rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500">Save plan</button>
          </div>
        </form>
      </Card>
    </div>
  );
}
