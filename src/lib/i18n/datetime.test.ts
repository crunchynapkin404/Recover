import { describe, expect, it } from "vitest";
import {
  formatDate,
  formatDateTime,
  formatDateTimeFull,
  formatDay,
  formatDayRange,
  formatMonth,
  formatMonthYear,
  formatNumber,
  formatTime,
  formatWeekday,
  formatWeekdayDay,
} from "./datetime";
import { isLocale, toLocale } from "./locale";

// Dutch month and weekday abbreviations come out of ICU with or without a
// trailing full stop depending on its version ("26 dec" / "26 dec."), so the
// Dutch expectations drop it rather than pin one ICU release.
const nl = (s: string) => s.replace(/\./g, "");

const DAY = "2026-12-26"; // a Saturday
const STAMP = new Date(2026, 11, 26, 13, 18);

describe("datetime: one notation per locale", () => {
  it("formats a day", () => {
    expect(formatDay(DAY)).toBe("Dec 26");
    expect(nl(formatDay(DAY, "nl"))).toBe("26 dec");
  });

  it("reads a YYYY-MM-DD string as that calendar day, not UTC midnight", () => {
    expect(formatDay("2026-01-01")).toBe("Jan 1");
    expect(formatDay(new Date(2026, 0, 1))).toBe("Jan 1");
  });

  it("formats a date with its year", () => {
    expect(formatDate(DAY)).toBe("Dec 26, 2026");
    expect(nl(formatDate(DAY, "nl"))).toBe("26 dec 2026");
  });

  it("formats weekday and day", () => {
    expect(formatWeekdayDay(DAY)).toBe("Sat, Dec 26");
    expect(nl(formatWeekdayDay(DAY, "nl"))).toBe("za 26 dec");
    expect(formatWeekday(DAY)).toBe("Sat");
    expect(nl(formatWeekday(DAY, "nl"))).toBe("za");
  });

  it("formats months", () => {
    expect(formatMonth(DAY)).toBe("Dec");
    expect(nl(formatMonth(DAY, "nl"))).toBe("dec");
    expect(formatMonthYear(DAY)).toBe("December 2026");
    expect(formatMonthYear(DAY, "nl")).toBe("december 2026");
  });

  it("uses a 24-hour clock in both languages", () => {
    expect(formatTime(STAMP)).toBe("13:18");
    expect(formatTime(STAMP, "nl")).toBe("13:18");
    expect(formatTime(new Date(2026, 11, 26, 0, 5))).toBe("00:05");
    expect(formatTime(new Date(2026, 11, 26, 9, 0), "nl")).toBe("09:00");
  });

  it("formats a timestamp", () => {
    expect(formatDateTime(STAMP)).toBe("Dec 26, 13:18");
    expect(nl(formatDateTime(STAMP, "nl"))).toBe("26 dec 13:18");
    expect(formatDateTimeFull(STAMP)).toBe("Dec 26, 2026, 13:18");
    expect(nl(formatDateTimeFull(STAMP, "nl"))).toBe("26 dec 2026 13:18");
  });

  it("names the month once in a span inside one month", () => {
    expect(formatDayRange("2026-12-21", "2026-12-27")).toBe("Dec 21–27");
    expect(nl(formatDayRange("2026-12-21", "2026-12-27", "nl"))).toBe(
      "21–27 dec"
    );
  });

  it("names both months in a span that crosses one", () => {
    expect(formatDayRange("2026-09-29", "2026-10-05")).toBe("Sep 29 – Oct 5");
    expect(nl(formatDayRange("2026-09-29", "2026-10-05", "nl"))).toBe(
      "29 sep – 5 okt"
    );
  });

  it("groups and separates numbers per locale", () => {
    expect(formatNumber(1640)).toBe("1,640");
    expect(formatNumber(1640, "nl")).toBe("1.640");
    expect(formatNumber(7.5, "nl", { maximumFractionDigits: 1 })).toBe("7,5");
  });
});

describe("locale", () => {
  it("accepts the two supported locales and nothing else", () => {
    expect(isLocale("en")).toBe(true);
    expect(isLocale("nl")).toBe(true);
    expect(isLocale("de")).toBe(false);
    expect(isLocale(undefined)).toBe(false);
  });

  it("falls back to English for anything unknown", () => {
    expect(toLocale("nl")).toBe("nl");
    expect(toLocale("fr")).toBe("en");
    expect(toLocale(undefined)).toBe("en");
  });
});
