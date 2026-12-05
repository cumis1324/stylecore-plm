import { breakdownPairs } from "./po";

/**
 * Trade documents (V7): commercial invoice, packing list and certificate
 * of origin generated from a purchase order. All math lives here as pure
 * functions so it can be unit-tested and hand-verified.
 */

export interface TradeDocLine {
  description: string;
  size: string;
  qty: number;
  unitPrice: number;
  amount: number;
}

export interface TradeDocTotals {
  lines: TradeDocLine[];
  totalQty: number;
  subtotal: number;
}

interface PoLike {
  sizeBreakdown: string;
  quantity: number;
  unitPrice: number;
  style: { styleNumber: string; name: string };
}

/** One invoice line per size in the PO breakdown: qty × unit price = amount. */
export function invoiceLines(po: PoLike): TradeDocTotals {
  const description = `${po.style.styleNumber} — ${po.style.name}`;
  const pairs = breakdownPairs(po.sizeBreakdown);
  const lines: TradeDocLine[] = pairs.map(([size, qty]) => ({
    description,
    size,
    qty,
    unitPrice: po.unitPrice,
    amount: Math.round(qty * po.unitPrice * 100) / 100,
  }));
  if (lines.length === 0 && po.quantity > 0) {
    lines.push({
      description,
      size: "—",
      qty: po.quantity,
      unitPrice: po.unitPrice,
      amount: Math.round(po.quantity * po.unitPrice * 100) / 100,
    });
  }
  const totalQty = lines.reduce((s, l) => s + l.qty, 0);
  const subtotal = Math.round(lines.reduce((s, l) => s + l.amount, 0) * 100) / 100;
  return { lines, totalQty, subtotal };
}

/** Estimated carton count for the packing list at a fixed pack ratio. */
export const PCS_PER_CARTON = 50;
export function cartonCount(totalQty: number): number {
  return totalQty > 0 ? Math.ceil(totalQty / PCS_PER_CARTON) : 0;
}

/** Document number: KIND-PONUMBER-YYYYMMDD, e.g. INV-PO-2601-20261206. */
export function docNumber(kind: "INV" | "PL" | "COO", poNumber: string, date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${kind}-${poNumber}-${y}${m}${d}`;
}

export const INCOTERMS = ["EXW", "FOB", "CFR", "CIF", "DAP", "DDP"] as const;
