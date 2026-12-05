import type { Metadata } from "next";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { getOnboardingState } from "@/lib/onboarding";
import { restoreOnboardingAction } from "@/app/actions/onboarding";
import { Card, PageHeader } from "@/components/ui";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/locale-server";

export const metadata: Metadata = { title: "Getting started" };
export const dynamic = "force-dynamic";

export default async function OnboardingPage() {
  const locale = await getLocale();
  const user = await getCurrentUser();
  if (!user) return null;
  const state = await getOnboardingState(user.orgId);
  const dismissed = user.org?.onboardingDismissed ?? false;

  return (
    <div className="max-w-3xl">
      <PageHeader
        title={t(locale, "page.onboarding.title")}
        subtitle={t(locale, "page.onboarding.subtitle")}
      />

      <Card className="mb-6 p-5">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-sm font-semibold text-slate-900">
            {state.complete ? "Setup complete — your workspace is ready" : `${state.doneCount} of ${state.total} steps complete`}
          </span>
          <span className="text-sm font-bold text-emerald-600">{state.pct}%</span>
        </div>
        <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
          <div className="h-2.5 rounded-full bg-emerald-500 transition-all" style={{ width: `${state.pct}%` }} />
        </div>
        {dismissed && !state.complete && (
          <form action={restoreOnboardingAction} className="mt-3">
            <button type="submit" className="text-xs font-medium text-indigo-600 hover:underline">
              Show the setup card on my dashboard again
            </button>
          </form>
        )}
      </Card>

      <div className="space-y-3">
        {state.steps.map((s, i) => (
          <Card key={s.key} className="flex items-center gap-4 p-4">
            <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold ${s.done ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>
              {s.done ? "✓" : i + 1}
            </span>
            <div className="flex-1">
              <div className={`text-sm font-semibold ${s.done ? "text-slate-400 line-through" : "text-slate-900"}`}>{s.label}</div>
              <div className="text-xs text-slate-500">{s.hint}</div>
            </div>
            {s.done ? (
              <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-200">Done</span>
            ) : (
              <Link href={s.href} className="rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-indigo-500">
                Start →
              </Link>
            )}
          </Card>
        ))}
      </div>

      <p className="mt-6 text-sm text-slate-500">
        Need the full picture? Read the <Link href="/guide" className="font-medium text-indigo-600 hover:underline">user guide</Link> or
        check your <Link href="/settings/billing" className="font-medium text-indigo-600 hover:underline">plan &amp; usage</Link>.
      </p>
    </div>
  );
}
