import { describe, expect, it } from "vitest";
import { cartonCount, docNumber, invoiceLines } from "../../lib/tradedocs";
import { DICT, STATUS_LABELS_I18N, TYPE_LABELS_I18N, statusLabel, t, typeLabel } from "../../lib/i18n";
import { STYLE_STATUSES, SAMPLE_STATUSES, PO_STATUSES, QUALITY_STATUSES, MATERIAL_ORDER_STATUSES, MILESTONE_STATUSES, RFQ_STATUSES, PROOF_STATUSES } from "../../lib/constants";

describe("trade document invoice math", () => {
  const po = {
    sizeBreakdown: "XS:200, S:600, M:900, L:600, XL:200",
    quantity: 2500,
    unitPrice: 14.6,
    style: { styleNumber: "SB-2603", name: "Poplin Shirt" },
  };
  it("computes per-size lines and totals that match hand math", () => {
    const { lines, totalQty, subtotal } = invoiceLines(po);
    expect(lines).toHaveLength(5);
    expect(lines[2]).toMatchObject({ size: "M", qty: 900, unitPrice: 14.6, amount: 13140 });
    expect(totalQty).toBe(2500);
    // 2500 × $14.60 = $36,500.00
    expect(subtotal).toBe(36500);
  });
  it("rounds line amounts to cents", () => {
    const r = invoiceLines({ sizeBreakdown: "S:3", quantity: 3, unitPrice: 6.99, style: { styleNumber: "X-1", name: "Tee" } });
    expect(r.lines[0].amount).toBe(20.97);
    expect(r.subtotal).toBe(20.97);
  });
  it("falls back to total quantity when there is no breakdown", () => {
    const r = invoiceLines({ sizeBreakdown: "", quantity: 120, unitPrice: 10, style: { styleNumber: "X-2", name: "Cap" } });
    expect(r.totalQty).toBe(120);
    expect(r.subtotal).toBe(1200);
  });
  it("generates document numbers with kind, PO number and date", () => {
    const d = new Date(2026, 11, 6);
    expect(docNumber("INV", "PO-2601", d)).toBe("INV-PO-2601-20261206");
    expect(docNumber("PL", "PO-2601", d)).toBe("PL-PO-2601-20261206");
    expect(docNumber("COO", "PO-2601", d)).toBe("COO-PO-2601-20261206");
  });
  it("estimates cartons at 50 pcs per carton, rounding up", () => {
    expect(cartonCount(2500)).toBe(50);
    expect(cartonCount(251)).toBe(6);
    expect(cartonCount(0)).toBe(0);
  });
});

describe("i18n dictionary completeness", () => {
  it("has identical key sets in English and Indonesian", () => {
    const en = Object.keys(DICT.en).sort();
    const id = Object.keys(DICT.id).sort();
    expect(id).toEqual(en);
    expect(en.length).toBeGreaterThan(150);
  });
  it("covers every nav key in both locales", () => {
    for (const loc of ["en", "id"] as const) {
      for (const key of Object.keys(DICT.en).filter((k) => k.startsWith("nav."))) {
        expect(DICT[loc][key], `${loc}:${key}`).toBeTruthy();
      }
    }
    expect(t("id", "nav.dashboard")).toBe("Dasbor");
    expect(t("id", "nav.settings")).toBe("Pengaturan");
    expect(t("en", "nav.dashboard")).toBe("Dashboard");
  });
  it("interpolates parameters in both locales", () => {
    expect(t("en", "dash.kpi.totalStyles", { count: 9 })).toContain("9");
    expect(t("id", "page.styles.subtitle", { count: 9 })).toContain("9");
  });
  it("covers every status enum value in both locales", () => {
    const groups = [STYLE_STATUSES, SAMPLE_STATUSES, PO_STATUSES, QUALITY_STATUSES, MATERIAL_ORDER_STATUSES, MILESTONE_STATUSES, RFQ_STATUSES, PROOF_STATUSES];
    for (const group of groups) {
      for (const v of group) {
        expect(STATUS_LABELS_I18N.en[v], `en:${v}`).toBeTruthy();
        expect(STATUS_LABELS_I18N.id[v], `id:${v}`).toBeTruthy();
      }
    }
    expect(statusLabel("id", "IN_PRODUCTION")).toBe("Dalam Produksi");
    expect(statusLabel("id", "COMPLETED")).toBe("Selesai");
    expect(statusLabel("en", "COMPLETED")).toBe("Completed");
  });
  it("covers grouped type labels in both locales", () => {
    for (const [group, per] of Object.entries(TYPE_LABELS_I18N)) {
      expect(Object.keys(per.id).sort()).toEqual(Object.keys(per.en).sort());
      for (const v of Object.keys(per.en)) expect(per.id[v], `${group}:${v}`).toBeTruthy();
    }
    expect(typeLabel("id", "qualityType", "TEST_REPORT")).toBe("Laporan Uji");
    expect(typeLabel("id", "packagingType", "CARE_LABEL")).toBe("Label Perawatan");
  });
});
