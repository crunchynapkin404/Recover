import { messagesFor } from "@/lib/i18n/messages";
import { daysAgoYmd } from "@/lib/timezone";
import { getUserTimezone } from "@/lib/user-timezone";
import { getLocale } from "@/lib/i18n/server";
import { and, asc, desc, eq, gte, lte, ne } from "drizzle-orm";
import { ClipboardList, LineChart } from "lucide-react";
import { db, schema } from "@/lib/db";

import { getActivePlan } from "@/lib/active-plan";

import { PmcChart } from "@/components/train/pmc-chart";
import { WeeklyLoadBars } from "@/components/train/weekly-load-bars";
import {
  FitnessStatsRow,
  rampTrendLabel,
} from "@/components/train/fitness-stats-row";
import { RangeTabs } from "@/components/train/range-tabs";

import { EmptyState } from "@/components/ui/empty-state";

import { SeasonTimelineCard } from "@/components/train/season-timeline-card";

import {
  FitnessTiles,
  type FitnessTile,
} from "@/components/train/fitness-tiles";

import { Figure } from "@/lib/uncertainty";

import {
  localYmd,
  seasonTimelinePoints,
  weeklyActivitySummaries,
  weeklyLoads,
  type SeasonTimelinePoint,
} from "@/lib/charts";
import { type TrainHref } from "@/lib/log-href";

import { TrainHeader } from "./train-shared";

// ── Fitness (1e) ──────────────────────────────────────────────────────────

