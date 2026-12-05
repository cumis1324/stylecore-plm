"use client";

import { statusLabel } from "@/lib/i18n";
import { useLocale } from "@/components/LocaleProvider";

const BADGE_TONES: Record<string, string> = {
  slate: "bg-slate-100 text-slate-700 ring-slate-200",
  blue: "bg-blue-50 text-blue-700 ring-blue-200",
  amber: "bg-amber-50 text-amber-700 ring-amber-200",
  green: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  red: "bg-rose-50 text-rose-700 ring-rose-200",
  violet: "bg-violet-50 text-violet-700 ring-violet-200",
};

const TONES: Record<string, string> = {
  CONCEPT: "slate", DEVELOPMENT: "blue", SAMPLE: "violet", COSTING: "amber",
  PRODUCTION: "blue", COMPLETED: "green",
  REQUESTED: "slate", IN_PRODUCTION: "blue", SHIPPED: "violet", RECEIVED: "amber",
  APPROVED: "green", APPLIED: "green", REJECTED: "red",
  PENDING: "slate", IN_PROGRESS: "amber", DONE: "green", OVERDUE: "red",
  OPEN: "blue", QUOTES_RECEIVED: "violet", AWARDED: "green", CLOSED: "slate",
  SUBMITTED: "blue", ISSUED: "slate", QC: "amber", DELIVERED: "green",
  CANCELLED: "red", PASS: "green", FAIL: "red",
  DRAFT: "slate", ORDERED: "blue", PARTIALLY_RECEIVED: "amber",
  IN_PROOF: "violet", CHANGES_REQUESTED: "red",
};

/** Status pill with locale-aware label (V7). Tone mapping is language-neutral. */
export function StatusBadge({ status }: { status: string }) {
  const locale = useLocale();
  const tone = BADGE_TONES[TONES[status] ?? "slate"];
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${tone}`}>
      {statusLabel(locale, status)}
    </span>
  );
}
