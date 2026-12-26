/**
 * The languages the interface can speak. English and Dutch.
 *
 * This file is the whole of what "a locale" means to the app: its short code,
 * the BCP 47 tag `Intl` is given for it, and the cookie that carries the
 * athlete's choice. Everything that formats a date, a time or a number takes
 * a `Locale` from here rather than naming a tag of its own — before this,
 * nineteen call sites hard-coded "en-US" and about fourteen passed `undefined`,
 * which is the SERVER's locale on the server and the BROWSER's in the browser,
 * so one screen could show two notations (and a client component could
 * hydrate to a different string than the server sent).
 */
export const LOCALES = ["en", "nl"] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "en";

/** Holds the athlete's explicit choice. Absent means DEFAULT_LOCALE. */
export const LOCALE_COOKIE = "recover_locale";

/**
 * English stays en-US — "Dec 26", month first — because that is what every
 * English screen already showed. What changes is the CLOCK: datetime.ts asks
 * for a 24-hour cycle in both languages, which is what the app's own fixed
 * formats always assumed (sessions are planned as "18:00–19:35", the sleep
 * vital reads "7:31"). The "01:18 PM" and "12 AM" en-US produced by default
 * were the outliers.
 */
const INTL_TAG: Record<Locale, string> = { en: "en-US", nl: "nl-NL" };

export function intlTag(locale: Locale): string {
  return INTL_TAG[locale];
}

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && LOCALES.some((l) => l === value);
}

/** Anything that is not a known locale resolves to the default. */
export function toLocale(value: unknown): Locale {
  return isLocale(value) ? value : DEFAULT_LOCALE;
}
