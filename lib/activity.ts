import { prisma } from "./prisma";

/** Write an entry to the style activity / revision log. Never throws. */
export async function logActivity(
  styleId: number | null,
  userId: number | null,
  action: string,
  detail = ""
): Promise<void> {
  try {
    await prisma.activity.create({ data: { styleId, userId, action, detail } });
  } catch {
    // activity logging must never break the main flow
  }
}

/** Effective line cost including the waste allowance. */
export function bomLineCost(l: { quantity: number; unitPrice: number; wastePct?: number }): number {
  return l.quantity * l.unitPrice * (1 + (l.wastePct ?? 0) / 100);
}

/** Total material cost of a style = BOM lines incl. waste factor. */
export function bomTotal(lines: { quantity: number; unitPrice: number; wastePct?: number }[]): number {
  return lines.reduce((sum, l) => sum + bomLineCost(l), 0);
}

/** Landed cost of a costing scenario: ex-works + freight, then duty on top. */
export function scenarioLanded(s: {
  materialCost: number; laborCost: number; overheadCost: number; freightCost: number; dutyPct: number;
}): number {
  const exWorks = s.materialCost + s.laborCost + s.overheadCost + s.freightCost;
  return exWorks * (1 + s.dutyPct / 100);
}

/** Suggested retail price from landed cost and target gross margin %. */
export function scenarioRetail(landed: number, marginPct: number): number {
  if (marginPct >= 100) return 0;
  return landed / (1 - marginPct / 100);
}
