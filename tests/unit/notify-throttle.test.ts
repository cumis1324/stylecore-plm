import { describe, expect, it } from "vitest";
import { IntervalThrottle, OVERDUE_CHECK_INTERVAL_MS } from "../../lib/throttle";

describe("IntervalThrottle (overdue-check guard)", () => {
  it("allows the first run for a key", () => {
    const th = new IntervalThrottle(15 * 60 * 1000);
    expect(th.tryAcquire("org:1", 1_000_000)).toBe(true);
  });

  it("blocks repeat runs inside the interval and allows after it", () => {
    const th = new IntervalThrottle(15 * 60 * 1000);
    const t0 = 1_000_000;
    expect(th.tryAcquire("org:1", t0)).toBe(true);
    expect(th.tryAcquire("org:1", t0 + 60_000)).toBe(false);
    expect(th.tryAcquire("org:1", t0 + 14 * 60_000)).toBe(false);
    expect(th.tryAcquire("org:1", t0 + 15 * 60_000)).toBe(true);
  });

  it("tracks keys independently (per organization)", () => {
    const th = new IntervalThrottle(15 * 60 * 1000);
    const t0 = 5_000_000;
    expect(th.tryAcquire("org:1", t0)).toBe(true);
    expect(th.tryAcquire("org:2", t0 + 1_000)).toBe(true);
    expect(th.tryAcquire("org:1", t0 + 2_000)).toBe(false);
    expect(th.tryAcquire("org:2", t0 + 3_000)).toBe(false);
  });

  it("a blocked attempt does not extend the window", () => {
    const th = new IntervalThrottle(15 * 60 * 1000);
    const t0 = 9_000_000;
    expect(th.tryAcquire("org:7", t0)).toBe(true);
    expect(th.tryAcquire("org:7", t0 + 10 * 60_000)).toBe(false);
    // 15 min after the ORIGINAL run (not after the blocked attempt) it runs again
    expect(th.tryAcquire("org:7", t0 + 15 * 60_000)).toBe(true);
  });

  it("uses a 15-minute default interval for the overdue check", () => {
    expect(OVERDUE_CHECK_INTERVAL_MS).toBe(15 * 60 * 1000);
  });

  it("isThrottled/record split: checking does not consume the window", () => {
    const th = new IntervalThrottle(15 * 60 * 1000);
    const t0 = 20_000_000;
    expect(th.isThrottled("org:9", t0)).toBe(false);
    expect(th.isThrottled("org:9", t0 + 1000)).toBe(false); // peek does not record
    th.record("org:9", t0 + 2000);
    expect(th.isThrottled("org:9", t0 + 3000)).toBe(true);
    expect(th.isThrottled("org:9", t0 + 2000 + 15 * 60_000)).toBe(false);
  });
});
