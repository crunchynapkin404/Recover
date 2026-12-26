import type { Locale } from "@/lib/i18n/locale";
import { messagesFor } from "@/lib/i18n/messages";
import { downsample, CHART_TOKENS, formatChartValue } from "@/lib/charts";
import { ChartReadout } from "@/components/ui/chart-readout";

interface Props {
  label: string;
  unit: string;
  color: string;
  values: (number | null)[];
  format?: (v: number) => string;
  /** `short` is the terrain strip under the signals; both grow on desktop. */
  size?: "regular" | "short";
  /**
   * How long the stream runs, in seconds. With it the chart names the
   * elapsed time under the pointer and at the end of its x axis.
   */
  durationSecs?: number | null;
  /** Fills under the line — elevation reads as terrain, not a signal. */
  fill?: string;
  locale?: Locale;
}

/** Server-rendered SVG line chart in the app's hand-rolled style. */
export function StreamChart({
  label,
  unit,
  color,
  values,
  format,
  size = "regular",
  durationSecs,
  locale,
  fill,
}: Props) {
  const m = messagesFor(locale).activity.streams;
  const data = downsample(values, 300);
  const nums = data.filter((v): v is number => v != null);
  if (nums.length < 2) return null;
  const min = Math.min(...nums);
  const max = Math.max(...nums);
  const range = max - min || 1;
  const pts: string[] = [];
  data.forEach((v, i) => {
    if (v == null) return;
    const x = (i / (data.length - 1)) * 100;
    const y = 38 - ((v - min) / range) * 34;
    pts.push(`${x.toFixed(2)},${y.toFixed(2)}`);
  });
  const fmt = format ?? ((v: number) => formatChartValue(v));
  const avg = nums.reduce((s, v) => s + v, 0) / nums.length;

  const elapsed = (secs: number) => {
    const t = Math.round(secs);
    const h = Math.floor(t / 3600);
    const mm = Math.floor((t % 3600) / 60);
    const ss = String(t % 60).padStart(2, "0");
    return h > 0 ? `${h}:${String(mm).padStart(2, "0")}:${ss}` : `${mm}:${ss}`;
  };
  const xLabels =
    durationSecs && durationSecs > 0
      ? data.map((_, i) => elapsed((i / (data.length - 1)) * durationSecs))
      : undefined;

  // Closing the path along the baseline turns the same points into an area.
  const areaPts =
    fill && pts.length > 1 ? `0,40 ${pts.join(" ")} 100,40` : null;

  return (
    <div
      data-stream-chart
      className="rounded-[18px] border border-hairline bg-surface-raised p-4"
    >
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <h3 className="text-label font-bold">{label}</h3>
        <span className="text-label font-bold uppercase tracking-[0.15em] text-ink-muted">
          {m.summary(fmt(avg), fmt(max), unit)}
        </span>
      </div>
      <ChartReadout
        series={[
          {
            color,
            values: data.map((v) => (v == null ? null : `${fmt(v)} ${unit}`)),
          },
        ]}
        xLabels={xLabels}
        xStart={xLabels ? elapsed(0) : undefined}
        xEnd={xLabels?.[xLabels.length - 1]}
        ticks={[
          { label: fmt(max), topPct: 10 },
          { label: fmt(min), topPct: 95 },
        ]}
      >
        <svg
          viewBox="0 0 100 40"
          preserveAspectRatio="none"
          className={`block w-full ${size === "short" ? "h-11 lg:h-20" : "h-14 lg:h-28"}`}
          role="img"
          aria-label={m.label(label, fmt(avg), fmt(max), unit)}
        >
          {areaPts && <polygon points={areaPts} fill={fill} />}
          <polyline
            points={pts.join(" ")}
            fill="none"
            stroke={color}
            strokeWidth={CHART_TOKENS.strokeWidth.regular}
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </ChartReadout>
    </div>
  );
}
