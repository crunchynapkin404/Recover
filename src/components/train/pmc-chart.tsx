import { messagesFor } from "@/lib/i18n/messages";
import type { Locale } from "@/lib/i18n/locale";
import { unavailableMessage } from "@/components/ui/unavailable";
import { ChartReadout } from "@/components/ui/chart-readout";
import { formatDay } from "@/lib/i18n/datetime";

/** Fewer than this many real points can't draw a meaningful line. */
const MIN_POINTS = 2;

interface Day {
  date: string;
  ctl: number | null;
  atl: number | null;
}

function polyline(
  values: (number | null)[],
  min: number,
  range: number
): string {
  const pts: string[] = [];
  const n = values.length;
  values.forEach((v, i) => {
    if (v == null) return;
    const x = n > 1 ? (i / (n - 1)) * 100 : 0;
    const y = 38 - ((v - min) / range) * 34;
    pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  });
  return pts.join(" ");
}

/**
 * CTL (solid blue), ATL (dashed red), TSB (emerald area vs zero line).
 *
 * `showStats` prints today's three values under the chart. Train's Fitness
 * segment turns it off because its stat tiles above the chart already carry
 * those exact numbers — the same value twice on one screen is clutter.
 */
export function PmcChart({
  wellness,
  showStats = true,
  locale,
}: {
  wellness: Day[];
  showStats?: boolean;
  locale?: Locale;
}) {
  const ctl = wellness.map((w) => w.ctl);
  const atl = wellness.map((w) => w.atl);
  const tsb = wellness.map((w) =>
    w.ctl != null && w.atl != null ? w.ctl - w.atl : null
  );
  const nums = [...ctl, ...atl, ...tsb].filter((v): v is number => v != null);
  if (nums.length < MIN_POINTS) {
    return (
      <p className="py-8 text-center text-caption text-ink-muted">
        {unavailableMessage(
          {
            kind: "calibrating",
            have: nums.length,
            need: MIN_POINTS,
            unit: "days",
          },
          locale
        )}
      </p>
    );
  }
  const min = Math.min(...nums, 0);
  const max = Math.max(...nums);
  const range = max - min || 1;
  const zeroY = 38 - ((0 - min) / range) * 34;

  const n = tsb.length;
  const area: string[] = [];
  tsb.forEach((v, i) => {
    if (v == null) return;
    const x = n > 1 ? (i / (n - 1)) * 100 : 0;
    const y = 38 - ((v - min) / range) * 34;
    area.push(
      `${area.length === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`
    );
  });
  const areaPath =
    area.length > 1
      ? `${area.join(" ")} L100 ${zeroY.toFixed(1)} L0 ${zeroY.toFixed(1)} Z`
      : "";

  const latest = [...wellness]
    .reverse()
    .find((w) => w.ctl != null && w.atl != null);
  const latestTsb =
    latest?.ctl != null && latest?.atl != null ? latest.ctl - latest.atl : null;

  const fmt = (v: number | null) => (v == null ? null : String(Math.round(v)));
  const xLabels = wellness.map((w) => formatDay(w.date, locale));
  const topPctOf = (v: number) => ((38 - ((v - min) / range) * 34) / 40) * 100;

  return (
    <div>
      <ChartReadout
        series={[
          { label: "CTL", color: "#3b82f6", values: ctl.map(fmt) },
          { label: "ATL", color: "#ef4444", values: atl.map(fmt) },
          { label: "TSB", color: "#34d399", values: tsb.map(fmt) },
        ]}
        xLabels={xLabels}
        xStart={xLabels[0]}
        xEnd={xLabels[xLabels.length - 1]}
        ticks={[
          { label: String(Math.round(max)), topPct: topPctOf(max) },
          { label: "0", topPct: topPctOf(0) },
          ...(min < -1
            ? [{ label: String(Math.round(min)), topPct: topPctOf(min) }]
            : []),
        ]}
      >
        <svg
          viewBox="0 0 100 40"
          preserveAspectRatio="none"
          className="block h-40 w-full lg:h-64"
          role="img"
          aria-label={messagesFor(locale).train.fitness.pmcChart}
        >
          {areaPath && <path d={areaPath} fill="#34d399" opacity="0.12" />}
          <line
            x1="0"
            y1={zeroY}
            x2="100"
            y2={zeroY}
            stroke="rgba(255,255,255,0.15)"
            strokeWidth="0.3"
            strokeDasharray="1 1"
          />
          <polyline
            points={polyline(ctl, min, range)}
            fill="none"
            stroke="#3b82f6"
            strokeWidth="0.7"
            vectorEffect="non-scaling-stroke"
          />
          <polyline
            points={polyline(atl, min, range)}
            fill="none"
            stroke="#ef4444"
            strokeWidth="0.5"
            strokeDasharray="1.5 1"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </ChartReadout>
      {showStats && (
        <div className="mt-4 flex justify-around border-t border-hairline pt-4 text-center">
          <Stat color="text-chart-1" label="CTL" value={latest?.ctl} />
          <Stat color="text-chart-5" label="ATL" value={latest?.atl} />
          <Stat color="text-chart-2" label="TSB" value={latestTsb} />
        </div>
      )}
    </div>
  );
}

function Stat({
  color,
  label,
  value,
}: {
  color: string;
  label: string;
  value: number | null | undefined;
}) {
  return (
    <div className="flex flex-col">
      <span className={`text-title font-bold ${color}`}>
        {value != null ? Math.round(value) : "—"}
      </span>
      <span className="text-label font-bold uppercase tracking-widest text-ink-muted">
        {label}
      </span>
    </div>
  );
}
