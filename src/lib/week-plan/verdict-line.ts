import type { DaySlot } from "./types";
import type { Band } from "@/lib/readiness";
import { weekdayIndex } from "@/lib/weekdays";
import { messagesFor } from "@/lib/i18n/messages";
import type { Messages } from "@/lib/i18n/messages/en";
import type { Locale } from "@/lib/i18n/locale";

type VerdictText = Messages["train"]["verdict"];

/**
 * The verdict headline above Week's readiness chip — the one sentence that
 * turns "54 · amber" into something an athlete reads without translating it
 * themselves.
 *
 * This is generated prose about the athlete's state, which this codebase
 * treats as the most dangerous kind of copy it carries: every branch below
 * says only what the engine can support, never more. In particular:
 *
 * - `band === "calibrating"` means readiness could not be computed at all
 *   (see readiness.ts's own comment). The sentence then describes the
 *   SESSION only — never the athlete's body, never a stand-in claim like
 *   "you're ready for it" dressed down.
 * - `amber` and `red` are stated as plain facts, not encouragement. Neither
 *   pretends the athlete is "ready" — that phrase is reserved for green.
 * - AN EMPTY DAY (`workouts.length === 0`, not a race) IS NOT ONE STORY.
 *   `types.ts`'s own `restIntent` doc explains why `status: "rest"` cannot
 *   be trusted alone: `materializeWeek` starts every day there before
 *   placing anything, and both the drop rung and `moveWorkout`
 *   (service.ts) stamp a day back to `"rest"` when its last session
 *   leaves — none of those are the plan asking for rest. Three different
 *   claims, three different sentences (see `sessionBase`):
 *     - `status === "missed"`: a planned session did not happen. Says
 *       exactly that — never "rest" (the athlete didn't choose this) and
 *       never "nothing happened" (Recover tracks `unplannedLoad`
 *       precisely because a missed plan and an idle day are not the same
 *       fact).
 *     - `restIntent != null`: the ONLY marker for a day the engine
 *       deliberately left empty (`types.ts:44-64`). Only this earns
 *       "that's the plan".
 *     - everything else empty (dropped, moved off, or simply never
 *       filled): the weaker, true statement — nothing is planned, with no
 *       claim that this was a choice.
 * - A race day is likewise never mistaken for a rest day: materializeWeek
 *   always clears `workouts` on a race day (see materialize.ts), so
 *   `workouts.length === 0` alone cannot tell "nothing planned" apart from
 *   "the plan is a race today" — `status` is what tells them apart. Checked
 *   FIRST in `sessionBase`, ahead of the workouts check, so that is a
 *   structural guarantee rather than an accident this file happens to rely
 *   on staying true.
 * - THE READINESS CLAUSE IS A CLAIM ABOUT THE ATHLETE'S BODY RIGHT NOW, so
 *   it only ever attaches when the open day (Task 4's `?day=`, which is
 *   usually NOT today — that's the whole point of the day strip) IS today,
 *   AND the figure being quoted is itself today's. `readiness`/`band` are
 *   read off `readinessMetric` (page.tsx), which falls back up to 7 days
 *   looking for a non-null readiness — the same staleness gap Today's hero
 *   covers by NAMING the reading's date ("From Monday · Strong", see
 *   today-hero.tsx's `readingAge`), which Week's chip has no marker for.
 *   Today used to key that on time of day instead, which marked a fresh
 *   reading stale at 18:00 and left a three-week-old one unmarked at 07:00;
 *   the date is the fact, and the clock was only ever a proxy for it. Off-today, or on a stale figure, the sentence describes
 *   only the session — the same shape the calibrating case already used,
 *   extended to a second reason a claim isn't safe to make.
 * - TENSE IS DERIVED FROM THE DATE, NOT THE STATUS (I3 fix, final
 *   whole-branch review). A past day is described in the past tense
 *   ("Monday was your long one") whether or not the daily adaptation has
 *   gotten around to stamping it: `adapt-day.ts`'s `handleMissedYesterday`
 *   only ever looks at yesterday, so a day three days gone can still carry
 *   `status: "planned"` forever, and a past RACE day keeps `status: "race"`
 *   forever too — nothing ever re-stamps a race day after the fact. Both
 *   read in the past tense off the date, not off a status that was never
 *   going to change. A `missed` day needs no separate tense flag: "was
 *   missed" is already the only tense a session that didn't happen can
 *   honestly take.
 *
 * Deliberately does NOT call `dayShape` (day-shape.ts): that function's
 * `rest` flag is just `workouts.length === 0` restated, and its `hard` flag
 * conflates threshold+vo2max into one boolean with no session identity left
 * to name — neither is a fit for prose that has to say WHICH session this
 * is. This reads `openDay.workouts` directly instead, the same source
 * `dayShape` itself reads from.
 */

