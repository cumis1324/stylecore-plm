import { describe, expect, it } from "vitest";
import { bomLineCost, bomTotal, scenarioLanded, scenarioRetail } from "../../lib/activity";
import { buildSku } from "../../lib/sku";
import { convert, fmtMoney, type Rates } from "../../lib/currency";
import { styleSustainability, compositionBreakdown } from "../../lib/sustainability";
import { validatePassword } from "../../lib/password";
import { breakdownTotal } from "../../lib/po";

describe("BOM costing incl. waste", () => {
  it("applies the waste factor per line", () => {
    expect(bomLineCost({ quantity: 2, unitPrice: 10, wastePct: 5 })).toBeCloseTo(21);
    expect(bomLineCost({ quantity: 2, unitPrice: 10 })).toBeCloseTo(20);
    expect(bomLineCost({ quantity: 1.5, unitPrice: 21.3, wastePct: 8 })).toBeCloseTo(34.506);
  });
  it("rolls up a multi-line BOM", () => {
    const total = bomTotal([
      { quantity: 2, unitPrice: 10, wastePct: 5 },
      { quantity: 1, unitPrice: 4.2 },
      { quantity: 3, unitPrice: 2, wastePct: 10 },
    ]);
    expect(total).toBeCloseTo(21 + 4.2 + 6.6);
  });
});

describe("costing scenarios", () => {
  it("landed cost = ex-works + freight, duty applied on top", () => {
    const landed = scenarioLanded({ materialCost: 58.54, laborCost: 22, overheadCost: 8.5, freightCost: 6.08, dutyPct: 12 });
    expect(landed).toBeCloseTo(95.12 * 1.12);
  });
  it("retail price derives from landed cost and margin", () => {
    expect(scenarioRetail(100, 50)).toBeCloseTo(200);
    expect(scenarioRetail(106.53, 55)).toBeCloseTo(236.73, 1);
    expect(scenarioRetail(100, 100)).toBe(0);
  });
});

describe("SKU generation", () => {
  it("builds <STYLE>-<COLOR>-<SIZE>", () => {
    expect(buildSku("AN-2602", "NVY", "XS")).toBe("AN-2602-NVY-XS");
    expect(buildSku("SB-2607", "BLK", "M")).toBe("SB-2607-BLK-M");
  });
});

describe("currency conversion", () => {
  const rates: Rates = { USD: 1, EUR: 0.92, IDR: 16250 };
  it("converts from USD using units-per-USD rates", () => {
    expect(convert(100, "EUR", rates)).toBeCloseTo(92);
    expect(convert(10, "IDR", rates)).toBe(162500);
    expect(convert(42, "USD", rates)).toBe(42);
    expect(convert(10, "XXX", rates)).toBe(10); // unknown code falls back to 1
  });
  it("formats converted money", () => {
    expect(fmtMoney(100, "EUR", rates)).toContain("92");
    expect(fmtMoney(10, "IDR", rates)).toContain("162");
  });
});

describe("sustainability rollup", () => {
  const lines = [
    { quantity: 2, unitPrice: 10, wastePct: 0, material: { code: "A", name: "A", composition: "Cotton", sustainabilityScore: 80, certifications: "", carbonFactor: 2 } },
    { quantity: 1, unitPrice: 10, wastePct: 0, material: { code: "B", name: "B", composition: "Polyester", sustainabilityScore: 40, certifications: "", carbonFactor: 5 } },
  ];
  it("weights the eco score by BOM cost share", () => {
    const { score } = styleSustainability(lines);
    expect(score).toBeCloseTo((20 * 80 + 10 * 40) / 30);
  });
  it("sums carbon per unit incl. waste", () => {
    const { carbonKg } = styleSustainability(lines);
    expect(carbonKg).toBeCloseTo(2 * 2 + 1 * 5);
  });
  it("breaks composition down by cost share", () => {
    const bd = compositionBreakdown(lines);
    expect(bd[0]).toEqual({ composition: "Cotton", pct: expect.closeTo(66.67, 1) });
  });
  it("handles an empty BOM", () => {
    expect(styleSustainability([])).toEqual({ score: 0, carbonKg: 0 });
  });
});

describe("password policy", () => {
  it("accepts a compliant password", () => {
    expect(validatePassword("Str0ngPass")).toEqual([]);
  });
  it("rejects short / single-case / digit-less passwords", () => {
    expect(validatePassword("short1A")).toContain("at least 10 characters");
    expect(validatePassword("alllowercase1")).toContain("an uppercase letter");
    expect(validatePassword("ALLUPPERCASE1")).toContain("a lowercase letter");
    expect(validatePassword("NoDigitsHere")).toContain("a number");
  });
});

describe("PO size breakdown", () => {
  it("totals quantities from a breakdown string", () => {
    expect(breakdownTotal("XS:100, S:300, M:400, L:200")).toBe(1000);
    expect(breakdownTotal("")).toBe(0);
  });
});
