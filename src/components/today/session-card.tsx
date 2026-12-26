import { descriptionText } from "@/lib/i18n/reasons";
import { messagesFor } from "@/lib/i18n/messages";
import type { Locale } from "@/lib/i18n/locale";
import type { Figure } from "@/lib/uncertainty";
import type { DayAdherence } from "@/lib/week-plan/day-adherence";
import type { DaySlot } from "@/lib/week-plan/types";
import {
  DayActions,
  type DayActionsOtherDay,
} from "@/components/week/day-actions";
import { MarkDoneButton } from "./mark-done-button";

interface Props {
  /** The slot to render; null → render nothing. */
  slot: DaySlot | null;
  /** Latest adjustment reason, quoted verbatim; null → no note. */
  adjustmentReason: string | null;
  /** Other days in the open week, for the move/swap targets. */
  otherDays: DayActionsOtherDay[];
  /** Evening passes "Tomorrow's session". */
  heading?: string;
  /**
   * "done" is the post-session one-liner: the session the athlete has
   * already ridden, kept on the page as confirmation rather than as a
   * thing to act on. The full variant already handles a completed slot by
   * replacing its action row — this is the caller asking for less again.
   *
   * Only takes effect when `slot.status === "completed"` AND the slot
   * actually carries a workout. page.tsx is now the one place that decides
   * whether "done" applies at all (C1, whole-branch review 2026-08-12) —
   * but this component checks again rather than trusting that every caller
   * gets it right, because it is the thing that would otherwise tell an
   * athlete a session is finished when it is not. Asked for "done" on a
   * slot that isn't actually completed (or is a Rest day), it falls
   * through to the ordinary full card instead — never nothing, and never
   * a false claim (I5, same review).
   */
  variant?: "full" | "done";
  /**
   * How closely the day matched what the plan asked, or the stated reason
   * there is no figure. Computed server-side and passed in — the derivation
   * reads the week's target and the day's booked load.
   *
   * REPORTED, NEVER ACTED ON. Nothing in the engine reads it; a number the
   * plan reacts to is a number worth gaming, and the week-level
   * `adherencePct` is the one the safety rails already consult.
   */
  adherence?: Figure<DayAdherence> | null;
  /** Off for tomorrow: a session that has not happened cannot be done. */
  allowMarkDone?: boolean;
  locale?: Locale;
}

const pill =
  "rounded-full border border-hairline px-3 py-1 text-label font-bold text-ink-secondary";

/**
 * A day's prescribed session. The action row is "Mark done" plus the real
 * DayActions server actions (move / swap / skip). The mockup's "Shrink"
 * still has no backing action — adaptDay owns scaling, and there is no
 * athlete-facing one — so it is intentionally not faked here.
 *
 * v0.99 slice 1: on the token scale; takes a heading so the evening state
 * can show tomorrow; gains the compact done variant.
 */
export function SessionCard({
  slot,
  adjustmentReason,
  otherDays,
  heading,
  variant = "full",
  adherence = null,
  allowMarkDone = true,
  locale,
}: Props) {
  const m = messagesFor(locale).today.session;
  if (!slot) return null;
  const workouts = slot.workouts;

  if (
    variant === "done" &&
    slot.status === "completed" &&
    workouts.length > 0
  ) {
    const w = workouts[0];
    return (
      <section className="flex items-center justify-between gap-3 rounded-[20px] glass glass-no-hover p-4">
        <div className="min-w-0">
          <span className="block truncate text-body font-bold text-ink-primary">
            {`${messagesFor(locale).train.sessionTypes[w.type] ?? w.type} · ${w.durationMins} min`}
          </span>
          {/* Shown, not dropped (I5): a session that was shortened or moved
              before it happened is still information about what "done"
              means here — hiding it would make the one-liner look like the
              plan's original ask was met in full. */}
          {adjustmentReason != null && (
            <p
              data-adjustment
              className="mt-0.5 truncate text-caption text-chart-3"
            >
              ↻ {adjustmentReason}
            </p>
          )}
        </div>
        <span className="shrink-0 text-right text-label font-bold text-chart-2">
          {m.done}
          {/* Only when there is a real figure. A refusal is deliberately NOT
              rendered here: the done line is one row on a phone, and "✓ Done ·
              waiting for the activity to sync" is noise at the moment the
              athlete has just told the app they did the session. The full
              card and the week carry the unavailable states. */}
          {adherence?.available && (
            <span
              data-day-adherence
              title={adherence.why}
              className="ml-1.5 block font-normal text-ink-muted"
            >
              {m.pctOfPlan(adherence.value.pct)}
            </span>
          )}
        </span>
      </section>
    );
  }

  return (
    <section className="rounded-[20px] glass glass-no-hover p-4">
      <div className="mb-3 flex items-center justify-between">
        <span className="text-label font-bold uppercase tracking-[0.14em] text-ink-muted">
          {heading ?? m.today}
        </span>
        {workouts.length === 1 && (
          <span className={pill}>{workouts[0].intensity}</span>
        )}
      </div>

      {workouts.length > 0 ? (
        workouts.map((w, i) => (
          <div key={i} className={i > 0 ? "mt-3" : undefined}>
            <div className="flex items-center justify-between gap-3">
              <p className="text-title font-bold text-ink-primary">
                {`${messagesFor(locale).train.sessionTypes[w.type] ?? w.type} · ${w.durationMins} min`}
              </p>
              {workouts.length > 1 && (
                <span className={pill}>{w.intensity}</span>
              )}
            </div>
            {w.description && (
              <p className="mt-1 text-caption text-ink-secondary">
                {descriptionText(w.description, locale)}
              </p>
            )}
          </div>
        ))
      ) : (
        <p className="text-title font-bold text-ink-muted">{m.rest}</p>
      )}

      {adjustmentReason != null && (
        <div data-adjustment className="mt-3 rounded-xl bg-surface-overlay p-2">
          <p className="text-caption leading-snug text-chart-3">
            ↻ {adjustmentReason}
          </p>
        </div>
      )}

      {workouts.length > 0 &&
        (slot.status === "completed" ? (
          <p className="mt-3 border-t border-hairline pt-3 text-label font-bold text-chart-2">
            {m.done}
          </p>
        ) : (
          <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-hairline pt-3">
            {allowMarkDone && <MarkDoneButton date={slot.date} />}
            <DayActions
              day={{ date: slot.date, workoutCount: workouts.length }}
              otherDays={otherDays}
              bare
            />
          </div>
        ))}
    </section>
  );
}
