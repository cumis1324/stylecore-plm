import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import QRCode from "qrcode";
import { prisma } from "@/lib/prisma";
import { fmtDate, money } from "@/lib/constants";
import { bomTotal } from "@/lib/activity";
import { compositionBreakdown, styleSustainability } from "@/lib/sustainability";
import { Badge, Card, PageHeader } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { requirePermission } from "@/lib/permissions";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/locale-server";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ styleId: string }> }): Promise<Metadata> {
  const { styleId } = await params;
  const user = await getCurrentUser();
  if (!user) return { title: "Digital Product Passport" };
  const style = await prisma.style.findFirst({ where: { id: Number(styleId), orgId: user.orgId } });
  return { title: style ? `DPP — ${style.styleNumber}` : "Digital Product Passport" };
}

export default async function DppPage({ params }: { params: Promise<{ styleId: string }> }) {
  const locale = await getLocale();
  const user = await requirePermission("STYLES", "VIEW");
  const { styleId } = await params;
  const id = Number(styleId);
  const style = await prisma.style.findFirst({
    where: { id, orgId: user.orgId },
    include: {
      bomLines: { include: { material: { include: { supplier: true } } }, orderBy: { createdAt: "asc" } },
      techPack: true,
      purchaseOrders: { include: { supplier: true } },
    },
  });
  if (!style) notFound();

  const { score, carbonKg } = styleSustainability(style.bomLines);
  const breakdown = compositionBreakdown(style.bomLines);
  const unitCost = bomTotal(style.bomLines) + style.laborCost + style.overheadCost;
  const countries = [...new Set([
    ...style.bomLines.map((l) => l.material.supplier?.country).filter(Boolean),
    ...style.purchaseOrders.map((p) => p.supplier.country),
  ])] as string[];
  const certs = [...new Set(style.bomLines.map((l) => l.material.certifications).filter(Boolean))];

  const hdrs = await headers();
  const host = hdrs.get("host") ?? "localhost:3100";
  const proto = hdrs.get("x-forwarded-proto") ?? "http";
  const dppUrl = `${proto}://${host}/dpp/${style.id}`;
  const qrDataUrl = await QRCode.toDataURL(dppUrl, { width: 220, margin: 1 });

  const scoreTone = score >= 75 ? "green" : score >= 50 ? "amber" : "red";

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title={t(locale, "page.dpp.title")}
        subtitle={`${style.styleNumber} — ${style.name}`}
        action={<Link href={`/styles/${style.id}`} className="text-sm font-medium text-slate-500 hover:text-slate-800">← Back to style</Link>}
      />

      <Card className="overflow-hidden">
        <div className="flex flex-wrap gap-6 bg-slate-900 p-6 text-white">
          <div className="min-w-56 flex-1">
            <div className="text-xs font-semibold uppercase tracking-widest text-indigo-300">StyleCore PLM · DPP</div>
            <h2 className="mt-2 text-2xl font-semibold">{style.name}</h2>
            <div className="mt-1 text-sm text-slate-300">
              {style.brand} · {style.season} · {style.category} · Style no. {style.styleNumber}
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <Badge tone={scoreTone}>Sustainability score {score.toFixed(0)} / 100</Badge>
              <Badge tone="blue">≈ {carbonKg.toFixed(2)} kg CO2e per unit</Badge>
              <Badge tone="slate">Unit cost {money(unitCost)}</Badge>
            </div>
            {style.description && <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-300">{style.description}</p>}
          </div>
          <div className="text-center">
            {/* eslint-disable-next-line @next/next/no-img-element -- generated QR data URL */}
            <img src={qrDataUrl} alt={`QR code linking to this Digital Product Passport`} className="h-36 w-36 rounded-lg bg-white p-1" />
            <div className="mt-2 max-w-40 break-all text-[10px] leading-tight text-slate-400">{dppUrl}</div>
            <div className="text-[10px] text-slate-500">Scan to open this passport</div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-0 md:grid-cols-2">
          <div className="border-b border-slate-100 p-6 md:border-r">
            <h3 className="mb-3 text-sm font-semibold text-slate-900">Composition breakdown</h3>
            {breakdown.length > 0 ? (
              <div className="space-y-2.5">
                {breakdown.map((b) => (
                  <div key={b.composition}>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700">{b.composition}</span>
                      <span className="text-slate-500">{b.pct.toFixed(1)}%</span>
                    </div>
                    <div className="mt-1 h-2 rounded-full bg-slate-100">
                      <div className="h-2 rounded-full bg-emerald-500" style={{ width: `${b.pct}%` }} />
                    </div>
                  </div>
                ))}
                <p className="pt-1 text-[11px] text-slate-400">Shares weighted by BOM line cost (incl. waste allowance).</p>
              </div>
            ) : (
              <p className="text-sm text-slate-500">No BOM data yet for this style.</p>
            )}
            <h3 className="mb-2 mt-6 text-sm font-semibold text-slate-900">Materials & certifications</h3>
            <ul className="space-y-1.5 text-sm text-slate-600">
              {style.bomLines.map((l) => (
                <li key={l.id} className="flex items-center justify-between gap-2">
                  <span><span className="font-mono text-xs text-slate-400">{l.material.code}</span> {l.material.name}</span>
                  {l.material.certifications && <Badge tone="green">{l.material.certifications}</Badge>}
                </li>
              ))}
            </ul>
            {certs.length > 0 && (
              <p className="mt-3 text-xs text-slate-500">Certifications in this product: {certs.join(", ")}</p>
            )}
          </div>

          <div className="border-b border-slate-100 p-6">
            <h3 className="mb-3 text-sm font-semibold text-slate-900">Care instructions</h3>
            <p className="whitespace-pre-line text-sm leading-relaxed text-slate-600">
              {style.techPack?.careInstructions || "No care instructions recorded in the tech pack yet."}
            </p>
            <h3 className="mb-2 mt-6 text-sm font-semibold text-slate-900">Supply chain</h3>
            <div className="space-y-1.5 text-sm text-slate-600">
              <div>Countries of supply & manufacture: <span className="font-medium text-slate-800">{countries.join(", ") || "—"}</span></div>
              <div>Production partners: <span className="font-medium text-slate-800">{[...new Set(style.purchaseOrders.map((p) => p.supplier.name))].join(", ") || "—"}</span></div>
              <div>Lifecycle stage: <span className="font-medium text-slate-800">{style.status}</span></div>
              <div>Target completion: <span className="font-medium text-slate-800">{fmtDate(style.targetDate)}</span></div>
            </div>
            <h3 className="mb-2 mt-6 text-sm font-semibold text-slate-900">Environmental footprint</h3>
            <div className="space-y-1.5 text-sm text-slate-600">
              <div>Estimated carbon footprint: <span className="font-medium text-slate-800">{carbonKg.toFixed(2)} kg CO2e / unit</span></div>
              <div>Sustainability score: <span className="font-medium text-slate-800">{score.toFixed(1)} / 100</span> (BOM cost-weighted material eco scores)</div>
            </div>
          </div>
        </div>
      </Card>
      <p className="mt-4 text-center text-xs text-slate-400">
        This passport is generated live from the style&apos;s bill of materials, tech pack and purchase orders in StyleCore PLM.
      </p>
    </div>
  );
}
