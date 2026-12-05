/** Parse a size breakdown string like "S:300, M:400" into total units. */
export function breakdownTotal(breakdown: string): number {
  return breakdown
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean)
    .reduce((sum, part) => {
      const n = parseInt(part.split(":")[1] || "0", 10);
      return sum + (Number.isFinite(n) ? n : 0);
    }, 0);
}

/** Parse a size breakdown string into [size, qty] pairs. */
export function breakdownPairs(breakdown: string): [string, number][] {
  return breakdown
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean)
    .map((part) => {
      const [size, qty] = part.split(":");
      const n = parseInt(qty || "0", 10);
      return [size || "?", Number.isFinite(n) ? n : 0] as [string, number];
    });
}
