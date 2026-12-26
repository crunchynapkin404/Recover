import { describe, expect, it } from "vitest";
import {
  daysAgoYmd,
  getUserTimezone,
  serverTimezone,
  shiftYmd,
  todayYmd,
  ymdInZone,
  hourInZone,
  minuteOfDayInZone,
  weekdayOfYmd,
  mondayOfYmd,
} from "./timezone";

describe("ymdInZone", () => {
  // 22:30 UTC on 30 June is already 1 July in Amsterdam (UTC+2) and still
  // 30 June in New York — the window in which the UTC date is the wrong day.
  const instant = new Date("2026-06-30T22:30:00Z");

  it("gives the day in the zone asked for, not the UTC day", () => {
    expect(ymdInZone(instant, "Europe/Amsterdam")).toBe("2026-07-01");
    expect(ymdInZone(instant, "UTC")).toBe("2026-06-30");
    expect(ymdInZone(instant, "America/New_York")).toBe("2026-06-30");
    expect(ymdInZone(instant, "Pacific/Auckland")).toBe("2026-07-01");
  });

  it("differs from toISOString in exactly that window", () => {
    expect(instant.toISOString().slice(0, 10)).toBe("2026-06-30");
    expect(ymdInZone(instant, "Europe/Amsterdam")).not.toBe(
      instant.toISOString().slice(0, 10)
    );
  });

  it("follows daylight saving", () => {
    // 23:30 UTC: winter is UTC+1 (00:30 next day), summer UTC+2 (01:30).
    expect(
      ymdInZone(new Date("2026-01-15T23:30:00Z"), "Europe/Amsterdam")
    ).toBe("2026-01-16");
    // 22:30 UTC in winter is 23:30 — still the same day.
    expect(
      ymdInZone(new Date("2026-01-15T22:30:00Z"), "Europe/Amsterdam")
    ).toBe("2026-01-15");
  });

  it("zero-pads and crosses a year boundary", () => {
    expect(
      ymdInZone(new Date("2026-12-31T23:30:00Z"), "Europe/Amsterdam")
    ).toBe("2027-01-01");
    expect(ymdInZone(new Date("2026-03-04T12:00:00Z"), "UTC")).toBe(
      "2026-03-04"
    );
  });
});

describe("todayYmd / daysAgoYmd", () => {
  const now = new Date("2026-06-30T22:30:00Z");

  it("takes its clock as an argument", () => {
    expect(todayYmd("Europe/Amsterdam", now)).toBe("2026-07-01");
  });

  it("counts back from the zone's today, not from the UTC day", () => {
    expect(daysAgoYmd(0, "Europe/Amsterdam", now)).toBe("2026-07-01");
    expect(daysAgoYmd(1, "Europe/Amsterdam", now)).toBe("2026-06-30");
    expect(daysAgoYmd(7, "Europe/Amsterdam", now)).toBe("2026-06-24");
    expect(daysAgoYmd(7, "UTC", now)).toBe("2026-06-23");
  });
});

describe("shiftYmd", () => {
  it("is plain calendar arithmetic", () => {
    expect(shiftYmd("2026-03-01", -1)).toBe("2026-02-28");
    expect(shiftYmd("2028-03-01", -1)).toBe("2028-02-29");
    expect(shiftYmd("2026-12-31", 1)).toBe("2027-01-01");
    expect(shiftYmd("2026-03-29", 1)).toBe("2026-03-30"); // DST change day
    expect(shiftYmd("2026-06-15", 0)).toBe("2026-06-15");
  });
});

describe("the seam", () => {
  it("answers the server's zone for every user today", async () => {
    expect(serverTimezone()).toMatch(/\w/);
    expect(await getUserTimezone("anyone")).toBe(serverTimezone());
  });

  it("agrees with the local getters the rest of the engine uses", () => {
    const now = new Date();
    const local = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    expect(todayYmd(serverTimezone(), now)).toBe(local);
  });
});

describe("the wall clock in a zone", () => {
  const instant = new Date("2026-12-26T23:30:00Z");

  it("reads the hour and minute where the athlete is", () => {
    expect(hourInZone(instant, "UTC")).toBe(23);
    expect(hourInZone(instant, "Europe/Amsterdam")).toBe(0);
    expect(minuteOfDayInZone(instant, "Europe/Amsterdam")).toBe(30);
    expect(minuteOfDayInZone(instant, "America/New_York")).toBe(18 * 60 + 30);
    expect(minuteOfDayInZone(instant, "Asia/Kolkata")).toBe(5 * 60);
  });

  it("calls midnight 0, never 24", () => {
    const midnight = new Date("2026-06-15T00:00:00Z");
    expect(hourInZone(midnight, "UTC")).toBe(0);
    expect(minuteOfDayInZone(midnight, "UTC")).toBe(0);
  });

  it("agrees with the local getters the rest of the engine uses", () => {
    const now = new Date();
    expect(minuteOfDayInZone(now, serverTimezone())).toBe(
      now.getHours() * 60 + now.getMinutes()
    );
  });
});

describe("weekdays of a day string", () => {
  it("numbers them as Date#getDay does", () => {
    expect(weekdayOfYmd("2026-12-27")).toBe(0); // Sunday
    expect(weekdayOfYmd("2026-12-21")).toBe(1); // Monday
    expect(weekdayOfYmd("2026-12-26")).toBe(6); // Saturday
  });

  it("finds the Monday on or before a day", () => {
    expect(mondayOfYmd("2026-12-21")).toBe("2026-12-21");
    expect(mondayOfYmd("2026-12-26")).toBe("2026-12-21");
    expect(mondayOfYmd("2026-12-27")).toBe("2026-12-21");
    expect(mondayOfYmd("2027-01-01")).toBe("2026-12-28");
  });
});
