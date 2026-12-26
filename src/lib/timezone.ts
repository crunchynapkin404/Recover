/**
 * Which calendar day it is, decided in one place.
 *
 * Recover stores days as `YYYY-MM-DD` strings in the athlete's own calendar,
 * and most of the engine derives "today" from the server's LOCAL clock (the
 * container's TZ — see docker-compose.yml). A second idiom had grown beside
 * it: `new Date().toISOString().slice(0, 10)`, which is the UTC date. The two
 * agree most of the day and disagree between local midnight and the UTC
 * offset — 00:00 to 02:00 in a Dutch summer — when the coach and the MCP
 * tools were told it was still yesterday while the dashboard had moved on.
 * A `daysAgo` built from local `setDate` and UTC formatting has the same
 * fault at the other end of its window.
 *
 * Everything here takes the zone as an argument. Today every caller passes
 * the server's zone, through `getUserTimezone`; that function is the one seam
 * a per-user timezone goes behind. It is deliberately the ONLY thing that
 * would change: nothing below reads the process's zone implicitly.
 *
 * NOT YET PER-USER, and that is stated rather than implied. The engine still
 * reads local getters (`getDay()`, `getHours()`, `setDate()`) in some eighty
 * files. Storing a zone per user before those go through this module would
 * show one athlete two different "todays". docs/TIMEZONES.md has the order.
 */

/** The zone the server process runs in (its TZ), as an IANA name. */
export function serverTimezone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

/**
 * The zone to use for this athlete. One zone for everyone today — the
 * server's. Async and keyed by user so that callers do not change when it
 * starts reading a stored preference.
 */
export async function getUserTimezone(_userId: string): Promise<string> {
  return serverTimezone();
}

const formatters = new Map<string, Intl.DateTimeFormat>();

function formatterFor(timeZone: string): Intl.DateTimeFormat {
  let f = formatters.get(timeZone);
  if (!f) {
    // en-CA formats as YYYY-MM-DD; parts are read by type below regardless,
    // so the result does not depend on that.
    f = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
    formatters.set(timeZone, f);
  }
  return f;
}

/** The calendar day (`YYYY-MM-DD`) that `instant` falls on in `timeZone`. */
export function ymdInZone(instant: Date, timeZone: string): string {
  const parts = formatterFor(timeZone).formatToParts(instant);
  const get = (type: string) => parts.find((p) => p.type === type)!.value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/** Today's calendar day in `timeZone`. */
export function todayYmd(timeZone: string, now: Date = new Date()): string {
  return ymdInZone(now, timeZone);
}

/** Calendar arithmetic on a day string; never touches a clock or a zone. */
export function shiftYmd(ymd: string, days: number): string {
  const d = new Date(`${ymd}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** The calendar day `n` days before today in `timeZone`. */
export function daysAgoYmd(
  n: number,
  timeZone: string,
  now: Date = new Date()
): string {
  return shiftYmd(todayYmd(timeZone, now), -n);
}
