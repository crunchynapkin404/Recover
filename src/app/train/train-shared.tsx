import { phrase } from "@/lib/i18n/phrases";
import { messagesFor } from "@/lib/i18n/messages";
import { formatMonthYear } from "@/lib/i18n/datetime";
import type { Locale } from "@/lib/i18n/locale";
import { and, eq, inArray } from "drizzle-orm";

import { db, schema } from "@/lib/db";

import { TrainTabs } from "@/components/train/train-tabs";

import { type TrainHref, type TrainTab } from "@/lib/log-href";

import { type WeekIntake } from "@/components/train/availability-week-switcher";
import { blockMins } from "@/lib/availability/types";

import { resolveWeek } from "@/lib/availability/resolve";
import { availabilityVerdict } from "@/lib/week-plan/ctl-projection";

/** Seconds per km as m:ss/km. 285 -> "4:45/km". */
export function fmtPace(secPerKm: number): string {
  const m = Math.floor(secPerKm / 60);
  const sec = Math.round(secPerKm % 60);
  return `${m}:${String(sec).padStart(2, "0")}/km`;
}

export function daysAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}

export function monthLabelFor(ym: string, locale?: Locale): string {
  return formatMonthYear(`${ym}-01`, locale);
}

/** The activity's own sub-line: what the athlete said about it, or nothing. */
export function feedbackLine(
  a: {
    perceivedExertion: number | null;
    feel: string | null;
    debriefState: string | null;
  },
  locale?: Locale
): string | null {
  const parts: string[] = [];
  if (a.perceivedExertion != null) {
    parts.push(`RPE ${Math.round(a.perceivedExertion)}`);
  }
  if (a.feel) parts.push(`felt ${a.feel}`);
  if (parts.length > 0) return parts.join(" · ");
  return a.debriefState === "pending"
    ? phrase("debrief pending", locale)
    : null;
}

/**
 * Splits `verdict.emphasis` out of `verdict.text` so only that substring
 * renders in the accent colour. `emphasis` is always an exact substring of
 * `text` by verdict-line.ts's own contract — a plain `indexOf` is enough,
 * no markup to parse — but a failed lookup falls back to the plain string
 * rather than dropping the sentence.
 */
export function verdictNode(
  text: string,
  emphasis: string | null
): React.ReactNode {
  if (!emphasis) return text;
  const idx = text.indexOf(emphasis);
  if (idx === -1) return text;
  return (
    <>
      {text.slice(0, idx)}
      <span className="text-accent">{emphasis}</span>
      {text.slice(idx + emphasis.length)}
    </>
  );
}

/**
 * One week's worth of `IntakeForm` data — resolved blocks, which dates carry
 * an override, and the availability verdict. Shared by this week's and next
 * week's derivation (Task 5's fix pass) so the two never drift apart; only
 * `dates` and `effectiveTarget` differ between the two callers.
 */
export async function resolveWeekIntake(
  userId: string,
  dates: string[],
  verdictInput: {
    currentCtl: number | null;
    loadPerHour: number | null;
    historyDays: number;
    effectiveTarget: number;
  }
): Promise<Omit<WeekIntake, "weekStart">> {
  const resolvedMap = await resolveWeek(userId, dates);
  const overrides = await db.query.availabilityOverrides.findMany({
    where: and(
      eq(schema.availabilityOverrides.userId, userId),
      inArray(schema.availabilityOverrides.date, dates)
    ),
  });
  const offeredMins = dates.reduce(
    (s, d) =>
      s + (resolvedMap.get(d) ?? []).reduce((x, b) => x + blockMins(b), 0),
    0
  );
  return {
    resolved: dates.map((d) => resolvedMap.get(d) ?? []),
    dates,
    overrideDates: overrides.map((o) => o.date),
    verdict: availabilityVerdict({ ...verdictInput, offeredMins }),
    offeredMins,
  };
}

/**
 * Shared page chrome: title, contextual subtitle/action, segmented control.
 *
 * Used to carry a `controls`/`controlsNote` pair too — a full-width row
 * beneath the title for PlanStyleSwitch/SeasonModeSwitch, which outgrew
 * `action`'s one-compact-element budget. Slice 2 task 2 moved both switches
 * off the page entirely, into the "plan-setup" sheet; History and Fitness
 * never passed either prop, so nothing else was left holding it. Removed
 * rather than left unused — a prop with no caller is a lie about what this
 * header can still do.
 */
export function TrainHeader({
  subtitle,
  weekDates,
  action,
  tab,
  href,
  locale,
}: {
  subtitle?: string;
  /**
   * The seven days on screen, e.g. "Sep 7-13". Its OWN line, deliberately.
   *
   * It first went on the end of `subtitle`, which is one `truncate` line — so
   * on a phone it read "Confirmed race plan (demo) · week 1 …" and the dates
   * were the first thing cut. The capture passed: the page rendered, and a
   * truncated line is still a line. Opening the PNG is what found it.
   *
   * A week number says a position in a skeleton; this says which week. It is
   * the answer to the question the athlete had on 2026-09-07, so it does not
   * get to be the part that falls off the end.
   */
  weekDates?: string;
  /**
   * Sits on the title row, right-aligned. Room for ONE compact element —
   * a chip or a small tab group. Anything more risks colliding with the
   * title on a phone.
   */
  action?: React.ReactNode;
  tab: TrainTab;
  href: TrainHref;
  locale?: Locale;
}) {
  return (
    <header className="mb-5 pt-8">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-title font-bold tracking-[-0.03em]">
            {messagesFor(locale).train.title}
          </h1>
          {weekDates && (
            <p
              data-week-dates={weekDates}
              className="mt-0.5 text-label font-bold text-ink-secondary"
            >
              {weekDates}
            </p>
          )}
          {subtitle && (
            <p className="mt-0.5 truncate text-label font-medium text-ink-muted">
              {subtitle}
            </p>
          )}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      <TrainTabs active={tab} href={href} locale={locale} />
    </header>
  );
}
