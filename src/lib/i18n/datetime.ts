import { DEFAULT_LOCALE, intlTag, type Locale } from "./locale";

/**
 * Every date, time and number the interface SHOWS goes through this file.
 *
 * It decides notation only. Which day "today" is, and in which time zone a
 * timestamp is read, are decided elsewhere and arrive here as a `Date` or a
 * `YYYY-MM-DD` string. Each function takes the locale last, defaulting to
 * English, so a caller that has not been given one yet still renders exactly
 * what it did before.
 *
 * NO RAW ISO DATES IN THE INTERFACE. "2026-12-26" is a storage format; a
 * person reads "Dec 26, 2026" or "26 dec 2026". `formatDate` is the function
 * for a date whose year matters (a race, a plan's start), `formatDay` for one
 * inside the current season.
 */

type DateInput = Date | string;

/** A `YYYY-MM-DD` string is a calendar day: local midnight, never UTC. */
function asDate(value: DateInput): Date {
  if (typeof value !== "string") return value;
  return /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? new Date(`${value}T00:00:00`)
    : new Date(value);
}

const cache = new Map<string, Intl.DateTimeFormat>();

function dtf(
  locale: Locale,
  options: Intl.DateTimeFormatOptions
): Intl.DateTimeFormat {
  const key = `${locale}|${JSON.stringify(options)}`;
  let f = cache.get(key);
  if (!f) {
    f = new Intl.DateTimeFormat(intlTag(locale), options);
    cache.set(key, f);
  }
  return f;
}

/** "Dec 26" · "26 dec" */
export function formatDay(
  value: DateInput,
  locale: Locale = DEFAULT_LOCALE
): string {
  return dtf(locale, { month: "short", day: "numeric" }).format(asDate(value));
}

/** "Dec 26, 2026" · "26 dec 2026" — a date whose year matters. */
export function formatDate(
  value: DateInput,
  locale: Locale = DEFAULT_LOCALE
): string {
  return dtf(locale, {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(asDate(value));
}

/** "Sat, Dec 26" · "za 26 dec" */
export function formatWeekdayDay(
  value: DateInput,
  locale: Locale = DEFAULT_LOCALE
): string {
  return dtf(locale, {
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(asDate(value));
}

/** "Sat" · "za" */
export function formatWeekday(
  value: DateInput,
  locale: Locale = DEFAULT_LOCALE
): string {
  return dtf(locale, { weekday: "short" }).format(asDate(value));
}

/** "Dec" · "dec" */
export function formatMonth(
  value: DateInput,
  locale: Locale = DEFAULT_LOCALE
): string {
  return dtf(locale, { month: "short" }).format(asDate(value));
}

/** "December 2026" · "december 2026" */
export function formatMonthYear(
  value: DateInput,
  locale: Locale = DEFAULT_LOCALE
): string {
  return dtf(locale, { month: "long", year: "numeric" }).format(asDate(value));
}

/**
 * "13:18" in both languages — a 24-hour clock, always two-digit.
 *
 * `timeZone` is for an instant shown by a server component, which otherwise
 * reads the server's clock: pass the athlete's zone. A client component can
 * leave it out and show the reader's own.
 */
export function formatTime(
  value: DateInput,
  locale: Locale = DEFAULT_LOCALE,
  timeZone?: string
): string {
  return dtf(locale, {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    ...(timeZone ? { timeZone } : {}),
  }).format(asDate(value));
}

/** "Dec 26, 13:18" · "26 dec 13:18" */
export function formatDateTime(
  value: DateInput,
  locale: Locale = DEFAULT_LOCALE,
  timeZone?: string
): string {
  const d = asDate(value);
  const sep = locale === "en" ? ", " : " ";
  const day = timeZone
    ? dtf(locale, { month: "short", day: "numeric", timeZone }).format(d)
    : formatDay(d, locale);
  return `${day}${sep}${formatTime(d, locale, timeZone)}`;
}

/** "Dec 26, 2026, 13:18" · "26 dec 2026 13:18" — when the year matters too. */
export function formatDateTimeFull(
  value: DateInput,
  locale: Locale = DEFAULT_LOCALE
): string {
  const d = asDate(value);
  const sep = locale === "en" ? ", " : " ";
  return `${formatDate(d, locale)}${sep}${formatTime(d, locale)}`;
}

/**
 * An inclusive day span, saying the month once when it does not change:
 * "Dec 21–27" · "21–27 dec", and "Sep 29 – Oct 5" · "29 sep – 5 okt" when it
 * does. Built from formatDay's own parts so a span and a single day cannot
 * drift apart, and so the day-before-month order of Dutch is respected rather
 * than assumed away.
 */
export function formatDayRange(
  start: DateInput,
  end: DateInput,
  locale: Locale = DEFAULT_LOCALE
): string {
  const s = asDate(start);
  const e = asDate(end);
  const sameMonth =
    s.getMonth() === e.getMonth() && s.getFullYear() === e.getFullYear();
  if (!sameMonth) {
    return `${formatDay(s, locale)} \u2013 ${formatDay(e, locale)}`;
  }
  const parts = dtf(locale, { month: "short", day: "numeric" }).formatToParts(
    s
  );
  const monthFirst =
    parts.findIndex((p) => p.type === "month") <
    parts.findIndex((p) => p.type === "day");
  const days = `${s.getDate()}\u2013${e.getDate()}`;
  const month = formatMonth(s, locale);
  return monthFirst ? `${month} ${days}` : `${days} ${month}`;
}

/** "1,640" · "1.640" */
export function formatNumber(
  value: number,
  locale: Locale = DEFAULT_LOCALE,
  options?: Intl.NumberFormatOptions
): string {
  return new Intl.NumberFormat(intlTag(locale), options).format(value);
}
