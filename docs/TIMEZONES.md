# Timezones

**Each athlete has a timezone.** It is the zone stored on their user row
(Settings ▸ App ▸ Timezone), or the server's when none is stored. The
container's `TZ` (set in `docker-compose.yml`) is therefore the default, not
the rule.

This page says what is in place and how it got there, so that new code keeps
one athlete on one "today".

## What is in place

`src/lib/timezone.ts` is the one place that decides which calendar day an
instant falls on. Every function there takes the zone as an argument; none
reads the process's zone implicitly.

| Function                    | Answers                                         |
| --------------------------- | ----------------------------------------------- |
| `getUserTimezone(userId)`   | The IANA zone for this athlete. The server's.   |
| `todayYmd(zone, now?)`      | Today as `YYYY-MM-DD` in that zone.             |
| `daysAgoYmd(n, zone, now?)` | The day `n` days before that.                   |
| `ymdInZone(instant, zone)`  | The day an instant falls on in that zone.       |
| `shiftYmd(ymd, days)`       | Calendar arithmetic on a day string. No clock.  |
| `hourInZone(instant, zone)` | The wall-clock hour of an instant in that zone. |
| `minuteOfDayInZone(...)`    | Minutes since local midnight, same arguments.   |
| `weekdayOfYmd(ymd)`         | Day of the week of a day string. No clock.      |
| `mondayOfYmd(ymd)`          | The Monday on or before a day string.           |
| `instantInZone(ymd, m, z)`  | The instant a clock there reads that time.      |
| `startOfDayInZone(ymd, z)`  | Local midnight of a day, as an instant.         |
| `firstOfMonthYmd(ymd, n?)`  | First day of a month, `n` months away.          |

`getUserTimezone` is the seam. It is async and keyed by user so that callers
do not change when it starts reading a stored preference.

Callers so far: the coach's system prompt and athlete snapshot, the MCP tools
that compute "today" or a look-back window, and the load recompute after a
threshold change. Those were the places using the **UTC** date
(`toISOString().slice(0, 10)`), which is yesterday between local midnight and
the UTC offset.

## Activities are the exception

`activities.start_date_local` is not an instant. It is the athlete's wall
clock at the start, as the provider reported it, parsed as the **server's**
local time (`docs/specs/2026-07-23-activity-timezone-fix-design.md`). Reading
its day or hour in the athlete's zone would shift it twice. So it is always
read back in the server's zone, and only the fallback `start_date`, a true
instant, is read in the athlete's zone.

`activityLocalYmd(activity, zone)` and `activityLocalMinuteOfDay(activity,
zone)` hold that rule. Use them instead of `startDateLocal ?? startDate`
followed by a getter. Changing the server's `TZ` after activities are stored
still moves every stored `start_date_local`; that was true before this module
and is why `TZ` should not be changed on a running instance.

## The rule for new code

Never read the process's clock for an athlete: no `getDay()`, `getHours()`,
`setHours()` on a `new Date()`, and no `toISOString().slice(0, 10)` for
"today". Ask `getUserTimezone(userId)` (`src/lib/user-timezone.ts`) and use the
helpers in `src/lib/timezone.ts`. A stored zone that only some code honours
would roll the dashboard over at one midnight and the plan at another.

Two things may still use an instant directly: a look-back window ("the last
42 days" as `now - 42 days`), and arithmetic on a day string through UTC,
which is clock-free.

## The order

This is the order the per-user zone was introduced in. All four steps are
done.

1. **Pure functions first.** Most engine functions already take `now: Date`.
   Give them the zone as well and replace local getters with helpers from
   `timezone.ts` (weekday, hour and minute in a zone belong there too). Each
   is a mechanical change with existing tests; run the clock sweep
   (`CLOCK_SHIFT_DAYS`, see `CONTRIBUTING.md`) and, additionally, the suite
   under a `TZ` far from UTC.
2. **The scheduler.** Its slots are per-process hours. Per-user slots mean
   asking "is it past 05:00 for this athlete" per job rather than once per
   tick. **Done:** the next sync, the 09:00 backstop, the daily decay
   refresh and the activity and wellness poll windows each ask the athlete's
   clock (`src/lib/sync/scheduler.ts`, `activity-poll.ts`,
   `wellness-refresh.ts`).
3. **Storage.** A nullable `timezone` column on `users` — additive, so an
   image rollback stays safe — read by `getUserTimezone`, falling back to the
   server's zone. **Done:** migration 0051; `getUserTimezone` (`src/lib/user-timezone.ts`, server-only) reads it
   (remembered for a minute per process), `setUserTimezone` writes it and
   refuses a name that is not a zone.
4. **The setting.** A card in Settings ▸ App: the server's zone, any zone
   by name, or the zone of the device in hand. **Done.** Not done: taking the
   browser's zone at sign-up.

Display is separate from all of this: formatting a stored instant for a
reader is the display layer's job and may use the reader's zone at any time.
