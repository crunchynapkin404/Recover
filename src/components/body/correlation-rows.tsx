import { phrase } from "@/lib/i18n/phrases";
import { messagesFor } from "@/lib/i18n/messages";
import type { Locale } from "@/lib/i18n/locale";
import type { TagInsight } from "@/lib/insights/correlations";
import { correlationFigure } from "@/lib/insights/correlations";
import { unavailableMessage } from "@/components/ui/unavailable";

/**
 * Behaviour correlations as plain rows (1g) — the same numbers the v0.9.4
 * card carried, without the nested glass. A thin sample renders as
 * calibrating; a strong sample with no effect renders as a real finding —
 * they must not read alike (docs/specs/2026-08-08-uncertainty-vocabulary-design.md).
 */
export function CorrelationRows({
  insights,
  locale,
}: {
  insights: TagInsight[];
  locale?: Locale;
}) {
  const m = messagesFor(locale).body.correlations;
  const tags: Record<string, string> = messagesFor(locale).log.tags;
  // A tag is stored as "☕ Caffeine"; the journal's own table has its name,
  // and the tags the app derives itself have a phrase.
  const name = (c: TagInsight) =>
    tags[`${c.emoji} ${c.behavior}`]?.replace(`${c.emoji} `, "") ??
    phrase(c.behavior, locale);
  if (insights.length === 0) return null;
  return (
    <section className="glass mb-3 rounded-[18px] p-4">
      <h3 className="label-micro mb-2">{m.title}</h3>
      <ul>
        {insights.map((c) => (
          <li
            key={`${c.emoji}${c.behavior}`}
            className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-hairline py-2.5 last:border-0"
          >
            {/* No truncate/min-w-0 here on purpose — that combination let
                this span shrink to zero width once the badge beside it
                widened past 11px (v0.102 task 8), taking the behaviour
                name with it. The name is the row's subject and must never
                collapse; if the row is too narrow for both, `flex-wrap`
                on the <li> drops the badge to its own line instead. */}
            <span className="text-caption text-ink-secondary">
              <span aria-hidden>{c.emoji}</span>{" "}
              <span className="capitalize">{name(c)}</span>
              {c.auto && (
                <span className="ml-1.5 text-label font-bold uppercase tracking-wider text-ink-muted">
                  {m.auto}
                </span>
              )}
            </span>
            <CorrelationBadge insight={c} locale={locale} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function CorrelationBadge({
  insight: c,
  locale,
}: {
  insight: TagInsight;
  locale?: Locale;
}) {
  const m = messagesFor(locale).body.correlations;
  const figure = correlationFigure(c);

  if (!figure.available) {
    return (
      <span className="shrink-0 text-label text-ink-muted">
        {unavailableMessage(figure, locale)} · {m.events(c.events)}
      </span>
    );
  }

  if (figure.value.noEffect) {
    return (
      <span className="shrink-0 text-label font-medium text-ink-secondary">
        {m.noEffect} · {m.events(c.events)}
      </span>
    );
  }

  return (
    <span
      className={`shrink-0 text-label font-bold ${
        figure.value.impactPct > 0 ? "text-chart-2" : "text-chart-5"
      }`}
    >
      {`${figure.value.impactPct > 0 ? "+" : "−"}${Math.abs(figure.value.impactPct)}% ± ${figure.value.ciHalfWidthPct} ${m.nextDay}`}
    </span>
  );
}