/**
 * One session's name in prose, keyed by the engine's own taxonomy
 * (`purpose`) rather than the display string `type` — day-shape.ts's own
 * HARD_PURPOSES comment is the precedent: match the taxonomy the engine
 * reasons in, not a human-readable label that is free to reword.
 */

/**
 * The sentence's subject and session description — no readiness claim
 * lives here at all (see `readinessClaim` for that).
 *
 * `isToday` only changes the DELIBERATE-REST branch's subject word.
 * `isPast` only changes the RACE and SESSION branches' verb (was/is,
 * had/has) — neither ever changes which branch fires.
 */
function sessionBase(
  t: VerdictText,
  weekday: string,
  day: DaySlot,
  isToday: boolean,
  isPast: boolean
): string {
  if (day.status === "race") return t.race(weekday, isPast);
  if (day.workouts.length > 0) {
    if (day.workouts.length === 1) {
      const session = t.sessions[day.workouts[0].purpose] ?? t.aSession;
      return t.single(weekday, isPast, session);
    }
    return t.several(weekday, isPast, day.workouts.length);
  }
  if (day.status === "missed") return t.missed(weekday);
  if (day.restIntent != null) {
    return isToday ? t.restToday : t.restDay(weekday);
  }
  return isToday ? t.nothingToday : t.nothingFor(weekday);
}

function readinessClaim(
  t: VerdictText,
  band: Band,
  readiness: number | null,
  isCurrent: boolean
): string | null {
  if (!isCurrent) return null;
  switch (band) {
    case "calibrating":
      return null;
    case "green":
    case "amber":
    case "red":
      return readiness == null ? null : t.claims[band];
  }
}

export function verdictLine(input: {
  openDay: DaySlot;
  band: Band;
  readiness: number | null;
  /** Local Ymd (page.tsx's `todayYmd`) — the open day is only "today" when it matches this. */
  todayYmd: string;
  /**
   * The date `band`/`readiness` actually describe — `readinessMetric`'s own
   * `.date` (page.tsx), or `null` when there is no metric row at all. May
   * be up to 7 days behind `todayYmd`; see the module comment.
   */
  readinessDate: string | null;
  /** The interface language; English when omitted (the coach and MCP read English). */
  locale?: Locale;
}): { text: string; emphasis: string | null } | null {
  const { openDay, band, readiness, todayYmd, readinessDate } = input;
  const all = messagesFor(input.locale);
  const t = all.train.verdict;
  const weekday = all.weekdays.names[weekdayIndex(openDay.date)];
  const isToday = openDay.date === todayYmd;
  // I3, final whole-branch review: date-derived, not status-derived. A
  // past RACE day keeps `status: "race"` forever (nothing ever re-stamps
  // it), and adapt-day.ts's `handleMissedYesterday` only ever looks at
  // yesterday — a day three days gone can still read `status: "planned"`.
  // Both `openDay.date` and `todayYmd` are YYYY-MM-DD, so a plain string
  // comparison is already a correct chronological one.
  const isPast =
    openDay.date < todayYmd ||
    openDay.status === "completed" ||
    openDay.status === "missed";
  // No session to pace, whatever the reason (missed, deliberately rested,
  // or simply empty) — `sessionBase` tells the three apart in the text;
  // none of them earns a claim about the athlete's body.
  const isEmptyDay = openDay.status !== "race" && openDay.workouts.length === 0;
  // `!isPast` here (not just `isToday`) is what keeps a readiness claim off
  // a day already marked "completed" today (mark-done-button.tsx →
  // markDayDone → service.ts stamps this same-day, before `isPast`'s own
  // date check would ever flip): "you're ready for it" is a claim about a
  // session still ahead, and one the athlete has already finished is not
  // that, whatever the clock says. `isPast` already carries the
  // completed/missed union above, so this reuses it rather than
  // re-deriving the same status check a second time.
  const isCurrent = isToday && !isPast && readinessDate === todayYmd;

  // Dutch weekday names are lower case; the sentence still starts with a
  // capital. A no-op in English, where every template already does.
  const sentence = sessionBase(t, weekday, openDay, isToday, isPast);
  const base = sentence.charAt(0).toUpperCase() + sentence.slice(1);
  const claim = isEmptyDay
    ? null
    : readinessClaim(t, band, readiness, isCurrent);

  return {
    text: claim ? `${base} — ${claim}.` : `${base}.`,
    emphasis: claim,
  };
}
