import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { fmtDate, isOverdue, money, STYLE_STATUSES } from "@/lib/constants";
import { statusLabel, t } from "@/lib/i18n";
import { getLocale } from "@/lib/locale-server";
import { bomTotal } from "@/lib/activity";
import { parsePrefs } from "@/lib/prefs";
import { saveDashboardPrefsAction } from "@/app/actions/settings";
import { Card, PageHeader, StatusBadge } from "@/components/ui";
import { getOnboardingState } from "@/lib/onboarding";
import OnboardingCard from "@/components/OnboardingCard";

export const dynamic = "force-dynamic";

function Kpi({ label, value, sub, accent }: { label: string; value: string; sub: string; accent: string }) {
  return (
    <Card className="p-5">
      <div className={`text-xs font-semibold uppercase tracking-wide ${accent}`}>{label}</div>
      <div className="mt-2 text-3xl font-semibold text-slate-900">{value}</div>
      <div className="mt-1 text-xs text-slate-500">{sub}</div>
    </Card>
  );
}

const WIDGET_OPTIONS = [
  { key: "kpi", labelKey: "dash.widget.kpi" },
  { key: "lifecycle", labelKey: "dash.widget.lifecycle" },
  { key: "milestones", labelKey: "dash.widget.milestones" },
  { key: "recent", labelKey: "dash.widget.recent" },
  { key: "activity", labelKey: "dash.widget.activity" },
] as const;

