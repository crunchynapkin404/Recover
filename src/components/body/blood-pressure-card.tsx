import { messagesFor } from "@/lib/i18n/messages";
import type { Locale } from "@/lib/i18n/locale";
import type { BpTrend, BpCategory } from "@/lib/blood-pressure";

interface Props {
  trend: BpTrend | null;
  locale?: Locale;
}

const BAND_COLOR: Record<BpCategory, string> = {
  normal: "text-chart-2",
  elevated: "text-chart-3",
  stage1: "text-chart-3",
  stage2: "text-chart-5",
  crisis: "text-chart-5",
};

/**
 * Blood-pressure card (v0.13). Latest classification against the ACC/AHA
 * bands plus the recent average and direction. Renders nothing when there
 * are too few readings — the parent hides it.
 */
export function BloodPressureCard({ trend, locale }: Props) {
  if (!trend) return null;
  const m = messagesFor(locale).body.bp;
  return (
    <div className="glass rounded-[2rem] p-6">
      <div className="flex items-center justify-between">
        <span className="label-micro">{m.title}</span>
        <span className="text-label text-ink-muted">
          {m.readings(trend.readings)} · {m.direction[trend.direction]}
        </span>
      </div>
      <div className="mt-3 flex items-baseline gap-2">
        <span className="text-figure font-bold font-numeric text-ink-primary">
          {trend.latest.systolic}/{trend.latest.diastolic}
        </span>
        <span className="text-label text-ink-muted">mmHg</span>
      </div>
      <p
        className={`mt-1 text-caption font-bold ${BAND_COLOR[trend.latest.category]}`}
      >
        {trend.latest.label}
      </p>
      <p className="mt-2 text-caption text-ink-muted">
        {m.recentAverage(trend.avgSystolic, trend.avgDiastolic)}
      </p>
    </div>
  );
}
