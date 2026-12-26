import { formatNumber } from "@/lib/i18n/datetime";
import { DEFAULT_LOCALE, type Locale } from "@/lib/i18n/locale";

export function formatDuration(seconds: number | null): string {
  if (seconds == null) return "—";
  const h = Math.floor(seconds / 3600);
  const m = Math.round((seconds % 3600) / 60);
  return h > 0 ? `${h}h ${m.toString().padStart(2, "0")}m` : `${m}m`;
}

export function formatKm(
  meters: number | null,
  locale: Locale = DEFAULT_LOCALE
): string {
  if (meters == null) return "—";
  return `${formatNumber(meters / 1000, locale, {
    maximumFractionDigits: 1,
  })} km`;
}

// Dates live in src/lib/i18n/datetime.ts, with every other notation the
// interface shows. Re-exported so the many existing importers of this module
// keep working; new code should import from there.
export { formatDay, formatDayRange } from "@/lib/i18n/datetime";

export function formatSleepHours(
  secs: number | null,
  locale: Locale = DEFAULT_LOCALE
): string {
  if (secs == null) return "—";
  return `${formatNumber(secs / 3600, locale, { maximumFractionDigits: 1 })}h`;
}
