import { messagesFor } from "@/lib/i18n/messages";
import type { Locale } from "@/lib/i18n/locale";
import type { BioAgeResult } from "@/lib/biological-age";
import type { Figure } from "@/lib/uncertainty";
import { unavailableMessage } from "@/components/ui/unavailable";

interface Props {
  result: Figure<BioAgeResult>;
  /**
   * Drops the headline figure, leaving only what drives it. Body's Labs
   * segment shows the estimate in its own tile, and printing the same age
   * twice on one screen is clutter.
   */
  hideHeadline?: boolean;
  locale?: Locale;
}

/**
 * Biological-age card (v0.13). Shows the estimate and its component
 * offsets, or an honest missing-input state naming what's needed — never
 * an invented number.
 */
export function BioAgeCard({ result, hideHeadline = false, locale }: Props) {
  const m = messagesFor(locale).body.bioAge;
  // hideHeadline has no effect here: LabsHeadline (the only caller that
  // passes it) mounts BioAgeCard only when bioAge.available, so this branch
  // never runs with hideHeadline set. Always show the full unavailable
  // state rather than a headline variant no caller can reach.
  if (!result.available) {
    return (
      <div className="glass rounded-[2rem] p-6">
        <span className="label-micro">{m.title}</span>
        <p className="mt-3 text-caption text-ink-secondary">{m.notEnough}</p>
        <p className="mt-2 text-caption text-ink-muted">
          {unavailableMessage(result, locale)}
        </p>
      </div>
    );
  }

  const bioAge = result.value;
  const younger = bioAge.deltaYears < 0;
  return (
    <div className="glass rounded-[2rem] p-6">
      <span className="label-micro">{hideHeadline ? m.drivers : m.title}</span>
      {!hideHeadline && (
        <div className="mt-3 flex items-baseline gap-3">
          <span className="text-figure font-bold font-numeric text-ink-primary">
            {bioAge.bioAge}
          </span>
          <span
            className={`text-caption font-bold ${younger ? "text-chart-2" : "text-chart-3"}`}
          >
            {younger ? "▼" : "▲"} {Math.abs(bioAge.deltaYears)} {m.yr}{" "}
            {younger ? m.younger : m.older}
          </span>
        </div>
      )}
      <div className="mt-4 space-y-1">
        {bioAge.components.map((c) => (
          <div
            key={c.key}
            className="flex items-center justify-between text-label"
          >
            <span className="text-ink-muted">{c.label}</span>
            <span
              className={`font-numeric ${c.offsetYears < 0 ? "text-chart-2" : c.offsetYears > 0 ? "text-chart-3" : "text-ink-muted"}`}
            >
              {c.offsetYears > 0 ? "+" : ""}
              {c.offsetYears} {m.yr}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
