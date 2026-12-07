/**
 * Tiny in-process interval throttle: a key may "run" at most once per
 * interval. Used to stop the overdue-milestone scan (3 Prisma queries)
 * from executing on every single page render — it now runs at most once
 * per 15 minutes per organization per server process. Best-effort by
 * design (per-process state); the notification dedupeKey remains the
 * correctness guard against duplicates.
 */
export class IntervalThrottle {
  private lastRunByKey = new Map<string, number>();

  constructor(private readonly intervalMs: number) {}

  /** Returns true — and records the run — when `key` is due for a run. */
  tryAcquire(key: string, now: number = Date.now()): boolean {
    if (this.isThrottled(key, now)) return false;
    this.record(key, now);
    return true;
  }

  /** True when `key` ran less than one interval ago. Does not record. */
  isThrottled(key: string, now: number = Date.now()): boolean {
    const last = this.lastRunByKey.get(key);
    return last !== undefined && now - last < this.intervalMs;
  }

  /** Record a completed run for `key`. */
  record(key: string, now: number = Date.now()): void {
    this.lastRunByKey.set(key, now);
  }

  reset(): void {
    this.lastRunByKey.clear();
  }
}

export const OVERDUE_CHECK_INTERVAL_MS = 15 * 60 * 1000;
export const overdueCheckThrottle = new IntervalThrottle(OVERDUE_CHECK_INTERVAL_MS);
