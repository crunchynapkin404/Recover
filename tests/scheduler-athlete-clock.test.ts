import { describe, expect, it } from "vitest";
import { pollWindowOpen } from "@/lib/sync/activity-poll";
import { refreshWindowOpen } from "@/lib/sync/wellness-refresh";
import { hourInZone, ymdInZone } from "@/lib/timezone";

/**
 * Step 2 of docs/TIMEZONES.md: the scheduler's slots are hours on the
 * athlete's clock. One instant can be inside the window for one athlete and
 * outside it for another.
 */
describe("scheduler slots on the athlete's clock", () => {
  // 04:30 UTC = 06:30 in Amsterdam (summer) = 00:30 in New York.
  const instant = new Date("2026-07-20T04:30:00Z");

  it("opens the activity poll for Amsterdam while New York still sleeps", () => {
    expect(pollWindowOpen(instant, "Europe/Amsterdam")).toBe(true);
    expect(pollWindowOpen(instant, "America/New_York")).toBe(false);
  });

  it("opens the wellness refresh per zone as well", () => {
    expect(refreshWindowOpen(instant, "Europe/Amsterdam")).toBe(true);
    expect(refreshWindowOpen(instant, "America/New_York")).toBe(false);
  });

  it("plans the next sync for 05:00 on the athlete's clock", async () => {
    const { nextMorning } = await import("@/lib/sync/scheduler");
    for (const tz of ["Europe/Amsterdam", "America/New_York", "UTC"]) {
      const next = nextMorning(tz, instant);
      expect(next.getTime()).toBeGreaterThan(instant.getTime() - 10 * 60_000);
      // Within the ±10 minute jitter of 05:00 local.
      const sharp = new Date(next.getTime() + 10 * 60_000);
      expect([4, 5]).toContain(hourInZone(next, tz));
      expect(hourInZone(sharp, tz)).toBe(5);
    }
    // Amsterdam is already past 05:00, so its next run is tomorrow's.
    const ams = nextMorning("Europe/Amsterdam", instant);
    expect(
      ymdInZone(new Date(ams.getTime() + 10 * 60_000), "Europe/Amsterdam")
    ).toBe("2026-07-21");
    const ny = nextMorning("America/New_York", instant);
    expect(
      ymdInZone(new Date(ny.getTime() + 10 * 60_000), "America/New_York")
    ).toBe("2026-07-20");
  });
});
