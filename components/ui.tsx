import Link from "next/link";
import type { ReactNode } from "react";

export function Badge({ tone, children }: { tone: string; children: ReactNode }) {
  const tones: Record<string, string> = {
    slate: "bg-slate-100 text-slate-700 ring-slate-200",
    blue: "bg-blue-50 text-blue-700 ring-blue-200",
    amber: "bg-amber-50 text-amber-700 ring-amber-200",
    green: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    red: "bg-rose-50 text-rose-700 ring-rose-200",
    violet: "bg-violet-50 text-violet-700 ring-violet-200",
  };
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${tones[tone] ?? tones.slate}`}>
      {children}
    </span>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { tone: string; label: string }> = {
    CONCEPT: { tone: "slate", label: "Concept" },
    DEVELOPMENT: { tone: "blue", label: "Development" },
    SAMPLE: { tone: "violet", label: "Sample" },
    COSTING: { tone: "amber", label: "Costing" },
    PRODUCTION: { tone: "blue", label: "Production" },
    COMPLETED: { tone: "green", label: "Completed" },
    REQUESTED: { tone: "slate", label: "Requested" },
    IN_PRODUCTION: { tone: "blue", label: "In Production" },
    SHIPPED: { tone: "violet", label: "Shipped" },
    RECEIVED: { tone: "amber", label: "Received" },
    APPROVED: { tone: "green", label: "Approved" },
    APPLIED: { tone: "green", label: "Applied" },
    REJECTED: { tone: "red", label: "Rejected" },
    PENDING: { tone: "slate", label: "Pending" },
    IN_PROGRESS: { tone: "amber", label: "In Progress" },
    DONE: { tone: "green", label: "Done" },
    OVERDUE: { tone: "red", label: "Overdue" },
    OPEN: { tone: "blue", label: "Open" },
    QUOTES_RECEIVED: { tone: "violet", label: "Quotes Received" },
    AWARDED: { tone: "green", label: "Awarded" },
    CLOSED: { tone: "slate", label: "Closed" },
    SUBMITTED: { tone: "blue", label: "Submitted" },
    ISSUED: { tone: "slate", label: "Issued" },
    QC: { tone: "amber", label: "QC" },
    DELIVERED: { tone: "green", label: "Delivered" },
    CANCELLED: { tone: "red", label: "Cancelled" },
    PASS: { tone: "green", label: "Pass" },
    FAIL: { tone: "red", label: "Fail" },
    DRAFT: { tone: "slate", label: "Draft" },
    ORDERED: { tone: "blue", label: "Ordered" },
    PARTIALLY_RECEIVED: { tone: "amber", label: "Partially Received" },
    IN_PROOF: { tone: "violet", label: "In Proof" },
    CHANGES_REQUESTED: { tone: "red", label: "Changes Requested" },
  };
  const m = map[status] ?? { tone: "slate", label: status };
  return <Badge tone={m.tone}>{m.label}</Badge>;
}

export function PageHeader({
  title, subtitle, action,
}: {
  title: string;
  subtitle?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-xl border border-slate-200 bg-white shadow-sm ${className}`}>{children}</div>
  );
}

export function PrimaryLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-500"
    >
      {children}
    </Link>
  );
}

export const inputCls =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";
export const labelCls = "block text-xs font-medium uppercase tracking-wide text-slate-500 mb-1";

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className={labelCls}>{label}</span>
      {children}
    </label>
  );
}

export function Stars({ rating }: { rating: number }) {
  const full = Math.round(rating);
  return (
    <span className="text-amber-500" title={`${rating.toFixed(1)} / 5`}>
      {"★".repeat(full)}
      <span className="text-slate-300">{"★".repeat(Math.max(0, 5 - full))}</span>
      <span className="ml-1 text-xs text-slate-500">{rating.toFixed(1)}</span>
    </span>
  );
}
