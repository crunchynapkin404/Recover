import { messagesFor } from "@/lib/i18n/messages";
import type { Locale } from "@/lib/i18n/locale";
import { Medal } from "lucide-react";
import type { Milestones } from "@/lib/insights/milestones";

/** Sober milestones: real numbers or a muted em-dash — never a prompt. */
export function MilestonesCard({
  currentStreak,
  bestStreak,
  planWeeksCompleted,
  plansCompleted,
  hideStreak = false,
  locale,
}: Milestones & {
  /** Drop the logging-streak row where it is already shown (the page
   * header's streak chip) — avoids showing the same streak twice on a
   * page. */
  hideStreak?: boolean;
  locale?: Locale;
}) {
  const m = messagesFor(locale).body.milestones;
  const rows: { label: string; value: string | null; detail: string | null }[] =
    [
      ...(hideStreak
        ? []
        : [
            {
              label: m.streak,
              value: currentStreak > 0 ? m.days(currentStreak) : null,
              detail: bestStreak > 0 ? m.best(bestStreak) : null,
            },
          ]),
      {
        label: m.planWeeks,
        value: planWeeksCompleted > 0 ? String(planWeeksCompleted) : null,
        detail: null,
      },
      {
        label: m.plans,
        value: plansCompleted > 0 ? String(plansCompleted) : null,
        detail: null,
      },
    ];

  return (
    <div className="glass rounded-[2rem] p-6">
      <div className="mb-4 flex items-center gap-2">
        <Medal className="size-4 text-chart-2" />
        <h3 className="label-micro">{m.title}</h3>
      </div>
      <div className="space-y-3">
        {rows.map((r) => (
          <div key={r.label} className="flex items-baseline justify-between">
            <span className="text-caption text-ink-secondary">{r.label}</span>
            <span className="text-caption font-bold">
              {r.value ?? <span className="font-normal text-ink-muted">—</span>}
              {r.detail != null && (
                <span className="ml-1.5 font-normal text-ink-muted">
                  · {r.detail}
                </span>
              )}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
