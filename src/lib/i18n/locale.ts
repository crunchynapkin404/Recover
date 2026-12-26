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

/**
 * The best supported locale for an Accept-Language header, for an athlete
 * who has not chosen a language yet.
 *
 * Entries are taken in order of their q-value (a missing q is 1), and the
 * first whose primary subtag is a supported locale wins: "nl-BE" is Dutch,
 * "en-GB" is English. A header that names no supported language, or no
 * header at all, falls back to the default.
 */
export function localeFromAcceptLanguage(
  header: string | null | undefined
): Locale {
  if (!header) return DEFAULT_LOCALE;
  const ranked = header
    .split(",")
    .map((part, index) => {
      const [tag, ...params] = part.trim().split(";");
      const q = params.map((p) => p.trim()).find((p) => p.startsWith("q="));
      const weight = q ? Number(q.slice(2)) : 1;
      return {
        primary: tag.trim().toLowerCase().split("-")[0],
        weight: Number.isFinite(weight) ? weight : 0,
        index,
      };
    })
    .filter((e) => e.weight > 0)
    .sort((a, b) => b.weight - a.weight || a.index - b.index);
  for (const entry of ranked) {
    if (isLocale(entry.primary)) return entry.primary;
  }
  return DEFAULT_LOCALE;
}
