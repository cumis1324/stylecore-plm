/**
 * Shared loading skeleton for section pages (used by loading.tsx files).
 * Mirrors the app layout: page title bar + KPI/card row + table block,
 * in the existing slate design language with a soft pulse.
 */
export default function PageSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="animate-pulse" aria-busy="true" aria-label="Loading">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <div className="h-7 w-52 rounded-lg bg-slate-200" />
          <div className="mt-2 h-4 w-80 max-w-full rounded bg-slate-100" />
        </div>
        <div className="hidden h-10 w-32 rounded-lg bg-slate-200 sm:block" />
      </div>
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="rounded-2xl border border-slate-200 bg-white p-4">
            <div className="h-3 w-20 rounded bg-slate-100" />
            <div className="mt-3 h-7 w-16 rounded bg-slate-200" />
          </div>
        ))}
      </div>
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="border-b border-slate-100 bg-slate-50 px-4 py-3">
          <div className="h-4 w-40 rounded bg-slate-200" />
        </div>
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="flex items-center gap-4 border-b border-slate-50 px-4 py-3.5 last:border-0">
            <div className="h-4 flex-1 rounded bg-slate-100" />
            <div className="hidden h-4 w-24 rounded bg-slate-100 sm:block" />
            <div className="hidden h-4 w-20 rounded bg-slate-100 md:block" />
            <div className="h-6 w-16 rounded-full bg-slate-100" />
          </div>
        ))}
      </div>
    </div>
  );
}
