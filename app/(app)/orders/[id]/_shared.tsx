import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/permissions";
import { fmtDate } from "@/lib/constants";
import PrintButton from "@/components/PrintButton";
import { Card } from "@/components/ui";

/** Load a PO with everything the trade documents need, scoped to the user's org. */
export async function loadPoForDoc(idParam: string) {
  const user = await requirePermission("ORDERS", "VIEW");
  const id = Number(idParam);
  const po = await prisma.purchaseOrder.findFirst({
    where: { id, orgId: user.orgId },
    include: { style: true, supplier: true, org: true },
  });
  if (!po) notFound();
  return po;
}

/**
 * Printable trade-document shell (V7): letterhead with the seller (factory)
 * and buyer (organization) blocks, document title + number, then the body.
 * Follows the tech-pack print pattern: chrome hidden when printing.
 */
export function DocShell({
  title,
  docNo,
  sellerName,
  sellerMeta,
  buyerName,
  buyerMeta,
  children,
  footer,
}: {
  title: string;
  docNo: string;
  sellerName: string;
  sellerMeta: string[];
  buyerName: string;
  buyerMeta: string[];
  children: ReactNode;
  footer?: ReactNode;
}) {
  const today = fmtDate(new Date());
  return (
    <div>
      <div className="print:hidden mb-4 flex items-center justify-between">
        <a href="/orders" className="text-sm text-slate-500 hover:text-slate-800">← Purchase orders</a>
        <PrintButton />
      </div>
      <Card className="p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-slate-900 pb-5">
          <div>
            <div className="text-xs font-semibold uppercase tracking-widest text-slate-500">StyleCore PLM · Trade Document</div>
            <h1 className="mt-1 text-2xl font-bold uppercase tracking-wide text-slate-900">{title}</h1>
          </div>
          <div className="text-right text-sm text-slate-600">
            <div>Document no: <span className="font-mono font-semibold text-slate-900">{docNo}</span></div>
            <div>Issue date: {today}</div>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-400">Seller / Exporter</div>
            <div className="mt-1 text-base font-semibold text-slate-900">{sellerName}</div>
            {sellerMeta.filter(Boolean).map((m) => (
              <div key={m} className="text-sm text-slate-600">{m}</div>
            ))}
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-400">Buyer / Importer</div>
            <div className="mt-1 text-base font-semibold text-slate-900">{buyerName}</div>
            {buyerMeta.filter(Boolean).map((m) => (
              <div key={m} className="text-sm text-slate-600">{m}</div>
            ))}
          </div>
        </div>

        <div className="mt-6">{children}</div>

        {footer && <div className="mt-8 border-t border-slate-200 pt-4 text-sm text-slate-600">{footer}</div>}
      </Card>
    </div>
  );
}

export function MetaTable({ rows }: { rows: [string, string][] }) {
  return (
    <div className="mb-6 grid grid-cols-2 gap-x-8 gap-y-1.5 md:grid-cols-4">
      {rows.map(([k, v]) => (
        <div key={k}>
          <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{k}</div>
          <div className="text-sm font-medium text-slate-800">{v || "—"}</div>
        </div>
      ))}
    </div>
  );
}
