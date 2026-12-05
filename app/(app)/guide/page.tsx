import type { Metadata } from "next";
import Link from "next/link";
import { Card, PageHeader } from "@/components/ui";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/locale-server";

export const metadata: Metadata = { title: "User guide" };

const DOC_URL = "https://github.com/cumis1324/stylecore-plm/blob/main/docs/USER-GUIDE.md";

const SECTIONS: { title: string; body: string; links?: { href: string; label: string }[] }[] = [
  {
    title: "Getting started",
    body: "New workspace? Work through the setup checklist — organization profile, first supplier, material, style and sample, then invite your team. Progress is detected from your real data.",
    links: [{ href: "/onboarding", label: "Open the setup guide" }],
  },
  {
    title: "Styles, BOM & tech packs",
    body: "A style carries its bill of materials (with waste % and automatic unit-cost rollup), color × size variant matrix with auto-generated SKUs, and a versioned tech pack with graded measurements that prints cleanly for the factory floor.",
    links: [{ href: "/styles", label: "Go to styles" }],
  },
  {
    title: "Samples, costing & RFQs",
    body: "Request proto, fit, PP and SMS samples and track them to approval. Build costing scenarios per supplier, then send RFQs, compare quotes on price, MOQ and lead time, and award production.",
    links: [
      { href: "/samples", label: "Samples" },
      { href: "/rfqs", label: "RFQs & costing" },
    ],
  },
  {
    title: "Approvals & workflows",
    body: "Approval requests follow your workflow templates: ordered steps, each decided by its role. Only the current step can be decided; approving advances the chain and notifies the next approver in the inbox.",
    links: [{ href: "/settings", label: "Workflow templates" }],
  },
  {
    title: "Quality, orders & production",
    body: "Lab dips, strike-offs, test reports, inspections and CAPA live under Quality. Purchase orders track size breakdowns and WIP stage updates from the factory; material orders track fabric and trim receipts.",
    links: [
      { href: "/quality", label: "Quality" },
      { href: "/orders", label: "Purchase orders" },
    ],
  },
  {
    title: "Roles & the vendor portal",
    body: "Admins manage users and a role × module permission matrix (None / View / Edit). Supplier users sign in to a restricted portal showing only their own samples, RFQs and orders — enforced server-side, not just hidden in the UI.",
    links: [{ href: "/settings/permissions", label: "Permission matrix" }],
  },
  {
    title: "Plans & billing",
    body: "Every workspace runs on a plan (Starter, Growth, Enterprise) with enforced user and style limits. Usage and upgrade requests live under Plan & billing — upgrades are reviewed manually by the StyleCore team, no payment is taken in the app.",
    links: [{ href: "/settings/billing", label: "Plan & billing" }],
  },
  {
    title: "REST API v1",
    body: "Integrate with GET /api/v1/styles, /materials, /suppliers and /purchase-orders, plus POST /api/v1/styles. Send your key as the x-api-key header; lists support limit/offset pagination. Full examples are in the user guide document.",
  },
  {
    title: "Backup, restore & deployment",
    body: "Admins can export a full JSON backup of the organization and restore it from Settings → Backup. Production deployment runs on PostgreSQL with the provided Dockerfile and docker-compose stack.",
    links: [{ href: "/settings/backup", label: "Backup & restore" }],
  },
];

export default async function GuidePage() {
  const locale = await getLocale();
  return (
    <div className="max-w-4xl">
      <PageHeader
        title={t(locale, "page.guide.title")}
        subtitle="The essentials of working in StyleCore PLM. The complete guide — every module, the API reference and deployment — is in the documentation."
        action={
          <a
            href={DOC_URL}
            target="_blank"
            rel="noreferrer"
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
          >
            Read the full guide ↗
          </a>
        }
      />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {SECTIONS.map((s) => (
          <Card key={s.title} className="p-5">
            <h2 className="text-sm font-semibold text-slate-900">{s.title}</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-500">{s.body}</p>
            {s.links && (
              <div className="mt-3 flex flex-wrap gap-3">
                {s.links.map((l) => (
                  <Link key={l.href} href={l.href} className="text-sm font-medium text-indigo-600 hover:underline">
                    {l.label} →
                  </Link>
                ))}
              </div>
            )}
          </Card>
        ))}
      </div>
      <p className="mt-6 text-sm text-slate-500">
        Selling StyleCore to your team or management? The{" "}
        <a href="https://github.com/cumis1324/stylecore-plm/blob/main/docs/PRODUCT-ONE-PAGER.md" target="_blank" rel="noreferrer" className="font-medium text-indigo-600 hover:underline">
          product one-pager
        </a>{" "}
        summarizes the problem, the solution and the pricing on a single page.
      </p>
    </div>
  );
}
