/**
 * Sample measurement evaluation (V6). Pure helpers: a measured point
 * passes when the actual value is within the ± tolerance of the spec.
 */

export type PointResult = "PASS" | "FAIL";

/** Parse a tech-pack tolerance string ("±0.5", "+/-1.0", "0.3") into an absolute number. */
export function parseTolerance(raw: string | null | undefined): number {
  if (!raw) return 0;
  const cleaned = String(raw).replace("±", "").replace("+/-", "").replace("+", "").trim();
  const n = parseFloat(cleaned);
  return Number.isFinite(n) ? Math.abs(n) : 0;
}

/** Parse a spec value stored as text ("88", "45.5") into a number, or null when not numeric. */
export function parseSpecValue(raw: string | null | undefined): number | null {
  if (raw === null || raw === undefined || String(raw).trim() === "") return null;
  const n = parseFloat(String(raw).trim());
  return Number.isFinite(n) ? n : null;
}

/** Pick the spec column for a sample size label (S / M / L; anything else falls back to M). */
export function specForSize(
  m: { sizeS: string; sizeM: string; sizeL: string },
  sizeLabel: string
): number | null {
  const s = (sizeLabel || "M").trim().toUpperCase();
  if (s === "S" || s === "XS") return parseSpecValue(m.sizeS) ?? parseSpecValue(m.sizeM);
  if (s === "L" || s === "XL") return parseSpecValue(m.sizeL) ?? parseSpecValue(m.sizeM);
  return parseSpecValue(m.sizeM);
}

/** PASS when |actual − spec| ≤ tolerance (boundary counts as PASS). */
export function evaluatePoint(spec: number, tolerance: number, actual: number): PointResult {
  return Math.abs(actual - spec) <= Math.abs(tolerance) ? "PASS" : "FAIL";
}

/** Overall sample result: FAIL when any point fails, PASS when ≥1 point and all pass, null when no points. */
export function overallResult(results: PointResult[]): PointResult | null {
  if (results.length === 0) return null;
  return results.every((r) => r === "PASS") ? "PASS" : "FAIL";
}
