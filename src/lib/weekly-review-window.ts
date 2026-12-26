import { shiftYmd } from "@/lib/timezone";

/**
 * The day a weekly review's CTL delta is measured FROM.
 *
 * The review's load, sessions and average readiness all cover one calendar
 * week, and `weekly-review.ts:262` renders all four figures in a single
 * sentence. Before v0.46 the CTL delta alone used a rolling seven-day
 * lookback from `now`, so on any day but the week's first that sentence
 * carried two different definitions of "this week".
 *
 * Pure — no I/O, no clock. The caller supplies the week start.
 */
export function ctlBaselineYmd(weekStartYmd: string): string {
  // Calendar arithmetic on the day string itself: no clock and no zone, so
  // it cannot land on the wrong day whatever the server's offset is.
  return shiftYmd(weekStartYmd, -1);
}
