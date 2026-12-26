import { messagesFor } from "@/lib/i18n/messages";
import type { Locale } from "@/lib/i18n/locale";
import Link from "next/link";
import type { DaySlot } from "@/lib/week-plan/types";
import { weekAheadFigures } from "@/lib/week-plan/week-ahead";
import { fmt } from "@/components/week/week-rationale";

/**
 * The "Next week" label row — shared by the collapsed summary below and
 * week-day-list.tsx's no-availability branch, so the two cannot drift.
 */
export function NextWeekDivider({ locale }: { locale?: Locale }) {
  return (
    <div className="border-b border-hairline bg-surface-overlay px-4 py-2 text-center text-label font-bold uppercase tracking-[0.2em] text-ink-muted last:border-0">
      {messagesFor(locale).train.week.next.title}
    </div>
  );
}

/**
 * The caveat-and-link line — shared by BOTH of week-day-list.tsx's next-week
 * branches (with and without availability set), for the same "cannot drift
 * apart" reason NextWeekDivider above exists. Deliberately rendered in both:
 * an athlete who has NOT set next week's availability yet is the one who
 * needs this link most, and a version reachable only from the has-summary
 * branch would drop it in exactly that state (Finding 1, Task 12 fix pass).
 */
export function NextWeekAvailabilityNote({
  availabilityHref,
  locale,
}: {
  /** Where "Set next week's availability" goes. See NextWeekSummary. */
  availabilityHref: string;
  locale?: Locale;
}) {
  const m = messagesFor(locale).train.week;
  return (
    <p className="border-t border-hairline px-4 py-2.5 text-label text-ink-muted">
      {m.next.assumes}{" "}
      <Link href={availabilityHref} className="text-accent underline">
        {m.setNextWeek}
      </Link>
    </p>
  );
}

/**
 * Next week, collapsed to one row (v0.99 slice 2).
 *
 * Seven more full day rows — each provisional, each with its own badge —
 * roughly doubled the scroll length of the app's most-visited tab for data
 * that is a forecast, not a commitment. This is the demotion: the summary
 * is always visible, the days are one tap away, and nothing is removed.
 * Committed data (this week) is untouched and stays fully expanded.
 *
 * A native <details> rather than the base-ui Collapsible: this renders
 * inside a server component, and the disclosure needs no JavaScript to
 * work. races-section.tsx already uses the same element twice.
 *
 * Every figure here is computed by the same producers page.tsx calls for
 * the note beneath the list, so the two can never disagree.
 */
export function NextWeekSummary({
  days,
  pinned,
  targetHours,
  availabilityHref,
  children,
  locale,
}: {
  days: DaySlot[];
  pinned: Record<string, boolean>;
  targetHours: number | null;
  /**
   * Where "Set next week's availability" goes, forwarded to
   * NextWeekAvailabilityNote below. Required, not optional: page.tsx used
   * to render this link in a prose note beside the list, and that note is
   * gone — it repeated this component's own two figures. An optional prop
   * would let a caller drop the link silently and leave the athlete with
   * no way to reach next week's availability from here.
   */
  availabilityHref: string;
  children: React.ReactNode;
  locale?: Locale;
}) {
  const m = messagesFor(locale).train.week.next;
  // Derived by week-ahead.ts, not here: the Sunday review says this same
  // sentence in plain text, and two derivations of one figure is how two
  // surfaces come to disagree about the athlete's own week.
  const { sessions, open, plannedMins: mins } = weekAheadFigures(days);
  const plannedHours = mins / 60;
  const provisional = days.some((d) => !pinned[d.date]);

  return (
    <>
      <NextWeekDivider locale={locale} />
      <details>
        <summary className="cursor-pointer list-none px-4 py-3 text-caption text-ink-secondary">
          {provisional && (
            <span aria-hidden className="mr-1.5 text-ink-muted">
              ~
            </span>
          )}
          <span className="sr-only">{provisional ? m.provisional : ""}</span>
          {m.summary(sessions, open, plannedHours.toFixed(1))}
          {/* `> 0`, not just non-null: a zero target is the absence of one,
              and "of 0h target" reads as a claim about the plan rather than
              as a missing value. */}
          {targetHours != null &&
            targetHours > 0 &&
            m.ofTarget(fmt(targetHours))}
          <span className="mt-1 block text-label font-bold text-accent">
            {m.showAll(days.length, provisional)}
          </span>
        </summary>
        {children}
      </details>

      {/* Outside the <details>, deliberately. A link inside <summary> toggles
        the disclosure when clicked, and this has to stay reachable in both
        states. It carries what the deleted prose note said that this
        component does not: the forecast's caveat, and the way to act on it. */}
      <NextWeekAvailabilityNote
        availabilityHref={availabilityHref}
        locale={locale}
      />
    </>
  );
}
