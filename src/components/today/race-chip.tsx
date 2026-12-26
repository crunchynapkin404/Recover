import { messagesFor, type Messages } from "@/lib/i18n/messages";
import type { Locale } from "@/lib/i18n/locale";
import Link from "next/link";
import { unavailableMessage } from "@/components/ui/unavailable";
import type { RaceCard } from "@/lib/race/outlook";

const signed = (n: number) => (n >= 0 ? `+${n}` : `${n}`);

/**
 * Honest form outlook only. A projection with an adherence range renders as
 * "form +5 ±4"; a single projection as "form +5"; an unavailable figure says
 * what it needs rather than dropping the clause.
 *
 * v0.87: a capped projection is marked. RaceCountdownCard used to say
 * "(projection ends at plan end)" and this component lost that when it
 * superseded it — an athlete saw a plan-end figure labelled as race-day form.
 */
function formLabel(
  outlook: RaceCard["outlook"],
  m: Messages["today"]["race"],
  locale?: Locale
): string | null {
  if (!outlook) return null;
  if (!outlook.available) return unavailableMessage(outlook, locale);

  const { full, adherence, capped } = outlook.value;
  const f = Math.round(full.tsb);
  const base = adherence
    ? m.form(
        `${signed(Math.round((Math.round(adherence.tsb) + f) / 2))} ±${Math.round(
          Math.abs(f - Math.round(adherence.tsb)) / 2
        )}`
      )
    : m.form(signed(f));
  return capped ? `${base} · ${m.toPlanEnd}` : base;
}

export function RaceChip({
  race,
  daysOut,
  outlook,
  locale,
}: RaceCard & { locale?: Locale }) {
  if (!race) return null;
  const m = messagesFor(locale).today.race;
  const meta = [
    daysOut != null ? m.days(daysOut) : null,
    formLabel(outlook, m, locale),
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <Link
      href="/train?tab=week"
      className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 rounded-[14px] glass px-3.5 py-2.5 transition-colors hover:bg-surface-overlay"
    >
      <span className="text-caption text-ink-secondary">
        <span aria-hidden>🏁 </span>
        <strong className="font-bold text-ink-primary">{race.name}</strong>
        <span className="text-ink-muted"> · {m.priority(race.priority)}</span>
      </span>
      {meta && (
        <span className="text-caption font-bold text-coach-ink">{meta}</span>
      )}
    </Link>
  );
}
