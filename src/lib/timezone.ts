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
 * Everything here takes the zone as an argument. Callers get it from
 * `getUserTimezone`, which reads the athlete's stored zone and falls back to
 * the server's. Nothing below reads the process's zone implicitly, with one
 * documented exception: `activityLocalYmd` (see there).
 *
 * docs/TIMEZONES.md has the history and what is left.
 */

/** The zone the server process runs in (its TZ), as an IANA name. */
export function serverTimezone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

/** Whether `timeZone` is an IANA zone this runtime can compute with. */
export function isValidTimezone(timeZone: unknown): timeZone is string {
  if (typeof timeZone !== "string" || timeZone.length === 0) return false;
  try {
    new Intl.DateTimeFormat("en-CA", { timeZone });
    return true;
  } catch {
    return false;
  }
}

// A request asks for the same athlete's zone many times and the scheduler asks
// every tick, so the stored value is remembered briefly. `setUserTimezone`
// clears its own entry; another process sees a change within the TTL.
const ZONE_TTL_MS = 60_000;
const zoneCache = new Map<string, { zone: string | null; at: number }>();

/**
 * The zone to use for this athlete: the one stored on their user row
 * (`users.timezone`), or the server's when none is stored or the stored name
 * is not a zone this runtime knows. Never throws: a failed lookup answers the
 * server's zone, which is what every caller did before zones were stored.
 */
export async function getUserTimezone(userId: string): Promise<string> {
  const hit = zoneCache.get(userId);
  if (hit && Date.now() - hit.at < ZONE_TTL_MS) {
    return hit.zone ?? serverTimezone();
  }
  let zone: string | null = null;
  try {
    const { db, schema } = await import("@/lib/db");
    const { eq } = await import("drizzle-orm");
    const row = await db.query.users.findFirst({
      where: eq(schema.users.id, userId),
      columns: { timezone: true },
    });
    zone = isValidTimezone(row?.timezone) ? row.timezone : null;
  } catch {
    return serverTimezone();
  }
  zoneCache.set(userId, { zone, at: Date.now() });
  return zone ?? serverTimezone();
}

/**
 * Store the athlete's zone, or clear it with null (back to the server's).
 * Answers false, and stores nothing, for a name that is not a zone.
 */
export async function setUserTimezone(
  userId: string,
  timeZone: string | null
): Promise<boolean> {
  if (timeZone !== null && !isValidTimezone(timeZone)) return false;
  const { db, schema } = await import("@/lib/db");
  const { eq } = await import("drizzle-orm");
  await db
    .update(schema.users)
    .set({ timezone: timeZone, updatedAt: new Date() })
    .where(eq(schema.users.id, userId));
  zoneCache.delete(userId);
  return true;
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

const clockFormatters = new Map<string, Intl.DateTimeFormat>();

function clockFormatterFor(timeZone: string): Intl.DateTimeFormat {
  let f = clockFormatters.get(timeZone);
  if (!f) {
    // en-CA with hourCycle h23 gives 00–23; parts are read by type below.
    f = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      hourCycle: "h23",
      hour: "2-digit",
      minute: "2-digit",
    });
    clockFormatters.set(timeZone, f);
  }
  return f;
}

/** Minutes since local midnight (0–1439) that `instant` reads in `timeZone`. */
export function minuteOfDayInZone(instant: Date, timeZone: string): number {
  const parts = clockFormatterFor(timeZone).formatToParts(instant);
  const get = (type: string) =>
    Number(parts.find((p) => p.type === type)!.value);
  return get("hour") * 60 + get("minute");
}

/** The hour (0–23) that `instant` reads on a wall clock in `timeZone`. */
export function hourInZone(instant: Date, timeZone: string): number {
  return Math.floor(minuteOfDayInZone(instant, timeZone) / 60);
}

/** Day of the week of a day string: 0 is Sunday, as `Date#getDay`. No clock. */
export function weekdayOfYmd(ymd: string): number {
  return new Date(`${ymd}T00:00:00Z`).getUTCDay();
}

/** The Monday on or before a day string. No clock. */
export function mondayOfYmd(ymd: string): string {
  return shiftYmd(ymd, -((weekdayOfYmd(ymd) + 6) % 7));
}

const partsFormatters = new Map<string, Intl.DateTimeFormat>();

/** What a wall clock in `timeZone` reads at `instant`, as if it were UTC. */
function wallClockAsUtc(instant: Date, timeZone: string): number {
  let f = partsFormatters.get(timeZone);
  if (!f) {
    f = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    partsFormatters.set(timeZone, f);
  }
  const parts = f.formatToParts(instant);
  const get = (type: string) =>
    Number(parts.find((p) => p.type === type)!.value);
  return Date.UTC(
    get("year"),
    get("month") - 1,
    get("day"),
    get("hour"),
    get("minute"),
    get("second")
  );
}

/**
 * The instant at which a wall clock in `timeZone` reads `minuteOfDay` on the
 * day `ymd`. The inverse of `ymdInZone` + `minuteOfDayInZone`.
 *
 * A time that a clock change skips (02:30 on the spring-forward night)
 * resolves to the instant that much after the last valid moment; one that
 * occurs twice resolves to its first occurrence.
 */
export function instantInZone(
  ymd: string,
  minuteOfDay: number,
  timeZone: string
): Date {
  const wanted = Date.parse(`${ymd}T00:00:00Z`) + minuteOfDay * 60_000;
  // Start from the guess that the zone is UTC, then correct by the offset the
  // zone actually has there. The second pass settles a guess that landed on
  // the other side of a clock change.
  let guess = wanted;
  for (let i = 0; i < 2; i++) {
    const offset = wallClockAsUtc(new Date(guess), timeZone) - guess;
    guess = wanted - offset;
  }
  return new Date(guess);
}

/** Local midnight at the start of the day `ymd` in `timeZone`. */
export function startOfDayInZone(ymd: string, timeZone: string): Date {
  return instantInZone(ymd, 0, timeZone);
}

/** The first day of the month `months` after the month `ymd` is in. */
export function firstOfMonthYmd(ymd: string, months = 0): string {
  const d = new Date(`${ymd.slice(0, 7)}-01T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + months);
  return d.toISOString().slice(0, 10);
}

/**
 * The calendar day an activity belongs to for its athlete.
 *
 * `startDateLocal` is NOT an instant. It is the athlete's wall clock at the
 * start, as the provider reported it, parsed as if it were the SERVER's local
 * time (see docs/specs/2026-07-23-activity-timezone-fix-design.md). It must
 * therefore always be read back in the server's zone, whatever zone the
 * athlete is in. Only the fallback, the true instant `startDate`, is read in
 * the athlete's zone.
 */
export function activityLocalYmd(
  activity: { startDate: Date; startDateLocal?: Date | null },
  timeZone: string = serverTimezone()
): string {
  return activity.startDateLocal != null
    ? ymdInZone(activity.startDateLocal, serverTimezone())
    : ymdInZone(activity.startDate, timeZone);
}

/** Minutes since local midnight at which an activity started. Same rule. */
export function activityLocalMinuteOfDay(
  activity: { startDate: Date; startDateLocal?: Date | null },
  timeZone: string = serverTimezone()
): number {
  return activity.startDateLocal != null
    ? minuteOfDayInZone(activity.startDateLocal, serverTimezone())
    : minuteOfDayInZone(activity.startDate, timeZone);
}
