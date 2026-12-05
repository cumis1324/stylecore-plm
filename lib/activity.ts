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

/** Total unit cost of a style = BOM lines + labor + overhead. */
export function bomTotal(lines: { quantity: number; unitPrice: number }[]): number {
  return lines.reduce((sum, l) => sum + l.quantity * l.unitPrice, 0);
}
