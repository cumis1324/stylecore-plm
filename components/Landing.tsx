import Link from "next/link";
import { PublicFooter, PublicHeader } from "@/components/PublicSite";
import { PLANS, PLAN_ORDER, formatIdr } from "@/lib/plans";
import { t, type Locale } from "@/lib/i18n";
import { getLocale } from "@/lib/locale-server";

const FEATURE_ICONS = ["✂", "▦", "▤", "✎", "◈", "✓", "▣", "▥", "⚑", "♻", "◷", "⌘"];
const SHOT_SRCS = ["/marketing/boards.png", "/marketing/techpack.png", "/marketing/reports.png"];

function features(locale: Locale) {
  return FEATURE_ICONS.map((icon, i) => ({
    icon,
    title: t(locale, `land.f${i + 1}.title`),
    text: t(locale, `land.f${i + 1}.text`),
  }));
}

function workflow(locale: Locale) {
  return [1, 2, 3, 4, 5].map((n) => ({
    step: String(n),
    title: t(locale, `land.w${n}.title`),
    text: t(locale, `land.w${n}.text`),
  }));
}

export default async function Landing() {
  const locale = await getLocale();
  const FEATURES = features(locale);
  const WORKFLOW = workflow(locale);
  return (
    <div className="min-h-screen bg-white">
      <PublicHeader />

      {/* Hero */}
      <section className="bg-slate-900 text-white">
        <div className="mx-auto max-w-6xl px-5 pb-16 pt-16 text-center md:pt-20">
          <span className="inline-block rounded-full bg-indigo-500/15 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-indigo-300 ring-1 ring-inset ring-indigo-400/30">
            {t(locale, "land.badge")}
          </span>
          <h1 className="mx-auto mt-5 max-w-3xl text-4xl font-bold leading-tight md:text-5xl">
            {t(locale, "land.heroTitle")}
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base text-slate-300 md:text-lg">
            {t(locale, "land.heroSub")}
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link href="/register" className="rounded-lg bg-indigo-500 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-400">
              {t(locale, "land.ctaCreate")}
            </Link>
            <Link href="/pricing" className="rounded-lg bg-white/10 px-6 py-3 text-sm font-semibold text-white ring-1 ring-inset ring-white/25 hover:bg-white/15">
              {t(locale, "land.ctaPricing")}
            </Link>
          </div>
          <p className="mt-3 text-xs text-slate-400">{t(locale, "land.heroNote")}</p>
          <div className="mx-auto mt-10 max-w-5xl overflow-hidden rounded-xl shadow-2xl ring-1 ring-white/10">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/marketing/dashboard.png" alt="StyleCore PLM dashboard" className="w-full" />
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-6xl px-5 py-16">
        <h2 className="text-center text-3xl font-bold text-slate-900">{t(locale, "land.featuresTitle")}</h2>
        <p className="mx-auto mt-3 max-w-2xl text-center text-slate-500">
          {t(locale, "land.featuresSub")}
        </p>
        <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <div key={f.title} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-lg text-indigo-600">{f.icon}</div>
              <h3 className="text-sm font-semibold text-slate-900">{f.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-500">{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Screenshots */}
      <section className="bg-slate-50 py-16">
        <div className="mx-auto max-w-6xl px-5">
          <h2 className="text-center text-3xl font-bold text-slate-900">{t(locale, "land.shotsTitle")}</h2>
          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
            {SHOT_SRCS.map((src, i) => (
              <figure key={src} className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt={t(locale, `land.s${i + 1}.title`)} className="w-full" />
                <figcaption className="p-4">
                  <div className="text-sm font-semibold text-slate-900">{t(locale, `land.s${i + 1}.title`)}</div>
                  <div className="mt-1 text-sm text-slate-500">{t(locale, `land.s${i + 1}.text`)}</div>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* Workflow */}
      <section className="mx-auto max-w-6xl px-5 py-16">
        <h2 className="text-center text-3xl font-bold text-slate-900">{t(locale, "land.workflowTitle")}</h2>
        <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {WORKFLOW.map((w) => (
            <div key={w.step} className="rounded-xl border border-slate-200 p-5">
              <div className="mb-3 flex h-8 w-8 items-center justify-center rounded-full bg-indigo-600 text-sm font-bold text-white">{w.step}</div>
              <h3 className="text-sm font-semibold text-slate-900">{w.title}</h3>
              <p className="mt-1.5 text-sm text-slate-500">{w.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Pricing teaser */}
      <section className="bg-slate-900 py-16 text-white">
        <div className="mx-auto max-w-6xl px-5 text-center">
          <h2 className="text-3xl font-bold">{t(locale, "land.teaserTitle")}</h2>
          <p className="mx-auto mt-3 max-w-2xl text-slate-300">
            {t(locale, "land.teaserSub")}
          </p>
          <div className="mx-auto mt-10 grid max-w-4xl grid-cols-1 gap-4 text-left md:grid-cols-3">
            {PLAN_ORDER.map((code) => {
              const p = PLANS[code];
              return (
                <div key={code} className="rounded-xl bg-white/5 p-5 ring-1 ring-inset ring-white/10">
                  <div className="text-sm font-semibold text-indigo-300">{p.name}</div>
                  <div className="mt-2 text-2xl font-bold">{formatIdr(p.priceIdr)}<span className="text-sm font-normal text-slate-400">{t(locale, "land.perMonth")}</span></div>
                  <div className="text-xs text-slate-400">
                    {t(locale, "land.approxUsd", { amount: p.priceUsd })} ·{" "}
                    {p.userLimit === null ? t(locale, "land.usersUnlimited") : t(locale, "land.usersUpTo", { count: p.userLimit })} ·{" "}
                    {p.styleLimit === null ? t(locale, "land.stylesUnlimited") : t(locale, "land.stylesUpTo", { count: p.styleLimit })}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
            <Link href="/register" className="rounded-lg bg-indigo-500 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-400">
              {t(locale, "land.teaserStart")}
            </Link>
            <Link href="/pricing" className="rounded-lg bg-white/10 px-6 py-3 text-sm font-semibold text-white ring-1 ring-inset ring-white/25 hover:bg-white/15">
              {t(locale, "land.teaserCompare")}
            </Link>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
