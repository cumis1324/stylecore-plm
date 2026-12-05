import { bomTotal } from "./activity";

/** JSON serializer for a style in REST API v1 responses. */
export function styleJson(s: {
  id: number; styleNumber: string; name: string; brand: string; season: string; category: string;
  status: string; description: string; targetPrice: number; laborCost: number; overheadCost: number;
  targetDate: Date | null; createdAt: Date; updatedAt: Date;
  bomLines?: { quantity: number; unitPrice: number; wastePct: number }[];
}) {
  return {
    id: s.id,
    styleNumber: s.styleNumber,
    name: s.name,
    brand: s.brand,
    season: s.season,
    category: s.category,
    status: s.status,
    description: s.description,
    targetPrice: s.targetPrice,
    laborCost: s.laborCost,
    overheadCost: s.overheadCost,
    unitCost: s.bomLines ? Number((bomTotal(s.bomLines) + s.laborCost + s.overheadCost).toFixed(2)) : undefined,
    targetDate: s.targetDate?.toISOString() ?? null,
    createdAt: s.createdAt.toISOString(),
    updatedAt: s.updatedAt.toISOString(),
  };
}
