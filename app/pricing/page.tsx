import type { Metadata } from "next";
import Link from "next/link";
import { PublicFooter, PublicHeader } from "@/components/PublicSite";
import { PLANS, PLAN_ORDER, formatIdr } from "@/lib/plans";

export const metadata: Metadata = {
  title: "Pricing",
  description: "StyleCore PLM plans for fashion and garment teams: Starter, Growth and Enterprise.",
};

const COMPARISON: { label: string; values: (string | boolean)[] }[] = [
  { label: "Users included", values: ["3", "15", "Unlimited"] },
  { label: "Styles", values: ["25", "200", "Unlimited"] },
  { label: "Styles, BOM costing & tech packs", values: [true, true, true] },
  { label: "Material library, samples & critical path", values: [true, true, true] },
  { label: "CSV import / export", values: [true, true, true] },
  { label: "RFQs, costing scenarios & approvals", values: [false, true, true] },
  { label: "Quality & compliance, PO + WIP tracking", values: [false, true, true] },
  { label: "Visual boards & line planning", values: [false, true, true] },
  { label: "Vendor portal for suppliers", values: [false, true, true] },
  { label: "REST API v1 access", values: [false, true, true] },
  { label: "Sustainability scoring & Digital Product Passports", values: [false, false, true] },
  { label: "Workflow templates & granular permissions", values: [false, false, true] },
  { label: "Full audit log, backup & restore", values: [false, false, true] },
  { label: "Priority support", values: [false, false, true] },
];

function Cell({ v }: { v: string | boolean }) {
  if (v === true) return <span className="font-semibold text-emerald-600">✓</span>;
  if (v === false) return <span className="text-slate-300">—</span>;
  return <span className="font-medium text-slate-800">{v}</span>;
}

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-white">
      <PublicHeader />
      <section className="mx-auto max-w-6xl px-5 py-14">
        <h1 className="text-center text-4xl font-bold text-slate-900">Pricing that grows with your line</h1>
        <p className="mx-auto mt-3 max-w-2xl text-center text-slate-500">
          Every plan includes the full workspace — isolated data, unlimited suppliers in your directory and no per-module fees.
          Prices are per organization, per month.
        </p>

        <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
          {PLAN_ORDER.map((code) => {
            const p = PLANS[code];
            const featured = code === "GROWTH";
            return (
              <div key={code} className={`flex flex-col rounded-2xl border p-6 shadow-sm ${featured ? "border-indigo-500 ring-2 ring-indigo-100" : "border-slate-200"}`}>
                {featured && <span className="mb-3 w-fit rounded-full bg-indigo-600 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white">Most popular</span>}
                <h2 className="text-lg font-semibold text-slate-900">{p.name}</h2>
                <p className="mt-1 min-h-10 text-sm text-slate-500">{p.tagline}</p>
                <div className="mt-4 text-3xl font-bold text-slate-900">
                  {formatIdr(p.priceIdr)}
                  <span className="text-sm font-normal text-slate-400"> /month</span>
                </div>
                <div className="text-xs text-slate-400">≈ US${p.priceUsd}/month</div>
                <ul className="mt-5 flex-1 space-y-2 text-sm text-slate-600">
                  {p.features.map((f) => (
                    <li key={f} className="flex gap-2">
                      <span className="text-emerald-600">✓</span> {f}
                    </li>
                  ))}
                </ul>
                <Link
                  href="/register"
                  className={`mt-6 rounded-lg px-4 py-2.5 text-center text-sm font-semibold ${featured ? "bg-indigo-600 text-white hover:bg-indigo-500" : "bg-slate-900 text-white hover:bg-slate-700"}`}
                >
                  Start with {p.name}
                </Link>
              </div>
            );
          })}
        </div>

        <h2 className="mt-16 text-center text-2xl font-bold text-slate-900">Compare plans</h2>
        <div className="mx-auto mt-6 max-w-4xl overflow-hidden rounded-xl border border-slate-200">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 text-left">
                <th className="px-4 py-3 font-semibold text-slate-700">Feature</th>
                {PLAN_ORDER.map((code) => (
                  <th key={code} className="px-4 py-3 text-center font-semibold text-slate-700">{PLANS[code].name}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {COMPARISON.map((row) => (
                <tr key={row.label}>
                  <td className="px-4 py-2.5 text-slate-600">{row.label}</td>
                  {row.values.map((v, i) => (
                    <td key={i} className="px-4 py-2.5 text-center"><Cell v={v} /></td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mx-auto mt-10 max-w-3xl rounded-xl bg-slate-50 p-6 text-center">
          <h3 className="text-base font-semibold text-slate-900">How billing works</h3>
          <p className="mt-2 text-sm leading-relaxed text-slate-500">
            New workspaces start on the Starter plan. When you outgrow it, request an upgrade from
            Settings → Billing inside the app — our team reviews the request and activates your new plan.
            No credit card is taken in the app, and you are never charged automatically.
          </p>
          <Link href="/register" className="mt-5 inline-block rounded-lg bg-indigo-600 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-500">
            Create your workspace
          </Link>
        </div>
      </section>
      <PublicFooter />
    </div>
  );
}
