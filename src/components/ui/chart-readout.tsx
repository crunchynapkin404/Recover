"use client";

import { useState, type PointerEvent, type ReactNode } from "react";

export interface ReadoutSeries {
  /** Named when the chart draws more than one line. */
  label?: string;
  /** A CSS colour, the same one the line is drawn in. */
  color: string;
  /** One formatted value per point, oldest first; null is a gap. */
  values: readonly (string | null)[];
}

export interface ReadoutTick {
  label: string;
  /** Distance from the top of the chart, 0 to 100. */
  topPct: number;
}

/**
 * What a hand-rolled SVG chart could not say on its own: a scale, where the
 * x axis starts and ends, and the value at one point.
 *
 * The charts stay server-rendered SVG, stretched with
 * `preserveAspectRatio="none"`, which is why none of this is drawn inside
 * them: text in a stretched SVG stretches too. The scale sits in a gutter at
 * the right, the axis ends under the chart, and the readout follows the
 * mouse on desktop. On a phone a tap picks the point and the readout stays
 * until the next tap: nothing here sets `touch-action`, because that would
 * take pinch-zoom away (tests/viewport-zoom-guard.test.ts).
 *
 * Every string arrives formatted, so the locale and the unit stay decided
 * on the server and this component only picks an index.
 */
export function ChartReadout({
  children,
  series,
  xLabels,
  ticks,
  xStart,
  xEnd,
}: {
  /** The chart itself: one `<svg className="… w-full">`. */
  children: ReactNode;
  series: readonly ReadoutSeries[];
  /** One label per point (a date, an elapsed time). */
  xLabels?: readonly string[];
  ticks?: readonly ReadoutTick[];
  xStart?: string;
  xEnd?: string;
}) {
  const [index, setIndex] = useState<number | null>(null);
  const n = Math.max(...series.map((s) => s.values.length), 0);

  const pick = (e: PointerEvent<HTMLDivElement>) => {
    if (n < 2) return;
    const box = e.currentTarget.getBoundingClientRect();
    if (box.width <= 0) return;
    const ratio = Math.min(1, Math.max(0, (e.clientX - box.left) / box.width));
    setIndex(Math.round(ratio * (n - 1)));
  };
  const clear = (e: PointerEvent<HTMLDivElement>) => {
    // A finger leaves the moment it lifts; clearing then would show the
    // value for the length of a tap.
    if (e.pointerType === "mouse") setIndex(null);
  };

  const leftPct = index != null && n > 1 ? (index / (n - 1)) * 100 : 0;
  const shown =
    index != null
      ? series
          .map((s) => ({ ...s, value: s.values[index] ?? null }))
          .filter((s) => s.value != null)
      : [];
  const xLabel = index != null ? xLabels?.[index] : undefined;
  // The readout hangs from the pointer on whichever side has room.
  const flip = leftPct > 60;

  return (
    <div data-chart-readout>
      <div className="flex items-stretch gap-2">
        <div
          className="relative min-w-0 flex-1"
          onPointerDown={pick}
          onPointerMove={pick}
          onPointerLeave={clear}
          onPointerCancel={clear}
        >
          {children}
          {index != null && (shown.length > 0 || xLabel) && (
            <div aria-hidden className="pointer-events-none absolute inset-0">
              <div
                className="absolute inset-y-0 w-px bg-ink-muted"
                style={{ left: `${leftPct}%` }}
              />
              <div
                className={`absolute top-0 rounded-lg border border-hairline bg-surface-overlay px-2 py-1 text-label whitespace-nowrap text-ink-primary shadow-sm ${
                  flip ? "-translate-x-full" : ""
                }`}
                style={{
                  left: `${leftPct}%`,
                  marginLeft: flip ? "-6px" : "6px",
                }}
              >
                {xLabel && <span className="text-ink-muted">{xLabel}</span>}
                {shown.map((s, i) => (
                  <span
                    key={i}
                    className={`font-numeric font-bold ${xLabel || i > 0 ? "ml-2" : ""}`}
                  >
                    {series.length > 1 && (
                      <span
                        className="mr-1 inline-block size-2 rounded-full align-middle"
                        style={{ background: s.color }}
                      />
                    )}
                    {s.label && series.length > 1 && (
                      <span className="mr-1 font-normal text-ink-muted">
                        {s.label}
                      </span>
                    )}
                    {s.value}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
        {ticks && ticks.length > 0 && (
          <div
            aria-hidden
            className="relative w-9 shrink-0 font-numeric text-label text-ink-muted"
          >
            {ticks.map((t) => (
              <span
                key={t.label + t.topPct}
                className="absolute left-0 -translate-y-1/2 whitespace-nowrap"
                style={{ top: `${Math.min(94, Math.max(6, t.topPct))}%` }}
              >
                {t.label}
              </span>
            ))}
          </div>
        )}
      </div>
      {(xStart || xEnd) && (
        <div
          aria-hidden
          className={`mt-1 flex justify-between text-label text-ink-muted ${
            ticks && ticks.length > 0 ? "mr-11" : ""
          }`}
        >
          <span>{xStart}</span>
          <span>{xEnd}</span>
        </div>
      )}
    </div>
  );
}
