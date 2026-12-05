import { describe, expect, it } from "vitest";
import { validateStyleRow, type StyleCsvRow } from "../../lib/import-styles";

const base: StyleCsvRow = {
  styleNumber: "ST-100",
  name: "Linen Shirt",
  brand: "NORDLYS",
  season: "SS26",
  category: "Shirting",
  status: "",
  targetPrice: "",
  description: "",
};

describe("validateStyleRow", () => {
  it("accepts a minimal row, defaulting status to CONCEPT and price to 0", () => {
    const r = validateStyleRow(base, 2, new Set());
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.value.status).toBe("CONCEPT");
      expect(r.value.targetPrice).toBe(0);
    }
  });

  it("normalizes status case and parses a valid price", () => {
    const r = validateStyleRow({ ...base, status: "sample", targetPrice: "129.5" }, 3, new Set());
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.value.status).toBe("SAMPLE");
      expect(r.value.targetPrice).toBe(129.5);
    }
  });

  it("rejects missing styleNumber or name with the row number", () => {
    const r = validateStyleRow({ ...base, name: "" }, 4, new Set());
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toContain("Row 4");
  });

  it("rejects a duplicate styleNumber already seen", () => {
    const r = validateStyleRow(base, 5, new Set(["ST-100"]));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toContain("duplicate styleNumber (ST-100)");
  });

  it("rejects an invalid status", () => {
    const r = validateStyleRow({ ...base, status: "ARCHIVED" }, 6, new Set());
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toContain('invalid status "ARCHIVED"');
  });

  it("rejects a non-numeric or negative targetPrice", () => {
    expect(validateStyleRow({ ...base, targetPrice: "abc" }, 7, new Set()).ok).toBe(false);
    expect(validateStyleRow({ ...base, targetPrice: "-5" }, 8, new Set()).ok).toBe(false);
  });
});
