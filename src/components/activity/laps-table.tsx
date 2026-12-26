import type { Locale } from "@/lib/i18n/locale";
import { messagesFor } from "@/lib/i18n/messages";
import type { ActivityLap } from "@/lib/activity-streams";

/** "20:00" — laps are compared against each other, so they stay in clock form. */
function clock(secs: number): string {
  const m = Math.floor(secs / 60);
  const s = Math.round(secs % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function LapsTable({
  laps,
  locale,
}: {
  laps: ActivityLap[];
  locale?: Locale;
}) {
  const m = messagesFor(locale).activity.laps;
  if (laps.length === 0) return null;
  return (
    // A phone viewport leaves about 310px inside the page's px-6 and this
    // card's p-4, which is what min-w-[310px] is sized to: v0.108.0 first took
    // the table to 340 to fit the 12px header row and the screenshot showed the
    // Power column clipped off the right edge, where at 9px it had fitted.
    // Power gives back the step instead (w-16 to w-14 — "POWER" and "301 W"
    // both sit inside 56px).
    //
    // tabIndex/role/aria-label stay regardless. They are what axe's
    // scrollable-region-focusable asked for when the table did overflow, and a
    // narrower device than 390px still overflows — a keyboard-only athlete
    // could otherwise see the first four columns and reach the last two by no
    // means at all.
    <div
      tabIndex={0}
      role="region"
      aria-label={m.region}
      className="overflow-x-auto rounded-[18px] border border-hairline bg-surface-raised p-4"
    >
      <h3 className="mb-2 text-label font-bold">{m.title}</h3>
      <table className="w-full min-w-[310px] text-left">
        <thead>
          <tr className="text-label font-bold uppercase text-ink-muted">
            <th className="w-[22px] py-1.5">#</th>
            <th className="py-1.5">{m.label}</th>
            <th className="w-14 py-1.5 text-right">{m.time}</th>
            <th className="w-14 py-1.5 text-right">{m.dist}</th>
            <th className="w-12 py-1.5 text-right">{m.hr}</th>
            <th className="w-14 py-1.5 text-right">{m.power}</th>
          </tr>
        </thead>
        <tbody className="font-mono text-label">
          {laps.map((lap) => {
            // Recovery laps are dimmed so the work stands out at a glance.
            const recovery = /recover|rest|cool|warm/i.test(lap.label ?? "");
            return (
              <tr
                key={lap.index}
                className={`border-t border-hairline ${recovery ? "text-ink-secondary" : "text-ink-primary"}`}
              >
                <td className="py-1.5 text-ink-muted">{lap.index}</td>
                <td className="py-1.5 pr-2 font-sans">{lap.label ?? "—"}</td>
                <td className="py-1.5 text-right">
                  {lap.durationS != null ? clock(lap.durationS) : "—"}
                </td>
                <td className="py-1.5 text-right">
                  {lap.distanceM != null
                    ? (lap.distanceM / 1000).toFixed(1)
                    : "—"}
                </td>
                <td className="py-1.5 text-right">
                  {lap.avgHr != null ? Math.round(lap.avgHr) : "—"}
                </td>
                <td className="py-1.5 text-right">
                  {lap.avgPower != null ? `${Math.round(lap.avgPower)} W` : "—"}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
