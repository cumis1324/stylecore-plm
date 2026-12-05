import { bomLineCost } from "./activity";

export interface BomLineWithMaterial {
  quantity: number;
  unitPrice: number;
  wastePct?: number;
  material: {
    code: string;
    name: string;
    composition: string;
    sustainabilityScore: number;
    certifications: string;
    carbonFactor: number;
  };
}

/**
 * Style sustainability rollup:
 * - score: material eco scores weighted by BOM line cost share (incl. waste)
 * - carbonKg: estimated kg CO2e per garment unit = Σ qty × (1 + waste%) × carbon factor
 */
export function styleSustainability(lines: BomLineWithMaterial[]): { score: number; carbonKg: number } {
  let costSum = 0;
  let weighted = 0;
  let carbon = 0;
  for (const l of lines) {
    const cost = bomLineCost(l);
    costSum += cost;
    weighted += cost * l.material.sustainabilityScore;
    carbon += l.quantity * (1 + (l.wastePct ?? 0) / 100) * l.material.carbonFactor;
  }
  return {
    score: costSum > 0 ? weighted / costSum : 0,
    carbonKg: carbon,
  };
}

/** Composition breakdown: share of BOM cost per material composition. */
export function compositionBreakdown(lines: BomLineWithMaterial[]): { composition: string; pct: number }[] {
  const total = lines.reduce((s, l) => s + bomLineCost(l), 0);
  if (total <= 0) return [];
  const byComp = new Map<string, number>();
  for (const l of lines) {
    const key = l.material.composition || l.material.name;
    byComp.set(key, (byComp.get(key) ?? 0) + bomLineCost(l));
  }
  return [...byComp.entries()]
    .map(([composition, cost]) => ({ composition, pct: (cost / total) * 100 }))
    .sort((a, b) => b.pct - a.pct);
}
