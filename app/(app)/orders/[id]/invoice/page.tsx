import type { Metadata } from "next";
import { fmtDate, money } from "@/lib/constants";
import { docNumber, invoiceLines } from "@/lib/tradedocs";
import { DocShell, MetaTable, loadPoForDoc } from "../_shared";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Commercial Invoice" };

export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const po = await loadPoForDoc(id);
  const { lines, totalQty, subtotal } = invoiceLines(po);
  const docNo = docNumber("INV", po.poNumber, new Date());

  return (
    <DocShell
      title="Commercial Invoice"
      docNo={docNo}
      sellerName={po.supplier.name}
      sellerMeta={[po.supplier.country, po.supplier.contactName, po.supplier.contactEmail, po.supplier.phone]}
      buyerName={po.org.name}
      buyerMeta={[po.org.country, po.org.website]}
      footer={
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-400">Declaration</div>
            <p className="mt-1">
              We declare that this invoice shows the actual price of the goods described and that all
              particulars are true and correct.
            </p>
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-400">Authorized signature</div>
            <div className="mt-10 border-t border-slate-300 pt-1 text-slate-500">{po.supplier.name}</div>
          </div>
        </div>
      }
    >
      <MetaTable
        rows={[
          ["PO reference", po.poNumber],
          ["Currency", "USD"],
          ["Incoterm", po.incoterm],
          ["Payment terms", po.paymentTerms],
          ["Ex-factory date", fmtDate(po.exFactoryDate)],
          ["Ship date", fmtDate(po.shipDate)],
          ["Season", po.style.season],
          ["Brand", po.style.brand],
        ]}
      />
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b-2 border-slate-900 text-left">
            <th className="py-2 pr-3 font-semibold">Description of goods</th>
            <th className="py-2 pr-3 font-semibold">Size</th>
            <th className="py-2 pr-3 text-right font-semibold">Qty (pcs)</th>
            <th className="py-2 pr-3 text-right font-semibold">Unit price (USD)</th>
            <th className="py-2 text-right font-semibold">Amount (USD)</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {lines.map((l, i) => (
            <tr key={i}>
              <td className="py-2 pr-3">{l.description}</td>
              <td className="py-2 pr-3">{l.size}</td>
              <td className="py-2 pr-3 text-right">{l.qty.toLocaleString()}</td>
              <td className="py-2 pr-3 text-right">{money(l.unitPrice)}</td>
              <td className="py-2 text-right font-medium">{money(l.amount)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t-2 border-slate-900">
            <td className="py-2 pr-3 font-semibold" colSpan={2}>Total</td>
            <td className="py-2 pr-3 text-right font-semibold">{totalQty.toLocaleString()}</td>
            <td className="py-2 pr-3" />
            <td className="py-2 text-right font-bold">{money(subtotal)}</td>
          </tr>
        </tfoot>
      </table>
      <p className="mt-3 text-xs text-slate-500">
        Total amount payable: {money(subtotal)} ({po.incoterm}, {po.paymentTerms || "payment terms as agreed"}).
      </p>
    </DocShell>
  );
}
