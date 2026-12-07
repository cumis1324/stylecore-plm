import type { Metadata } from "next";
import Link from "next/link";
import { PublicFooter, PublicHeader } from "@/components/PublicSite";
import { PLANS, PLAN_ORDER, formatIdr } from "@/lib/plans";
import { t, type Locale } from "@/lib/i18n";
import { getLocale } from "@/lib/locale-server";

export const metadata: Metadata = {
  title: "Pricing",
  description: "PLM software pricing for fashion and garment teams: Starter Rp 499.000, Growth Rp 1.499.000, Enterprise Rp 4.999.000 per month. Every StyleCore plan includes the full workspace, with no per-module fees.",
};

const COMPARISON_VALUES: (string | boolean)[][] = [
  ["3", "15", "Unlimited"],
  ["25", "200", "Unlimited"],
  [true, true, true],
  [true, true, true],
  [true, true, true],
  [false, true, true],
  [false, true, true],
  [false, true, true],
  [false, true, true],
  [false, true, true],
  [false, false, true],
  [false, false, true],
  [false, false, true],
  [false, false, true],
];

function Cell({ v, locale }: { v: string | boolean; locale: Locale }) {
  if (v === true) return <span className="font-semibold text-emerald-600">✓</span>;
  if (v === false) return <span className="text-slate-300">—</span>;
  return <span className="font-medium text-slate-800">{v === "Unlimited" ? t(locale, "price.unlimited") : v}</span>;
}

export default async function PricingPage() {
  const locale = await getLocale();
  return (
    <div className="min-h-screen bg-white">
      <PublicHeader />
      <section className="mx-auto max-w-6xl px-5 py-14">
        <h1 className="text-center text-4xl font-bold text-slate-900">{t(locale, "price.title")}</h1>
        <p className="mx-auto mt-3 max-w-2xl text-center text-slate-500">
          {t(locale, "price.sub")}
        </p>

        <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
          {PLAN_ORDER.map((code) => {
            const p = PLANS[code];
            const featured = code === "GROWTH";
            return (
              <div key={code} className={`flex flex-col rounded-2xl border p-6 shadow-sm ${featured ? "border-indigo-500 ring-2 ring-indigo-100" : "border-slate-200"}`}>
                {featured && <span className="mb-3 w-fit rounded-full bg-indigo-600 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white">{t(locale, "price.mostPopular")}</span>}
                <h2 className="text-lg font-semibold text-slate-900">{p.name}</h2>
                <p className="mt-1 min-h-10 text-sm text-slate-500">{t(locale, `plan.${code}.tagline`)}</p>
                <div className="mt-4 text-3xl font-bold text-slate-900">
                  {formatIdr(p.priceIdr)}
                  <span className="text-sm font-normal text-slate-400"> {t(locale, "price.perMonth")}</span>
                </div>
                <div className="text-xs text-slate-400">{t(locale, "price.approxUsd", { amount: p.priceUsd })}</div>
                <ul className="mt-5 flex-1 space-y-2 text-sm text-slate-600">
                  {p.features.map((f, fi) => (
                    <li key={f} className="flex gap-2">
                      <span className="text-emerald-600">✓</span> {t(locale, `plan.${code}.f${fi}`)}
                    </li>
                  ))}
                </ul>
                <Link
                  href="/register"
                  className={`mt-6 rounded-lg px-4 py-2.5 text-center text-sm font-semibold ${featured ? "bg-indigo-600 text-white hover:bg-indigo-500" : "bg-slate-900 text-white hover:bg-slate-700"}`}
                >
                  {t(locale, "price.startWith", { plan: p.name })}
                </Link>
              </div>
            );
          })}
        </div>

        <h2 className="mt-16 text-center text-2xl font-bold text-slate-900">{t(locale, "price.compare")}</h2>
        <div className="mx-auto mt-6 max-w-4xl overflow-hidden rounded-xl border border-slate-200">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 text-left">
                <th className="px-4 py-3 font-semibold text-slate-700">{t(locale, "price.feature")}</th>
                {PLAN_ORDER.map((code) => (
                  <th key={code} className="px-4 py-3 text-center font-semibold text-slate-700">{PLANS[code].name}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {COMPARISON_VALUES.map((values, ri) => (
                <tr key={ri}>
                  <td className="px-4 py-2.5 text-slate-600">{t(locale, `price.cmp.${ri}`)}</td>
                  {values.map((v, i) => (
                    <td key={i} className="px-4 py-2.5 text-center"><Cell v={v} locale={locale} /></td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mx-auto mt-10 max-w-3xl rounded-xl bg-slate-50 p-6 text-center">
          <h3 className="text-base font-semibold text-slate-900">{t(locale, "price.billingTitle")}</h3>
          <p className="mt-2 text-sm leading-relaxed text-slate-500">
            {t(locale, "price.billingText")}
          </p>
          <Link href="/register" className="mt-5 inline-block rounded-lg bg-indigo-600 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-500">
            {t(locale, "price.createWorkspace")}
          </Link>
        </div>
      </section>
      <PublicFooter />
    </div>
  );
}