export default async function Dashboard({ forbidden }: { forbidden?: string }) {
  const user = await getCurrentUser();
  const locale = await getLocale();
  const orgId = user?.orgId;
  const now = new Date();
  const prefRecord = user ? await prisma.userPreference.findUnique({ where: { userId: user.id } }) : null;
  const prefs = parsePrefs(prefRecord?.data);

  const [styles, samplesPending, milestones, recentStyles, recentActivity, overdueList] = await Promise.all([
    prisma.style.findMany({ where: { orgId }, include: { bomLines: true } }),
    prisma.sample.count({ where: { status: { in: ["REQUESTED", "IN_PRODUCTION", "SHIPPED", "RECEIVED"] }, style: { orgId } } }),
    prisma.milestone.findMany({ where: { style: { orgId } }, include: { style: true }, orderBy: { dueDate: "asc" } }),
    prisma.style.findMany({ where: { orgId }, orderBy: { updatedAt: "desc" }, take: 6, include: { bomLines: true } }),
    prisma.activity.findMany({ where: { orgId }, orderBy: { createdAt: "desc" }, take: 8, include: { user: true, style: true } }),
    prisma.milestone.findMany({
      where: { status: { not: "DONE" }, dueDate: { lt: now }, style: { orgId } },
      include: { style: true },
      orderBy: { dueDate: "asc" },
      take: 6,
    }),
  ]);

  const onboarding = user && user.role !== "SUPPLIER" ? await getOnboardingState(user.orgId) : null;
  const showOnboarding = Boolean(onboarding && !onboarding.complete && !(user?.org?.onboardingDismissed ?? false));

  const activeStyles = styles.filter((s) => s.status !== "COMPLETED").length;
  const overdueCount = milestones.filter((m) => isOverdue(m.dueDate, m.status)).length;
  const totalCost = styles.reduce((sum, s) => sum + bomTotal(s.bomLines) + s.laborCost + s.overheadCost, 0);
  const maxCost = Math.max(1, ...styles.map((s) => bomTotal(s.bomLines) + s.laborCost + s.overheadCost));
  const byStatus = STYLE_STATUSES.map((st) => ({
    status: st,
    label: statusLabel(locale, st),
    count: styles.filter((s) => s.status === st).length,
  }));
  const maxStatus = Math.max(1, ...byStatus.map((b) => b.count));
  const upcoming = milestones.filter((m) => m.status !== "DONE" && m.dueDate >= now).slice(0, 6);

  return (
    <div>
      <PageHeader
        title={t(locale, "dash.welcome", { name: user?.name.split(" ")[0] ?? "there" })}
        subtitle={t(locale, "dash.subtitle")}
      />

      {forbidden && (
        <div className="mb-5 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800 ring-1 ring-inset ring-amber-200">
          {t(locale, "dash.forbidden")}
        </div>
      )}

      {showOnboarding && onboarding && <OnboardingCard state={onboarding} />}

      <details className="mb-5 rounded-xl border border-slate-200 bg-white shadow-sm">
        <summary className="cursor-pointer px-5 py-3 text-sm font-medium text-slate-700">{t(locale, "dash.customize")}</summary>
        <form action={saveDashboardPrefsAction} className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-100 px-5 py-4">
          {WIDGET_OPTIONS.map((w) => (
            <label key={w.key} className="flex items-center gap-1.5 text-sm text-slate-700">
              <input
                type="checkbox"
                name={`pref_${w.key}`}
                defaultChecked={prefs[w.key]}
                className="h-4 w-4 rounded border-slate-300 accent-indigo-600"
              />
              {t(locale, w.labelKey)}
            </label>
          ))}
          <button type="submit" className="rounded-lg bg-slate-900 px-3.5 py-1.5 text-sm font-medium text-white hover:bg-slate-700">
            {t(locale, "dash.saveLayout")}
          </button>
          <span className="text-xs text-slate-400">{t(locale, "dash.savedPerUser")}</span>
        </form>
      </details>

      {prefs.kpi && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Kpi label={t(locale, "dash.kpi.activeStyles")} value={String(activeStyles)} sub={t(locale, "dash.kpi.totalStyles", { count: styles.length })} accent="text-indigo-600" />
          <Kpi label={t(locale, "dash.kpi.samplesPending")} value={String(samplesPending)} sub={t(locale, "dash.kpi.samplesPendingSub")} accent="text-violet-600" />
          <Kpi label={t(locale, "dash.kpi.overdue")} value={String(overdueCount)} sub={t(locale, "dash.kpi.overdueSub")} accent="text-rose-600" />
          <Kpi label={t(locale, "dash.kpi.totalCost")} value={money(totalCost)} sub={t(locale, "dash.kpi.totalCostSub")} accent="text-emerald-600" />
        </div>
      )}

      {(prefs.lifecycle || prefs.milestones) && (
      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-2">
        {prefs.lifecycle && (
        <Card className="p-5">
          <h2 className="mb-4 text-sm font-semibold text-slate-900">{t(locale, "dash.byStage")}</h2>
          <div className="space-y-3">
            {byStatus.map((b) => (
              <div key={b.status} className="flex items-center gap-3">
                <div className="w-28 text-xs font-medium text-slate-600">{b.label}</div>
                <div className="h-2.5 flex-1 rounded-full bg-slate-100">
                  <div className="h-2.5 rounded-full bg-indigo-500" style={{ width: `${(b.count / maxStatus) * 100}%` }} />
                </div>
                <div className="w-6 text-right text-xs font-semibold text-slate-800">{b.count}</div>
              </div>
            ))}
          </div>
          <h2 className="mb-3 mt-8 text-sm font-semibold text-slate-900">{t(locale, "dash.highestCost")}</h2>
          <div className="space-y-3">
            {[...styles]
              .sort((a, b) => bomTotal(b.bomLines) + b.laborCost + b.overheadCost - (bomTotal(a.bomLines) + a.laborCost + a.overheadCost))
              .slice(0, 4)
              .map((s) => {
                const cost = bomTotal(s.bomLines) + s.laborCost + s.overheadCost;
                return (
                  <div key={s.id} className="flex items-center gap-3">
                    <div className="w-28 truncate text-xs font-medium text-slate-600">{s.styleNumber}</div>
                    <div className="h-2.5 flex-1 rounded-full bg-slate-100">
                      <div className="h-2.5 rounded-full bg-emerald-500" style={{ width: `${(cost / maxCost) * 100}%` }} />
                    </div>
                    <div className="w-16 text-right text-xs font-semibold text-slate-800">{money(cost)}</div>
                  </div>
                );
              })}
          </div>
        </Card>
        )}

        {prefs.milestones && (
        <Card className="p-5">
          <h2 className="mb-3 text-sm font-semibold text-slate-900">{t(locale, "dash.overdueMilestones")}</h2>
          {overdueList.length === 0 ? (
            <p className="text-sm text-slate-500">Nothing overdue. Critical path is on track.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {overdueList.map((m) => (
                <li key={m.id} className="flex items-center justify-between py-2.5">
                  <div>
                    <Link href={`/styles/${m.styleId}`} className="text-sm font-medium text-slate-800 hover:text-indigo-600">
                      {m.name}
                    </Link>
                    <div className="text-xs text-slate-500">
                      {m.style.styleNumber} · {m.style.name}
                    </div>
                  </div>
                  <span className="text-xs font-medium text-rose-600">due {fmtDate(m.dueDate)}</span>
                </li>
              ))}
            </ul>
          )}
          <h2 className="mb-3 mt-6 text-sm font-semibold text-slate-900">{t(locale, "dash.upcomingMilestones")}</h2>
          <ul className="divide-y divide-slate-100">
            {upcoming.map((m) => (
              <li key={m.id} className="flex items-center justify-between py-2.5">
                <div>
                  <Link href={`/styles/${m.styleId}`} className="text-sm font-medium text-slate-800 hover:text-indigo-600">
                    {m.name}
                  </Link>
                  <div className="text-xs text-slate-500">
                    {m.style.styleNumber} · {m.style.name}
                  </div>
                </div>
                <span className="text-xs text-slate-500">{fmtDate(m.dueDate)}</span>
              </li>
            ))}
          </ul>
        </Card>
        )}
      </div>
      )}

      {(prefs.recent || prefs.activity) && (
      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-2">
        {prefs.recent && (
        <Card>
          <h2 className="border-b border-slate-100 px-5 py-4 text-sm font-semibold text-slate-900">{t(locale, "dash.recentStyles")}</h2>
          <ul className="divide-y divide-slate-100">
            {recentStyles.map((s) => (
              <li key={s.id} className="flex items-center justify-between px-5 py-3">
                <div>
                  <Link href={`/styles/${s.id}`} className="text-sm font-medium text-slate-800 hover:text-indigo-600">
                    {s.styleNumber} — {s.name}
                  </Link>
                  <div className="text-xs text-slate-500">
                    {s.brand} · {s.season} · {s.category}
                  </div>
                </div>
                <StatusBadge status={s.status} />
              </li>
            ))}
          </ul>
        </Card>
        )}

        {prefs.activity && (
        <Card>
          <h2 className="border-b border-slate-100 px-5 py-4 text-sm font-semibold text-slate-900">{t(locale, "dash.latestActivity")}</h2>
          <ul className="divide-y divide-slate-100">
            {recentActivity.map((a) => (
              <li key={a.id} className="px-5 py-3">
                <div className="text-sm text-slate-800">
                  <span className="font-medium">{a.user?.name ?? "System"}</span>{" "}
                  <span className="text-slate-500">·</span>{" "}
                  <span className="font-mono text-xs text-indigo-600">{a.action}</span>
                </div>
                <div className="text-xs text-slate-500">
                  {a.detail}
                  {a.style ? ` — ${a.style.styleNumber}` : ""} · {fmtDate(a.createdAt)}
                </div>
              </li>
            ))}
          </ul>
        </Card>
        )}
      </div>
      )}
    </div>
  );
}
