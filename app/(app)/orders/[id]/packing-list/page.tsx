import type { Metadata } from "next";
import { fmtDate } from "@/lib/constants";
import { breakdownPairs } from "@/lib/po";
import { cartonCount, docNumber, PCS_PER_CARTON } from "@/lib/tradedocs";
import { DocShell, MetaTable, loadPoForDoc } from "../_shared";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Packing List" };

export default async function PackingListPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const po = await loadPoForDoc(id);
  const pairs = breakdownPairs(po.sizeBreakdown);
  const totalQty = pairs.reduce((s, [, q]) => s + q, 0) || po.quantity;
  const totalCartons = pairs.reduce((s, [, q]) => s + cartonCount(q), 0);
  const docNo = docNumber("PL", po.poNumber, new Date());

  return (
    <DocShell
      title="Packing List"
      docNo={docNo}
      sellerName={po.supplier.name}
      sellerMeta={[po.supplier.country, po.supplier.contactName, po.supplier.contactEmail, po.supplier.phone]}
      buyerName={po.org.name}
      buyerMeta={[po.org.country, po.org.website]}
      footer={
        <p>
          Cartons are estimated at {PCS_PER_CARTON} pcs per carton. Gross/net weights are confirmed by the
          factory on the final packing list at shipment.
        </p>
      }
    >
      <MetaTable
        rows={[
          ["PO reference", po.poNumber],
          ["Invoice ref", docNumber("INV", po.poNumber, new Date())],
          ["Incoterm", po.incoterm],
          ["Ship date", fmtDate(po.shipDate)],
          ["Style", `${po.style.styleNumber} — ${po.style.name}`],
          ["Season", po.style.season],
          ["Total units", totalQty.toLocaleString()],
          ["Total cartons (est.)", String(totalCartons)],
        ]}
      />
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b-2 border-slate-900 text-left">
            <th className="py-2 pr-3 font-semibold">Style</th>
            <th className="py-2 pr-3 font-semibold">Size</th>
            <th className="py-2 pr-3 text-right font-semibold">Qty (pcs)</th>
            <th className="py-2 pr-3 text-right font-semibold">Cartons (est.)</th>
            <th className="py-2 pr-3 text-right font-semibold">Gross weight (kg)</th>
            <th className="py-2 text-right font-semibold">Net weight (kg)</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {pairs.map(([size, qty]) => (
            <tr key={size}>
              <td className="py-2 pr-3 font-mono text-xs">{po.style.styleNumber}</td>
              <td className="py-2 pr-3">{size}</td>
              <td className="py-2 pr-3 text-right">{qty.toLocaleString()}</td>
              <td className="py-2 pr-3 text-right">{cartonCount(qty)}</td>
              <td className="py-2 pr-3 text-right text-slate-400">—</td>
              <td className="py-2 text-right text-slate-400">—</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t-2 border-slate-900">
            <td className="py-2 pr-3 font-semibold" colSpan={2}>Total</td>
            <td className="py-2 pr-3 text-right font-semibold">{totalQty.toLocaleString()}</td>
            <td className="py-2 pr-3 text-right font-semibold">{totalCartons}</td>
            <td className="py-2 pr-3" />
            <td className="py-2" />
          </tr>
        </tfoot>
      </table>
    </DocShell>
  );
}
