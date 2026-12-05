import Link from "next/link";
import { PublicFooter, PublicHeader } from "@/components/PublicSite";
import { PLANS, PLAN_ORDER, formatIdr } from "@/lib/plans";

const FEATURES = [
  { icon: "✂", title: "Styles & BOM costing", text: "Product master data with multi-line bills of materials, waste allowances and automatic unit-cost rollups against target price." },
  { icon: "▦", title: "Variants & SKU matrix", text: "Color × size matrices with auto-generated SKUs, so every variant is tracked from concept to production order." },
  { icon: "▤", title: "Tech packs", text: "Printable specification sheets with graded measurements, construction and care details — versioned, with a full change history." },
  { icon: "✎", title: "Samples & fittings", text: "Proto, fit, PP and SMS sample workflows with due dates, supplier tracking and fitting comments." },
  { icon: "◈", title: "RFQs & supplier quotes", text: "Send styles out for quotation, compare supplier prices, MOQs and lead times side by side, and award the winner." },
  { icon: "✓", title: "Quality & compliance", text: "Lab dips, strike-offs, test reports, inspections and CAPA — with pass/fail results and overdue alerts." },
  { icon: "▣", title: "Purchase orders & WIP", text: "Production POs with size breakdowns and work-in-progress updates from your factories, stage by stage." },
  { icon: "▥", title: "Line planning & boards", text: "Season targets versus actuals, plus drag-and-drop visual boards to review the assortment the way your team thinks." },
  { icon: "⚑", title: "Vendor portal", text: "Suppliers sign in to their own portal — their samples, RFQs and orders only. Isolation is enforced server-side." },
  { icon: "♻", title: "Sustainability & DPP", text: "Material eco-scores and carbon estimates per style, with a Digital Product Passport and QR code for every product." },
  { icon: "◷", title: "Critical path", text: "Milestones per style with overdue highlighting and inbox notifications, so nothing slips before ex-factory." },
  { icon: "⌘", title: "API, reports & multi-currency", text: "REST API v1, a report builder with CSV export, and costing in USD, EUR, GBP, CNY or IDR with your own FX rates." },
];

const WORKFLOW = [
  { step: "1", title: "Concept", text: "Create the style, set target price and season, sketch the line plan." },
  { step: "2", title: "Development", text: "Build the BOM, generate SKUs, issue the tech pack to suppliers." },
  { step: "3", title: "Sample", text: "Track proto and fit samples, record fittings, approve the PP sample." },
  { step: "4", title: "Costing", text: "Run costing scenarios, send RFQs, compare quotes and award production." },
  { step: "5", title: "Production", text: "Raise POs, follow WIP, clear quality gates and ship on the critical path." },
];

export default function Landing() {
  return (
    <div className="min-h-screen bg-white">
      <PublicHeader />

      {/* Hero */}
      <section className="bg-slate-900 text-white">
        <div className="mx-auto max-w-6xl px-5 pb-16 pt-16 text-center md:pt-20">
          <span className="inline-block rounded-full bg-indigo-500/15 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-indigo-300 ring-1 ring-inset ring-indigo-400/30">
            PLM for fashion &amp; garment teams
          </span>
          <h1 className="mx-auto mt-5 max-w-3xl text-4xl font-bold leading-tight md:text-5xl">
            Bring every style from concept to production — in one workspace
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base text-slate-300 md:text-lg">
            StyleCore PLM replaces the spreadsheet-and-email chaos of product development with one system for styles,
            BOMs, tech packs, samples, costing, suppliers and production — built for brands and garment manufacturers.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link href="/register" className="rounded-lg bg-indigo-500 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-400">
              Create your workspace
            </Link>
            <Link href="/pricing" className="rounded-lg bg-white/10 px-6 py-3 text-sm font-semibold text-white ring-1 ring-inset ring-white/25 hover:bg-white/15">
              See pricing
            </Link>
          </div>
          <p className="mt-3 text-xs text-slate-400">Set up in minutes. Your team keeps its own data — workspaces are fully isolated.</p>
          <div className="mx-auto mt-10 max-w-5xl overflow-hidden rounded-xl shadow-2xl ring-1 ring-white/10">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/marketing/dashboard.png" alt="StyleCore PLM dashboard" className="w-full" />
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-6xl px-5 py-16">
        <h2 className="text-center text-3xl font-bold text-slate-900">Everything product development needs</h2>
        <p className="mx-auto mt-3 max-w-2xl text-center text-slate-500">
          The complete core PLM workflow — the same ground enterprise suites cover — sized and priced for growing fashion businesses.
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
          <h2 className="text-center text-3xl font-bold text-slate-900">See it in action</h2>
          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
            {[
              { src: "/marketing/boards.png", title: "Visual boards", text: "Review the assortment on drag-and-drop boards, grouped by lifecycle stage." },
              { src: "/marketing/techpack.png", title: "Tech packs", text: "Factory-ready specification sheets with measurements and BOM summaries." },
              { src: "/marketing/reports.png", title: "Reports", text: "Build your own reports across styles, materials, samples and orders — export to CSV." },
            ].map((s) => (
              <figure key={s.src} className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={s.src} alt={s.title} className="w-full" />
                <figcaption className="p-4">
                  <div className="text-sm font-semibold text-slate-900">{s.title}</div>
                  <div className="mt-1 text-sm text-slate-500">{s.text}</div>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* Workflow */}
      <section className="mx-auto max-w-6xl px-5 py-16">
        <h2 className="text-center text-3xl font-bold text-slate-900">One flow, concept to production</h2>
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
          <h2 className="text-3xl font-bold">Enterprise PLM capability, SME pricing</h2>
          <p className="mx-auto mt-3 max-w-2xl text-slate-300">
            Start on Starter and grow into unlimited. No per-module fees, no implementation project required.
          </p>
          <div className="mx-auto mt-10 grid max-w-4xl grid-cols-1 gap-4 text-left md:grid-cols-3">
            {PLAN_ORDER.map((code) => {
              const p = PLANS[code];
              return (
                <div key={code} className="rounded-xl bg-white/5 p-5 ring-1 ring-inset ring-white/10">
                  <div className="text-sm font-semibold text-indigo-300">{p.name}</div>
                  <div className="mt-2 text-2xl font-bold">{formatIdr(p.priceIdr)}<span className="text-sm font-normal text-slate-400">/mo</span></div>
                  <div className="text-xs text-slate-400">≈ US${p.priceUsd}/month · {p.userLimit === null ? "Unlimited users" : `Up to ${p.userLimit} users`} · {p.styleLimit === null ? "unlimited styles" : `up to ${p.styleLimit} styles`}</div>
                </div>
              );
            })}
          </div>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
            <Link href="/register" className="rounded-lg bg-indigo-500 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-400">
              Start your workspace
            </Link>
            <Link href="/pricing" className="rounded-lg bg-white/10 px-6 py-3 text-sm font-semibold text-white ring-1 ring-inset ring-white/25 hover:bg-white/15">
              Compare plans in detail
            </Link>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
