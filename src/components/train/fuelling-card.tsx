import { messagesFor } from "@/lib/i18n/messages";
import type { Locale } from "@/lib/i18n/locale";
import type { ScheduledWorkout } from "@/lib/week-plan/types";
import { fuellingFromSession } from "@/lib/fuelling/from-session";
import { fuellingSummary } from "@/lib/fuelling/summary";
import { DisclosureLink } from "@/components/ui/disclosure-link";

function range(r: { min: number; max: number }, unit: string): string {
  return `${r.min}-${r.max} ${unit}`;
}

function confidenceTone(confidence: "high" | "medium" | "low"): string {
  if (confidence === "high") return "text-chart-2 border-hairline";
  if (confidence === "medium") return "text-chart-3 border-hairline";
  return "text-ink-muted border-hairline";
}

/**
 * The one-line summary that replaces the open card on the Train page, plus
 * the ⓘ that links to the full detail. Renders nothing when the day has no
 * session — see fuellingSummary's own "two sessions count rather than
 * compete" note for why a single number can't stand in for two.
 */
export function FuellingLine({
  workouts,
  bodyMassKg,
  href,
  locale,
}: {
  workouts: ScheduledWorkout[];
  bodyMassKg: number | null;
  href: string;
  locale?: Locale;
}) {
  const summary = fuellingSummary(workouts, bodyMassKg, locale);
  if (!summary) return null;
  return (
    <div className="mb-4 flex items-center justify-between gap-2 px-1">
      <p className="truncate text-label text-ink-secondary">{summary}</p>
      <DisclosureLink
        href={href}
        label={messagesFor(locale).train.fuelling.detail}
      />
    </div>
  );
}

/**
 * The full per-session guidance, meant for the "Session fuelling" bottom
 * sheet — the sheet supplies its own title, so this renders only the body
 * that used to sit inside FuellingCard's <section>.
 */
export function FuellingDetail({
  workouts,
  bodyMassKg,
  locale,
}: {
  workouts: ScheduledWorkout[];
  bodyMassKg: number | null;
  locale?: Locale;
}) {
  if (workouts.length === 0) return null;
  const m = messagesFor(locale).train.fuelling;

  return (
    <div className="space-y-3">
      {workouts.map((w, idx) => {
        const guidance = fuellingFromSession(w, bodyMassKg);
        return (
          <article
            key={`${w.type}-${idx}`}
            className="rounded-[14px] bg-surface-overlay p-3"
          >
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="truncate text-caption font-semibold text-ink-primary">
                {messagesFor(locale).train.sessionTypes[w.type] ?? w.type} ·{" "}
                {w.durationMins} min
              </p>
              <span
                className={`rounded-full border px-2 py-0.5 text-label font-bold uppercase tracking-wider ${confidenceTone(
                  guidance.confidence
                )}`}
              >
                {m.confidence[guidance.confidence]}
              </span>
            </div>

            {/* Task 12 (Part C, "also separately owed"): the Before/
                During/After labels and this body copy pre-migration were
                85% and 75% white respectively — a genuine
                label/detail pair, both collapsed onto text-ink-secondary
                in v0.49's token migration. Per-pair override applied: the
                quieter half (body copy) moves to ink-muted; the labels
                below keep their own explicit text-ink-secondary, which is
                what restores the two-tier hierarchy. */}
            <div className="space-y-1.5 text-label text-ink-muted">
              <p>
                <span className="font-semibold text-ink-secondary">
                  {m.before}
                </span>{" "}
                {range(guidance.before.carbsG, m.carbs)} ·{" "}
                {guidance.before.note}
              </p>
              <p>
                <span className="font-semibold text-ink-secondary">
                  {m.during}
                </span>{" "}
                {range(guidance.during.carbsPerHourG, m.carbsPerHour)} {m.and}{" "}
                {range(guidance.during.fluidMlPerHour, m.fluidPerHour)}
              </p>
              <p>
                <span className="font-semibold text-ink-secondary">
                  {m.after}
                </span>{" "}
                {range(guidance.after.carbsG, m.carbs)} {m.and}{" "}
                {range(guidance.after.proteinG, m.protein)} ·{" "}
                {guidance.after.note}
              </p>
            </div>

            {guidance.assumptions.length > 0 && (
              <p className="mt-2 text-label text-ink-muted">
                {m.assumptions} {guidance.assumptions.join("; ")}
              </p>
            )}
          </article>
        );
      })}
    </div>
  );
}
