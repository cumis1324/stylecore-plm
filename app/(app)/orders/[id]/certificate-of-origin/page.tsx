import type { Metadata } from "next";
import { fmtDate } from "@/lib/constants";
import { docNumber, invoiceLines } from "@/lib/tradedocs";
import { DocShell, MetaTable, loadPoForDoc } from "../_shared";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Certificate of Origin (Draft)" };

export default async function CertificateOfOriginPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const po = await loadPoForDoc(id);
  const { totalQty, subtotal } = invoiceLines(po);
  const docNo = docNumber("COO", po.poNumber, new Date());

  return (
    <DocShell
      title="Certificate of Origin — Draft"
      docNo={docNo}
      sellerName={po.supplier.name}
      sellerMeta={[po.supplier.country, po.supplier.contactName, po.supplier.contactEmail, po.supplier.phone]}
      buyerName={po.org.name}
      buyerMeta={[po.org.country, po.org.website]}
      footer={
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-400">Exporter signature</div>
            <div className="mt-10 border-t border-slate-300 pt-1 text-slate-500">{po.supplier.name} — date &amp; stamp</div>
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-400">Chamber of commerce / issuing authority</div>
            <div className="mt-10 border-t border-slate-300 pt-1 text-slate-500">Signature &amp; seal (to be completed by the issuing authority)</div>
          </div>
        </div>
      }
    >
      <div className="mb-6 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800 ring-1 ring-inset ring-amber-200 print:bg-transparent print:ring-slate-300">
        Draft — this certificate is generated from purchase order data and must be certified by the
        competent chamber of commerce or issuing authority in {po.supplier.country} before use for customs clearance.
      </div>
      <MetaTable
        rows={[
          ["PO reference", po.poNumber],
          ["Invoice ref", docNumber("INV", po.poNumber, new Date())],
          ["Country of origin", po.supplier.country],
          ["Incoterm", po.incoterm],
          ["Ex-factory date", fmtDate(po.exFactoryDate)],
          ["Ship date", fmtDate(po.shipDate)],
          ["Total units", totalQty.toLocaleString()],
          ["Invoice value (USD)", subtotal.toLocaleString("en-US", { minimumFractionDigits: 2 })],
        ]}
      />
      <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-700">Description of goods</h2>
      <p className="text-sm leading-relaxed text-slate-700">
        {po.style.styleNumber} — {po.style.name} ({po.style.brand}, {po.style.season}, {po.style.category}),
        manufactured by {po.supplier.name} in {po.supplier.country}. Total quantity {totalQty.toLocaleString()} pieces
        under purchase order {po.poNumber}.
      </p>
      <h2 className="mb-2 mt-6 text-sm font-semibold uppercase tracking-wide text-slate-700">Declaration</h2>
      <p className="text-sm leading-relaxed text-slate-700">
        The undersigned exporter declares that the goods described above originate in{" "}
        <span className="font-semibold">{po.supplier.country}</span> and comply with the origin requirements
        applicable to exports from that country. All particulars given are true and correct.
      </p>
    </DocShell>
  );
}
