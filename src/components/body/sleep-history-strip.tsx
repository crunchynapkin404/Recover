import { messagesFor } from "@/lib/i18n/messages";
import { formatDate } from "@/lib/i18n/datetime";
import type { Locale } from "@/lib/i18n/locale";
import Link from "next/link";
import { weekdayIndex } from "@/lib/weekdays";

export interface StripNight {
  date: string;
  sleepSecs: number | null;
  sleepDeepSecs: number | null;
  sleepRemSecs: number | null;
  sleepLightSecs: number | null;
}

interface Props {
  nights: StripNight[];
  selectedDate: string | null;
  href: (night: string) => string;
  locale?: Locale;
}

/** "31" from "2026-07-31" — the strip is dense, so day-of-month only. */
function dayLabel(date: string): string {
  return date.slice(8, 10);
}

const SEGMENTS = [
  { key: "sleepDeepSecs", color: "var(--chart-1)" },
  { key: "sleepRemSecs", color: "var(--chart-4)" },
  { key: "sleepLightSecs", color: "var(--chart-1)", dim: true },
] as const;

/**
 * v0.35 — the last N recorded nights, each as a mini stage bar.
 *
 * A night with a duration but no stages gets a single dimmed bar rather than
 * being hidden. That state is the reason this strip exists: the Companion
 * writes a night's duration before its stages, so the newest night is
 * routinely stage-less while the ones behind it are complete, and the old
 * single-night view made that look like the provider sent no stages at all.
 */
export function SleepHistoryStrip({
  nights,
  selectedDate,
  href,
  locale,
}: Props) {
  const m = messagesFor(locale).body.night;
  // Weekday initial, for orientation without spending width on a full name.
  // weekdayIndex is Monday-first and UTC-built, so the label cannot shift for
  // a server east or west of the athlete.
  const short = messagesFor(locale).weekdays.short;
  const weekdayLabel = (date: string) =>
    short[weekdayIndex(date)].charAt(0).toUpperCase();
  if (nights.length === 0) return null;

  // Newest first. `nights` arrives oldest → newest because the arrows step
  // through it by index, but 14 cells are wider than a phone viewport, so
  // rendering in that order pushes the newest night — the selected one, and
  // the one anybody opens this tab for — off-screen to the right. Caught in a
  // real browser: the cell measured x=528 on a 420px viewport and
  // elementFromPoint returned nothing. Reversing here is a presentation
  // concern only; the selection contract is unchanged, and this needs no
  // client-side scrolling.
  const display = [...nights].reverse();

  return (
    <nav
      aria-label={m.history}
      className="mb-3 -mx-1 overflow-x-auto px-1 pb-1"
    >
      <ul className="flex gap-1.5">
        {display.map((n) => {
          const total =
            (n.sleepDeepSecs ?? 0) +
            (n.sleepRemSecs ?? 0) +
            (n.sleepLightSecs ?? 0);
          const hasStages = total > 0;
          const isSelected = n.date === selectedDate;

          return (
            <li key={n.date} className="shrink-0">
              <Link
                href={href(n.date)}
                aria-current={isSelected ? "date" : undefined}
                // Starts with what the cell shows ("S 01"), WCAG 2.5.3 Label in
                // Name, so a speech user can say what they see.
                aria-label={`${weekdayLabel(n.date)} ${dayLabel(n.date)}, ${formatDate(n.date, locale)}${hasStages ? "" : `, ${m.noStageData}`}`}
                className={`flex w-9 flex-col items-center gap-1 rounded-[9px] border px-1 py-1.5 transition-colors ${
                  isSelected
                    ? "border-ink-muted bg-surface-overlay"
                    : "border-transparent hover:bg-surface-overlay"
                }`}
              >
                <span className="text-label font-bold uppercase tracking-wider text-ink-muted">
                  {weekdayLabel(n.date)}
                </span>
                {/* A real space between the two labels: invisible in the
                    column layout, but without it the visible text reads as
                    one word ("S01") to checks of the name against it. */}{" "}
                <span
                  className={`text-label font-bold ${
                    isSelected ? "text-ink-primary" : "text-ink-secondary"
                  }`}
                >
                  {dayLabel(n.date)}
                </span>
                <span
                  aria-hidden
                  className="flex h-6 w-1.5 flex-col-reverse overflow-hidden rounded-full"
                >
                  {hasStages ? (
                    SEGMENTS.map((s) => {
                      const secs = n[s.key] ?? 0;
                      if (secs <= 0) return null;
                      const dim = "dim" in s && s.dim;
                      return (
                        <span
                          key={s.key}
                          className={dim ? "opacity-35" : undefined}
                          style={{
                            height: `${(secs / total) * 100}%`,
                            background: s.color,
                          }}
                        />
                      );
                    })
                  ) : (
                    <span className="h-full bg-surface-overlay" />
                  )}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