export async function FitnessTab({
  userId,
  href,
  range,
}: {
  userId: string;
  href: TrainHref;
  range: number;
}) {
  const locale = await getLocale();
  const m = messagesFor(locale).train.fitness;
  const timeZone = await getUserTimezone(userId);
  const daysAgo = (n: number) => daysAgoYmd(n, timeZone);
  const wellness = await db.query.wellnessDaily.findMany({
    where: and(
      eq(schema.wellnessDaily.userId, userId),
      gte(schema.wellnessDaily.date, daysAgo(range))
    ),
    orderBy: schema.wellnessDaily.date,
  });

  // The resolved authority for ctl/atl/tsb — the provider's value wins when
  // present, and Recover's native engine fills the gap when it isn't
  // (metrics.ts:43-45). wellness_daily.ctl/.atl is provider-only and stays
  // empty for an athlete with no intervals.icu connection, even though
  // Recover has computed a real fitness trend for them all along. `wellness`
  // above still supplies HRV, resting HR, sleep, weight, eFTP, pMax, W',
  // ramp rate — those genuinely live on wellness_daily and are unaffected.
  const dailyMetrics = await db.query.dailyMetrics.findMany({
    where: and(
      eq(schema.dailyMetrics.userId, userId),
      gte(schema.dailyMetrics.date, daysAgo(range))
    ),
    orderBy: schema.dailyMetrics.date,
  });

  const activities = await db.query.activities.findMany({
    where: and(
      eq(schema.activities.userId, userId),
      ne(schema.activities.provider, "strava")
    ),
    orderBy: desc(schema.activities.startDate),
    limit: 400,
  });

  const weekly = weeklyLoads(
    activities.map((a) => ({
      startDate: a.startDateLocal ?? a.startDate,
      load: a.load,
    })),
    12
  );

  // Season progress — target vs actual load per plan week, moved here from
  // the retired Season tab (see TRAIN_TABS in lib/log-href.ts) along with
  // SeasonTimelineCard below. Its own query, not a reuse of `activities`
  // above: that fetch is a flat rolling window (400 most-recent, `range`
  // days) built for the PMC chart and weekly-load bars, while this one needs
  // activities from the plan's very first materialized week onward, bucketed
  // per week rather than truncated to a lookback — genuinely independent
  // data, so it stays a separate query rather than a reshape of the other.
  const seasonPlan = await getActivePlan(userId);
  let seasonPoints: SeasonTimelinePoint[] = [];
  if (seasonPlan) {
    const seasonMonday = new Date();
    seasonMonday.setHours(0, 0, 0, 0);
    seasonMonday.setDate(
      seasonMonday.getDate() - ((seasonMonday.getDay() + 6) % 7)
    );
    const seasonMondayYmd = localYmd(seasonMonday);

    const seasonWeeks = await db.query.weekPlans.findMany({
      where: and(
        eq(schema.weekPlans.userId, userId),
        eq(schema.weekPlans.planId, seasonPlan.id),
        lte(schema.weekPlans.weekStart, seasonMondayYmd)
      ),
      orderBy: asc(schema.weekPlans.weekStart),
    });

    if (seasonWeeks.length > 0) {
      const firstWeekDate = new Date(`${seasonWeeks[0].weekStart}T00:00:00`);
      const spanWeeks =
        Math.max(
          1,
          Math.floor(
            (seasonMonday.getTime() - firstWeekDate.getTime()) / 604_800_000
          ) + 1
        ) || 1;

      const seasonActivities = await db.query.activities.findMany({
        where: and(
          eq(schema.activities.userId, userId),
          ne(schema.activities.provider, "strava"),
          gte(schema.activities.startDate, firstWeekDate)
        ),
        orderBy: desc(schema.activities.startDate),
        limit: 1000,
      });

      const actualSummaries = weeklyActivitySummaries(
        seasonActivities.map((a) => ({
          startDate: a.startDateLocal ?? a.startDate,
          load: a.load,
          durationS: a.durationS,
          distanceM: a.distanceM,
        })),
        spanWeeks
      );

      seasonPoints = seasonTimelinePoints(
        seasonWeeks.map((w) => ({
          weekStart: w.weekStart,
          targetLoad: w.effectiveTarget,
        })),
        actualSummaries
      );
    }
  }

  // ctl/atl come from the resolved daily_metrics series, not the
  // provider-only wellness_daily one; null means calibrating, never 0.
  const latest = [...dailyMetrics].reverse().find((w) => w.ctl != null);
  const ctl = latest?.ctl ?? null;
  const atl = latest?.atl ?? null;
  const tsb = ctl != null && atl != null ? ctl - atl : null;

  // "▲ +4 in 28d" — CTL against itself four weeks back, only when both ends
  // are real values inside the loaded range.
  const priorCtl = dailyMetrics.find(
    (w) => w.date >= daysAgo(28) && w.ctl != null
  )?.ctl;
  const ctlDelta =
    ctl != null && priorCtl != null ? Math.round(ctl - priorCtl) : null;

  const weekStart = new Date(daysAgo(7));
  const weekLoad = activities
    .filter((a) => (a.startDateLocal ?? a.startDate) >= weekStart)
    .reduce((s, a) => s + (a.load ?? 0), 0);

  const tiles: FitnessTile[] = [
    {
      label: "CTL",
      srLabel: m.fitness,
      value:
        ctl != null
          ? Figure.available(String(Math.round(ctl)), "high")
          : Figure.missingInput("training-load history"),
      color: "var(--chart-1)",
      // A flat block is flat — no arrow, no colour, no implied progress.
      context:
        ctlDelta == null
          ? null
          : ctlDelta === 0
            ? m.levelOver28d
            : m.changeIn28d(ctlDelta),
      // Only a gain is tinted. The flat/negative case takes FitnessTiles'
      // default, which is the --ink-muted text floor: the literal that used
      // to be written here was the same 3.77:1 white-40% the component's own
      // fallback was, so fixing one and not the other would have left the
      // athlete looking at it.
      contextColor:
        ctlDelta != null && ctlDelta > 0 ? "var(--chart-2)" : undefined,
    },
    {
      label: "ATL",
      srLabel: m.fatigue,
      value:
        atl != null
          ? Figure.available(String(Math.round(atl)), "high")
          : Figure.missingInput("training-load history"),
      color: "var(--chart-5)",
      context: weekLoad > 0 ? m.load7d(Math.round(weekLoad)) : null,
    },
    {
      label: "TSB",
      srLabel: m.form,
      value:
        tsb != null
          ? Figure.available(
              `${tsb < 0 ? "−" : ""}${Math.abs(tsb).toFixed(1)}`,
              "high"
            )
          : Figure.missingInput("training-load history"),
      color: "var(--chart-2)",
      context:
        tsb == null
          ? null
          : tsb > 5
            ? m.fresh
            : tsb < -10
              ? m.deepFatigue
              : m.neutralZone,
    },
  ];

  const latestOf = (key: "eftp" | "pMax" | "wPrime" | "rampRate") =>
    [...wellness].reverse().find((w) => w[key] != null)?.[key] ?? null;

  const eftp = latestOf("eftp");
  const pMax = latestOf("pMax");
  const wPrime = latestOf("wPrime");
  const rampLabel = rampTrendLabel(latestOf("rampRate"), locale);

  const fitnessStats: { label: string; value: string }[] = [];
  if (eftp != null) {
    fitnessStats.push({ label: "eFTP", value: `${Math.round(eftp)}W` });
  }
  if (pMax != null) {
    fitnessStats.push({ label: m.maxPower, value: `${Math.round(pMax)}W` });
  }
  if (wPrime != null) {
    fitnessStats.push({
      label: "W'",
      value: `${(wPrime / 1000).toFixed(1)}kJ`,
    });
  }
  if (rampLabel != null) {
    fitnessStats.push({ label: m.ramp, value: rampLabel });
  }

  const hasLoadSeries = dailyMetrics.some((w) => w.ctl != null);

  return (
    <>
      <TrainHeader
        locale={locale}
        tab="fitness"
        href={href}
        action={<RangeTabs active={range} view="training" href={href} />}
      />

      <FitnessTiles tiles={tiles} locale={locale} />

      {/* Desktop (xl): two columns of cards. One column in this order below. */}
      <div className="xl:grid xl:grid-cols-2 xl:items-start xl:gap-x-4">
        <div className="mb-8">
          <SeasonTimelineCard data={seasonPoints} locale={locale} />
        </div>

        {hasLoadSeries ? (
          <section className="glass mb-4 rounded-[18px] p-4">
            {/* showStats off: the tiles above already carry CTL/ATL/TSB. */}
            <PmcChart
              showStats={false}
              locale={locale}
              wellness={dailyMetrics.map((w) => ({
                date: w.date,
                ctl: w.ctl,
                atl: w.atl,
              }))}
            />
            <ul className="mt-3 flex items-center gap-4 border-t border-hairline pt-3">
              {[
                { label: "CTL", dot: "bg-chart-1" },
                { label: "ATL", dot: "bg-chart-5" },
                { label: "TSB", dot: "bg-chart-2" },
              ].map((l) => (
                <li
                  key={l.label}
                  className="flex items-center gap-1.5 text-label font-bold uppercase tracking-wider text-ink-muted"
                >
                  <span
                    aria-hidden
                    className={`h-0.5 w-4 rounded-full ${l.dot}`}
                  />
                  {l.label}
                </li>
              ))}
            </ul>
          </section>
        ) : (
          // Rendered bare, not inside the `.glass` section above: EmptyState's
          // own root is `.glass` (C2, whole-branch review 2 2026-08-13), and
          // nesting it inside another `.glass` wrapper stacks two translucent
          // fills and two blurs into an undeclared compositing ground. Matches
          // how the other four Train call sites of EmptyState already render —
          // bare, in a plain div or a fragment.
          <div className="mb-4">
            <EmptyState icon={LineChart} message={m.noLoadData} />
          </div>
        )}

        {weekly.some((w) => w.load > 0) && (
          <div className="mb-4">
            <WeeklyLoadBars data={weekly} locale={locale} />
          </div>
        )}

        {fitnessStats.length > 0 && (
          <div className="glass mb-10 rounded-[18px] p-4">
            <FitnessStatsRow stats={fitnessStats} />
          </div>
        )}
      </div>

      {!hasLoadSeries && fitnessStats.length === 0 && (
        <div className="mb-10">
          <EmptyState icon={ClipboardList} message={m.connectSource} />
        </div>
      )}
    </>
  );
}
