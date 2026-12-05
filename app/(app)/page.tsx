import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { fmtDate, isOverdue, money, STYLE_STATUSES, STYLE_STATUS_LABELS } from "@/lib/constants";
import { bomTotal } from "@/lib/activity";
import { parsePrefs } from "@/lib/prefs";
import { saveDashboardPrefsAction } from "@/app/actions/settings";
import { Card, PageHeader, StatusBadge } from "@/components/ui";

export const metadata: Metadata = { title: "Dashboard" };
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
  { key: "kpi", label: "KPI cards" },
  { key: "lifecycle", label: "Lifecycle & cost charts" },
  { key: "milestones", label: "Milestone panels" },
  { key: "recent", label: "Recently updated styles" },
  { key: "activity", label: "Latest activity" },
] as const;

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ forbidden?: string }>;
}) {
  const { forbidden } = await searchParams;
  const user = await getCurrentUser();
  const orgId = user?.orgId;
  const now = new Date();
  const prefRecord = user ? await prisma.userPreference.findUnique({ where: { userId: user.id } }) : null;
  const prefs = parsePrefs(prefRecord?.data);

  const [styles, samplesPending, milestones, recentStyles, recentActivity, overdueList, materialCount, teamCount, templateCount] = await Promise.all([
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
    prisma.material.count({ where: { orgId } }),
    prisma.user.count({ where: { orgId, active: true } }),
    prisma.workflowTemplate.count({ where: { orgId } }),
  ]);

  const showOnboarding = styles.length === 0 && user?.role === "ADMIN";
  const onboardingSteps = [
    { label: "Create your first style", href: "/styles/new", done: styles.length > 0 },
    { label: "Add materials", href: "/materials", done: materialCount > 0 },
    { label: "Invite your team", href: "/settings/users", done: teamCount > 1 },
    { label: "Set FX rates & workflow templates", href: "/settings", done: templateCount > 0 },
  ];

  const activeStyles = styles.filter((s) => s.status !== "COMPLETED").length;
  const overdueCount = milestones.filter((m) => isOverdue(m.dueDate, m.status)).length;
  const totalCost = styles.reduce((sum, s) => sum + bomTotal(s.bomLines) + s.laborCost + s.overheadCost, 0);
  const maxCost = Math.max(1, ...styles.map((s) => bomTotal(s.bomLines) + s.laborCost + s.overheadCost));
  const byStatus = STYLE_STATUSES.map((st) => ({
    status: st,
    label: STYLE_STATUS_LABELS[st],
    count: styles.filter((s) => s.status === st).length,
  }));
  const maxStatus = Math.max(1, ...byStatus.map((b) => b.count));
  const upcoming = milestones.filter((m) => m.status !== "DONE" && m.dueDate >= now).slice(0, 6);

  return (
    <div>
      <PageHeader
        title={`Welcome back, ${user?.name.split(" ")[0] ?? "there"}`}
        subtitle="Season overview across all brands — live from the StyleCore PLM database."
      />

      {forbidden && (
        <div className="mb-5 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800 ring-1 ring-inset ring-amber-200">
          You don&apos;t have access to that module — ask an admin to adjust permissions.
        </div>
      )}

      {showOnboarding && (
        <Card className="mb-5 p-5">
          <h2 className="mb-1 text-sm font-semibold text-slate-900">Getting started</h2>
          <p className="mb-4 text-xs text-slate-500">Your organization is new — work through these steps to set up StyleCore for your team.</p>
          <ul className="space-y-2.5">
            {onboardingSteps.map((s) => (
              <li key={s.href} className="flex items-center gap-3 text-sm">
                <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${s.done ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-400"}`}>
                  {s.done ? "✓" : "○"}
                </span>
                <Link href={s.href} className={`font-medium hover:underline ${s.done ? "text-slate-400 line-through" : "text-indigo-600"}`}>{s.label}</Link>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <details className="mb-5 rounded-xl border border-slate-200 bg-white shadow-sm">
        <summary className="cursor-pointer px-5 py-3 text-sm font-medium text-slate-700">Customize dashboard widgets</summary>
        <form action={saveDashboardPrefsAction} className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-100 px-5 py-4">
          {WIDGET_OPTIONS.map((w) => (
            <label key={w.key} className="flex items-center gap-1.5 text-sm text-slate-700">
              <input
                type="checkbox"
                name={`pref_${w.key}`}
                defaultChecked={prefs[w.key]}
                className="h-4 w-4 rounded border-slate-300 accent-indigo-600"
              />
              {w.label}
            </label>
          ))}
          <button type="submit" className="rounded-lg bg-slate-900 px-3.5 py-1.5 text-sm font-medium text-white hover:bg-slate-700">
            Save layout
          </button>
          <span className="text-xs text-slate-400">Saved per user — your dashboard, your layout.</span>
        </form>
      </details>

      {prefs.kpi && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Kpi label="Active styles" value={String(activeStyles)} sub={`${styles.length} total styles in system`} accent="text-indigo-600" />
          <Kpi label="Samples pending" value={String(samplesPending)} sub="Requested, in production, shipped or received" accent="text-violet-600" />
          <Kpi label="Overdue milestones" value={String(overdueCount)} sub="Critical-path tasks past their due date" accent="text-rose-600" />
          <Kpi label="Total unit cost (all styles)" value={money(totalCost)} sub="BOM + labor + overhead rollup" accent="text-emerald-600" />
        </div>
      )}

      {(prefs.lifecycle || prefs.milestones) && (
      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-2">
        {prefs.lifecycle && (
        <Card className="p-5">
          <h2 className="mb-4 text-sm font-semibold text-slate-900">Styles by lifecycle stage</h2>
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
          <h2 className="mb-3 mt-8 text-sm font-semibold text-slate-900">Highest unit cost styles</h2>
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
          <h2 className="mb-3 text-sm font-semibold text-slate-900">Overdue milestones</h2>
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
          <h2 className="mb-3 mt-6 text-sm font-semibold text-slate-900">Upcoming milestones</h2>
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
          <h2 className="border-b border-slate-100 px-5 py-4 text-sm font-semibold text-slate-900">Recently updated styles</h2>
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
          <h2 className="border-b border-slate-100 px-5 py-4 text-sm font-semibold text-slate-900">Latest activity</h2>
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
