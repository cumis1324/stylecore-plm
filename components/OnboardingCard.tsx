import Link from "next/link";
import type { OnboardingState } from "@/lib/onboarding";
import { dismissOnboardingAction } from "@/app/actions/onboarding";
import { Card } from "@/components/ui";

/** Dashboard onboarding card — progress bar + next steps, dismissible. */
export default function OnboardingCard({ state }: { state: OnboardingState }) {
  const next = state.steps.find((s) => !s.done);
  return (
    <Card className="mb-5 p-5">
      <div className="mb-1 flex items-start justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Get set up — {state.pct}% complete</h2>
          <p className="text-xs text-slate-500">
            {state.doneCount} of {state.total} steps done.
            {next ? <> Next: <span className="font-medium text-slate-700">{next.label.toLowerCase()}</span>.</> : " Almost there."}
          </p>
        </div>
        <form action={dismissOnboardingAction}>
          <button type="submit" className="text-xs font-medium text-slate-400 hover:text-slate-600" title="Hide this card">
            Dismiss ✕
          </button>
        </form>
      </div>
      <div className="mb-4 h-2 overflow-hidden rounded-full bg-slate-100">
        <div className="h-2 rounded-full bg-emerald-500 transition-all" style={{ width: `${state.pct}%` }} />
      </div>
      <ul className="grid grid-cols-1 gap-2 md:grid-cols-2">
        {state.steps.map((s) => (
          <li key={s.key} className="flex items-center gap-3 text-sm">
            <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${s.done ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-400"}`}>
              {s.done ? "✓" : "○"}
            </span>
            <Link href={s.href} className={`font-medium hover:underline ${s.done ? "text-slate-400 line-through" : "text-indigo-600"}`}>
              {s.label}
            </Link>
          </li>
        ))}
      </ul>
      <Link href="/onboarding" className="mt-4 inline-block text-xs font-medium text-indigo-600 hover:underline">
        Open the full setup guide →
      </Link>
    </Card>
  );
}
