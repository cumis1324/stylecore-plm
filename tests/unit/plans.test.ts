import { describe, expect, it } from "vitest";
import { PLANS, formatIdr, getPlanDef, isOverLimit, usagePct } from "../../lib/plans";

describe("plan definitions", () => {
  it("prices the three tiers in IDR with USD equivalents", () => {
    expect(PLANS.STARTER.priceIdr).toBe(499_000);
    expect(PLANS.GROWTH.priceIdr).toBe(1_499_000);
    expect(PLANS.ENTERPRISE.priceIdr).toBe(4_999_000);
    expect(PLANS.STARTER.priceUsd).toBe(29);
    expect(PLANS.GROWTH.priceUsd).toBe(89);
    expect(PLANS.ENTERPRISE.priceUsd).toBe(299);
  });
  it("sets the enforced limits that the pricing page advertises", () => {
    expect(PLANS.STARTER.userLimit).toBe(3);
    expect(PLANS.STARTER.styleLimit).toBe(25);
    expect(PLANS.GROWTH.userLimit).toBe(15);
    expect(PLANS.GROWTH.styleLimit).toBe(200);
    expect(PLANS.ENTERPRISE.userLimit).toBeNull();
    expect(PLANS.ENTERPRISE.styleLimit).toBeNull();
  });
  it("falls back to STARTER for unknown plans", () => {
    expect(getPlanDef("NOPE").code).toBe("STARTER");
    expect(getPlanDef(null).code).toBe("STARTER");
    expect(getPlanDef("GROWTH").code).toBe("GROWTH");
  });
});

describe("limit guard math (used server-side before creates)", () => {
  it("blocks exactly at the limit", () => {
    expect(isOverLimit(24, 25)).toBe(false);
    expect(isOverLimit(25, 25)).toBe(true);
    expect(isOverLimit(26, 25)).toBe(true);
    expect(isOverLimit(2, 3)).toBe(false);
    expect(isOverLimit(3, 3)).toBe(true);
  });
  it("never blocks unlimited plans", () => {
    expect(isOverLimit(1_000_000, null)).toBe(false);
  });
  it("computes usage percentages for the billing bars", () => {
    expect(usagePct(1, 4)).toBe(25);
    expect(usagePct(30, 25)).toBe(100);
    expect(usagePct(5, null)).toBe(0);
  });
});

describe("IDR formatting", () => {
  it("uses Indonesian thousand separators", () => {
    expect(formatIdr(499_000)).toBe("Rp 499.000");
    expect(formatIdr(1_499_000)).toBe("Rp 1.499.000");
  });
});
