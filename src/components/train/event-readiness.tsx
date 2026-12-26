/**
 * Is this event reachable from here?
 *
 * The question anyone entering a hard event actually has, and the one
 * nothing in the app answers today. `feasibilityFor` already did the
 * arithmetic and named which input is missing when it can't; this just
 * renders whichever one comes back.
 */
import { phrase, phraseSentences } from "@/lib/i18n/phrases";
import { messagesFor } from "@/lib/i18n/messages";
import { formatNumber } from "@/lib/i18n/datetime";
import type { Locale } from "@/lib/i18n/locale";
import type { Feasibility } from "@/lib/race/feasibility";
import type { PlanSport } from "@/lib/plan-sport";
import type { Figure } from "@/lib/uncertainty";
import { unavailableMessage } from "@/components/ui/unavailable";
import {
  DEMAND_SENTENCES,
  DEMAND_UNAVAILABLE_COPY,
  type EventDemandResult,
} from "@/lib/race/demand";

interface Props {
  raceName: string;
  sport: PlanSport;
  /** States its own reason (via feasibilityFor) when there is no verdict —
   *  no tracked demand, no race date, or no measured training history. */
  feasibility: Figure<Feasibility>;
  demand: EventDemandResult;
  locale?: Locale;
}

const VERDICT_TONE: Record<Feasibility["verdict"], string> = {
  ready: "text-chart-2",
  on_track: "text-chart-2",
  tight: "text-chart-3",
  not_realistic: "text-chart-5",
};

function fmt(hours: number, locale?: Locale): string {
  const n = formatNumber(hours, locale, { maximumFractionDigits: 1 });
  return locale === "nl" ? `${n} u` : `${n}h`;
}

export function EventReadiness({
  raceName,
  sport,
  feasibility,
  demand,
  locale,
}: Props) {
  const m = messagesFor(locale).train.eventReadiness;
  const weeks = m.weeks;
  // `bg-surface-selected`, not `.glass`, on all three panels below: this
  // component only ever renders inside the "why-week" sheet now
  // (train/page.tsx), whose own panel is `bg-surface-overlay`. `--glass-bg`
  // resolves to `--surface-raised`, and both equal #ffffff in light, so
  // `.glass` painted an invisible fill behind a hairline border there —
  // dark mode's translucent `--glass-bg` hid the same bug. `--surface-
  // selected` is the token built for a highlight inside a raised/overlay
  // container (see its own comment in globals.css), already proven against
  // both themes by contrast-guard.test.ts.
  if (!demand.available) {
    return (
      <div className="mt-4 rounded-[1.5rem] border border-hairline bg-surface-selected p-5">
        <p className="label-micro mb-1">{raceName}</p>
        <p className="mb-2 text-caption font-bold text-chart-3">{m.noDemand}</p>
        <p className="text-label leading-relaxed text-ink-secondary">
          {phrase(DEMAND_UNAVAILABLE_COPY[demand.reason], locale)}
        </p>
      </div>
    );
  }
  if (!feasibility.available) {
    return (
      <div className="mt-4 rounded-[1.5rem] border border-hairline bg-surface-selected p-5">
        <p className="label-micro mb-1">{raceName}</p>
        <p className="mb-2 text-caption font-bold text-chart-3">
          {m.noVerdict}
        </p>
        <p className="text-label leading-relaxed text-ink-secondary">
          {unavailableMessage(feasibility, locale)}
        </p>
      </div>
    );
  }

  const { verdict, weeksUntilEvent, requiredLongestSessionHours } =
    feasibility.value;
  const weeksNeeded = Math.max(
    feasibility.value.volumeWeeksNeeded,
    feasibility.value.longestSessionWeeksNeeded
  );

  return (
    <div className="mt-4 rounded-[1.5rem] border border-hairline bg-surface-selected p-5">
      <p className="label-micro mb-1">{raceName}</p>
      <p className={`mb-2 text-caption font-bold ${VERDICT_TONE[verdict]}`}>
        {m.verdict[verdict]}
      </p>
      <p className="text-label leading-relaxed text-ink-secondary">
        {m.asks(
          fmt(demand.weeklyHours, locale),
          m.longest[sport],
          fmt(requiredLongestSessionHours, locale),
          weeks(weeksUntilEvent)
        )}
      </p>
      {verdict === "not_realistic" && (
        <p className="mt-2 text-label leading-relaxed text-ink-secondary">
          {Number.isFinite(weeksNeeded)
            ? m.gapKnown(
                weeks(weeksNeeded),
                weeks(weeksUntilEvent),
                m.verb[sport]
              )
            : m.gapUnknown(m.verb[sport])}
        </p>
      )}
      {feasibility.value.fromAverageDay && (
        <p className="mt-2 text-label text-ink-muted">{m.averageDay}</p>
      )}
      <p className="mt-2 text-label text-ink-muted">
        {phraseSentences(demand.confidenceReason, DEMAND_SENTENCES, locale)}
      </p>
    </div>
  );
}
