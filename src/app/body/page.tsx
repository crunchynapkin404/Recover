import { dayEntryOf, type DayEntry } from "@/lib/daily-log";
import { messagesFor } from "@/lib/i18n/messages";
import { formatDate } from "@/lib/i18n/datetime";
import { getLocale } from "@/lib/i18n/server";
import Link from "next/link";
import { and, desc, eq, gte, sql } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { recordSurfaceView } from "@/lib/telemetry";
import { isFirstRun } from "@/lib/first-run";
import { AppShell, shellUser } from "@/components/app-shell";
import { Unavailable } from "@/components/ui/unavailable";
import { BaselineTrendCard } from "@/components/body/baseline-trend-card";
import { SleepNightCard } from "@/components/body/sleep-night-card";
import { SleepHistoryStrip } from "@/components/body/sleep-history-strip";
import { selectNight } from "@/lib/sleep-history";
import { CorrelationRows } from "@/components/body/correlation-rows";
import { LabsHeadline } from "@/components/body/labs-tiles";
import { BodyBatteryCurve } from "@/components/body/body-battery";
import { MilestonesCard } from "@/components/body/milestones-card";
import { JournalForm } from "@/components/body/journal-form";
import { BloodPressureCard } from "@/components/body/blood-pressure-card";
import { HealthUpload } from "@/components/body/health-upload";
import { HealthManualEntry } from "@/components/body/health-manual-entry";
import {
  BiomarkerList,
  type BiomarkerRow,
} from "@/components/body/biomarker-list";
import { EmptyState } from "@/components/ui/empty-state";
import {
  baselineBandFromSeries,
  baselineBandLn,
  baselineBandLinear,
} from "@/lib/charts";
import { BASELINE_WINDOW_DAYS } from "@/lib/readiness";
import { computeTagInsights } from "@/lib/insights/correlations";
import { getMilestones } from "@/lib/insights/milestones";
import { bioAgeFrom, type BioAgeResult } from "@/lib/biological-age";
import { bpTrend } from "@/lib/blood-pressure";
import {
  chronotype,
  sleepConsistency,
  stageBreakdown,
  type SleepNight,
} from "@/lib/sleep-insights";
import {
  computeBodyBattery,
  typicalBedMinutes,
  DEFAULT_WAKE_MINUTES,
  DEFAULT_BED_MINUTES,
} from "@/lib/body-battery";
import { sleepDebtFrom, DEFAULT_SLEEP_NEED_SECS } from "@/lib/sleep-debt";
import {
  buildBodyHref,
  isRange,
  RANGES,
  TRAIN_DEFAULTS,
  BODY_TABS,
  type BodyTab,
} from "@/lib/log-href";
import { BodyTabs } from "@/components/body/body-tabs";
import { RangeTabs } from "@/components/body/range-tabs";
import type { BiomarkerCategory } from "@/lib/health-records";
import { isBaselineExcluded, type DayFlag } from "@/lib/day-flags";
import { calibrationProgress } from "@/lib/calibration";
import { Figure } from "@/lib/uncertainty";
import { HeartPulse, Moon, Gauge } from "lucide-react";

import { daysAgoYmd, getUserTimezone, shiftYmd } from "@/lib/timezone";
export const dynamic = "force-dynamic";

/** Today in the athlete's zone, and the days counted back from it. */
async function athleteDays(userId: string) {
  const today = daysAgoYmd(0, await getUserTimezone(userId));
  return { today, daysAgo: (n: number) => shiftYmd(today, -n) };
}

/** "07:15" → 435; null for anything malformed, never NaN. */
function hhmmToMinutes(v: string): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(v.trim());
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) return null;
  return h * 60 + min;
}

function minsToHhMm(mins: number): string {
  const m = ((Math.round(mins) % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

/**
 * One entry per calendar day across the window, oldest first. Days with no
 * synced row are explicit nulls rather than being omitted — BaselineTrendCard
 * positions points by array index, so a sparse array (missing days silently
 * dropped) compresses sync gaps in x instead of showing them as gaps.
 */
function fillDailyGaps<Row extends { date: string }, T>(
  rows: Row[],
  days: number,
  today: string,
  pick: (row: Row) => T | null
): (T | null)[] {
  const byDate = new Map(rows.map((r) => [r.date, pick(r)]));
  const out: (T | null)[] = [];
  for (let i = days; i >= 0; i--) {
    out.push(byDate.get(shiftYmd(today, -i)) ?? null);
  }
  return out;
}

/**
 * Only HRV and RHR have a stored baseline (daily_metrics carries those two
 * columns and no others), so every other metric's band is computed here from
 * the athlete's own readings — under the readiness engine's own rules: the
 * trailing BASELINE_WINDOW_DAYS, flagged days (ill/travel/altitude) excluded,
 * and the reading the chart shows as "current" left out of what it is being
 * measured against.
 */
function ownBaselineBand<
  Row extends { date: string; dayFlags: DayFlag[] | null },
>(
  rows: Row[],
  today: string,
  pick: (row: Row) => number | null
): { low: number; high: number } | null {
  const history = rows
    .filter(
      (r) =>
        r.date >= shiftYmd(today, -BASELINE_WINDOW_DAYS) &&
        !isBaselineExcluded(r.dayFlags)
    )
    .map(pick)
    .filter((v): v is number => v != null);
  // Rows arrive oldest-first, so the last reading is the current one.
  return baselineBandFromSeries(history.slice(0, -1));
}

export const metadata = { title: "Body" };

export default async function BodyPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; range?: string; night?: string }>;
}) {
  const user = await requireUser();
  const locale = await getLocale();
  const m = messagesFor(locale).body;
  const sp = await searchParams;
  const tab: BodyTab = BODY_TABS.find((t) => t === sp.tab) ?? "trends";
  // After the tab resolves — see the same note in train/page.tsx. Body's four
  // tabs were the least visible surfaces in the app: the IA inventory found
  // exactly one inbound link to /body anywhere, and it deep-links to Journal.
  await recordSurfaceView(user.id, "body", tab);
  const range = isRange(sp.range) ? Number(sp.range) : TRAIN_DEFAULTS.range;
  // Raw URL input — validated against the loaded nights inside SleepTab,
  // never used to build a query.
  const night = sp.night;
  const href = (over: { tab?: BodyTab; range?: number; night?: string }) =>
    buildBodyHref({ tab, range, night }, over);

  // The streak chip is on every segment, so it's fetched once here.
  const milestones = await getMilestones(user.id);

  return (
    <AppShell wide user={shellUser(user)}>
      <header className="mb-5 pt-8">
        <div className="mb-4 flex items-start justify-between gap-3">
          <h1 className="text-title font-bold tracking-[-0.03em]">{m.title}</h1>
          <div className="flex shrink-0 items-center gap-2">
            {milestones.currentStreak > 0 && (
              <span className="rounded-full border border-accent/30 bg-accent/10 px-3 py-1 text-label font-bold text-chart-2">
                {m.streak(milestones.currentStreak)}
              </span>
            )}
            {/* The one link out of Body, and it goes to the numbers BEHIND
                these numbers. /body had exactly one inbound link in the whole
                app before v0.121 and no outbound one; an athlete looking at a
                resting-HR band and thinking "my max HR is wrong" had no path
                from here to the field that sets it. Placed in the existing
                header row rather than a new one — Body ▸ Trends already
                spends two rows of chrome before its first number. */}
            <Link
              href="/settings?open=baselines#baselines"
              className="flex items-center gap-1.5 rounded-full border border-hairline px-3 py-1 text-label font-bold text-ink-muted transition-colors hover:text-ink-primary"
            >
              <Gauge aria-hidden className="size-3.5" />
              {m.baselines}
            </Link>
          </div>
        </div>
        <BodyTabs locale={locale} active={tab} href={href} />
      </header>

      {tab === "trends" ? (
        <TrendsTab userId={user.id} range={range} href={href} />
      ) : tab === "sleep" ? (
        <SleepTab userId={user.id} night={night} href={href} />
      ) : tab === "journal" ? (
        <JournalTab userId={user.id} milestones={milestones} />
      ) : (
        <LabsTab userId={user.id} />
      )}
    </AppShell>
  );
}

// ── Trends ────────────────────────────────────────────────────────────────

async function TrendsTab({
  userId,
  range,
  href,
}: {
  userId: string;
  range: number;
  href: (over: { tab?: BodyTab; range?: number }) => string;
}) {
  const locale = await getLocale();
  const m = messagesFor(locale).body;
  const { today, daysAgo } = await athleteDays(userId);
  // A first-run athlete has never synced or logged anything, in any range —
  // today's rendering said so four times over: once per HRV/RHR/Weight card
  // ("Not enough readings in this range yet.") plus a page-level echo
  // ("No wellness readings in this range yet."). Route them back to the
  // data paths instead, replacing the whole trends section the same way
  // /train and /coach already replace their own dataless content. An
  // established athlete whose *selected range* happens to be empty is a
  // different case entirely (isFirstRun is about all-time history, not the
  // current range) and falls through to the untouched code below, which
  // keeps today's per-card and page-level wording exactly as it is.
  const firstRun: boolean = await isFirstRun(userId);
  if (firstRun) {
    return (
      <div
        data-testid="first-run"
        className="flex min-h-[60svh] items-center justify-center px-6"
      >
        <div className="mx-auto max-w-sm space-y-4 text-center">
          <Unavailable
            locale={locale}
            full
            state={{
              kind: "missing_input",
              needs: "HRV, resting heart rate, and weight readings",
              fix: { label: "Connect a device or log manually", href: "/" },
            }}
          />
        </div>
      </div>
    );
  }

  // Always at least the baseline window, even on the 30d chart: the band is
  // a fixed 60-day reference, so a shorter range must not quietly narrow it
  // to whatever happens to be on screen. fillDailyGaps only reads the days it
  // is asked for, so the extra rows never reach the chart itself.
  const wellness = await db.query.wellnessDaily.findMany({
    where: and(
      eq(schema.wellnessDaily.userId, userId),
      gte(
        schema.wellnessDaily.date,
        daysAgo(Math.max(range, BASELINE_WINDOW_DAYS))
      )
    ),
    orderBy: schema.wellnessDaily.date,
  });

  // HRV and RHR read their baselines from daily_metrics, where the nightly
  // job stores them; the rest are derived from the same rows the chart draws.
  // Either way they're the athlete's own — never a population norm.
  const baseline = await db.query.dailyMetrics.findFirst({
    where: eq(schema.dailyMetrics.userId, userId),
    orderBy: desc(schema.dailyMetrics.date),
  });

  const hrvBand =
    baseline?.hrvBaselineMean != null && baseline?.hrvBaselineSd != null
      ? baselineBandLn(baseline.hrvBaselineMean, baseline.hrvBaselineSd)
      : null;
  const rhrBand =
    baseline?.rhrBaselineMean != null && baseline?.rhrBaselineSd != null
      ? baselineBandLinear(baseline.rhrBaselineMean, baseline.rhrBaselineSd)
      : null;

  // Which optional cards render is a question about the chosen range, not
  // about the baseline window — a VO2max reading from 50 days ago must not
  // put an empty card on the 30d view.
  const inRange = wellness.filter((w) => w.date >= daysAgo(range));

  return (
    <div className="pb-10">
      <RangeTabs active={range} ranges={RANGES} href={href} />

      {/* Desktop (xl): the trends side by side, so a dip in one can be read
        against the others without scrolling. */}
      <div className="xl:grid xl:grid-cols-2 xl:gap-x-4">
        <BaselineTrendCard
          endDate={today}
          locale={locale}
          title={m.trends.hrv}
          values={fillDailyGaps(wellness, range, today, (w) => w.hrvMs)}
          band={hrvBand}
          tone="recovery"
          unit="ms"
        />
        <BaselineTrendCard
          endDate={today}
          locale={locale}
          title={m.trends.restingHr}
          values={fillDailyGaps(wellness, range, today, (w) => w.restingHr)}
          band={rhrBand}
          tone="cardiac"
          unit="bpm"
        />
        <BaselineTrendCard
          endDate={today}
          locale={locale}
          title={m.trends.weight}
          values={fillDailyGaps(wellness, range, today, (w) => w.weightKg)}
          band={ownBaselineBand(wellness, today, (w) => w.weightKg)}
          tone="body"
          unit="kg"
          decimals={1}
        />
        {inRange.some((w) => w.vo2max != null) && (
          <BaselineTrendCard
            endDate={today}
            locale={locale}
            title={m.trends.vo2max}
            values={fillDailyGaps(wellness, range, today, (w) => w.vo2max)}
            band={ownBaselineBand(wellness, today, (w) => w.vo2max)}
            tone="output"
            unit="ml/kg/min"
            decimals={1}
          />
        )}
        {inRange.some((w) => w.bloodOxygenPct != null) && (
          <BaselineTrendCard
            endDate={today}
            locale={locale}
            title={m.trends.bloodOxygen}
            values={fillDailyGaps(
              wellness,
              range,
              today,
              (w) => w.bloodOxygenPct
            )}
            band={ownBaselineBand(wellness, today, (w) => w.bloodOxygenPct)}
            tone="cardiac"
            unit="%"
          />
        )}
        {inRange.some((w) => w.wristTempC != null) && (
          <BaselineTrendCard
            endDate={today}
            locale={locale}
            title={m.trends.wristTemp}
            values={fillDailyGaps(wellness, range, today, (w) => w.wristTempC)}
            band={ownBaselineBand(wellness, today, (w) => w.wristTempC)}
            tone="body"
            unit="°C"
            decimals={1}
          />
        )}
        {inRange.some((w) => w.bmi != null) && (
          <BaselineTrendCard
            endDate={today}
            locale={locale}
            title={m.trends.bmi}
            values={fillDailyGaps(wellness, range, today, (w) => w.bmi)}
            band={ownBaselineBand(wellness, today, (w) => w.bmi)}
            tone="body"
            unit=""
            decimals={1}
          />
        )}
        {inRange.some((w) => w.leanMassKg != null) && (
          <BaselineTrendCard
            endDate={today}
            locale={locale}
            title={m.trends.leanMass}
            values={fillDailyGaps(wellness, range, today, (w) => w.leanMassKg)}
            band={ownBaselineBand(wellness, today, (w) => w.leanMassKg)}
            tone="body"
            unit="kg"
            decimals={1}
          />
        )}
        {inRange.some((w) => w.waistCm != null) && (
          <BaselineTrendCard
            endDate={today}
            locale={locale}
            title={m.trends.waist}
            values={fillDailyGaps(wellness, range, today, (w) => w.waistCm)}
            band={ownBaselineBand(wellness, today, (w) => w.waistCm)}
            tone="body"
            unit="cm"
            decimals={1}
          />
        )}
        {inRange.some((w) => w.respiratoryRate != null) && (
          <BaselineTrendCard
            endDate={today}
            locale={locale}
            title={m.trends.respiratoryRate}
            values={fillDailyGaps(
              wellness,
              range,
              today,
              (w) => w.respiratoryRate
            )}
            band={ownBaselineBand(wellness, today, (w) => w.respiratoryRate)}
            tone="cardiac"
            unit="br/min"
            decimals={1}
          />
        )}
        {inRange.some((w) => w.sleepingHr != null) && (
          <BaselineTrendCard
            endDate={today}
            locale={locale}
            title={m.trends.sleepingHr}
            values={fillDailyGaps(wellness, range, today, (w) => w.sleepingHr)}
            band={ownBaselineBand(wellness, today, (w) => w.sleepingHr)}
            tone="cardiac"
            unit="bpm"
          />
        )}
        {inRange.some((w) => w.hrvSdnnMs != null) && (
          <BaselineTrendCard
            endDate={today}
            locale={locale}
            title={m.trends.hrvSdnn}
            values={fillDailyGaps(wellness, range, today, (w) => w.hrvSdnnMs)}
            band={ownBaselineBand(wellness, today, (w) => w.hrvSdnnMs)}
            tone="recovery"
            unit="ms"
          />
        )}
        {/* "Readiness score" (not "Readiness") — /plan already uses
          EventReadiness for a race's demand, a different concept. */}
        {inRange.some((w) => w.readiness != null) && (
          <BaselineTrendCard
            endDate={today}
            locale={locale}
            title={m.trends.readiness}
            values={fillDailyGaps(wellness, range, today, (w) => w.readiness)}
            band={ownBaselineBand(wellness, today, (w) => w.readiness)}
            tone="recovery"
            unit=""
          />
        )}
        {inRange.some((w) => w.steps != null) && (
          <BaselineTrendCard
            endDate={today}
            locale={locale}
            title={m.trends.steps}
            values={fillDailyGaps(wellness, range, today, (w) => w.steps)}
            band={ownBaselineBand(wellness, today, (w) => w.steps)}
            tone="output"
            unit=""
          />
        )}
        {inRange.some((w) => w.hydrationL != null) && (
          <BaselineTrendCard
            endDate={today}
            locale={locale}
            title={m.trends.hydration}
            values={fillDailyGaps(wellness, range, today, (w) => w.hydrationL)}
            band={ownBaselineBand(wellness, today, (w) => w.hydrationL)}
            tone="body"
            unit="L"
            decimals={1}
          />
        )}
      </div>

      {inRange.length === 0 && (
        <EmptyState icon={HeartPulse} message={m.noReadings} />
      )}
    </div>
  );
}

// ── Sleep ─────────────────────────────────────────────────────────────────

async function SleepTab({
  userId,
  night,
  href,
}: {
  userId: string;
  night: string | undefined;
  href: (over: { tab?: BodyTab; range?: number; night?: string }) => string;
}) {
  const locale = await getLocale();
  const m = messagesFor(locale).body;
  const { today, daysAgo } = await athleteDays(userId);
  const wellness = await db.query.wellnessDaily.findMany({
    where: and(
      eq(schema.wellnessDaily.userId, userId),
      gte(schema.wellnessDaily.date, daysAgo(90))
    ),
    orderBy: schema.wellnessDaily.date,
  });

  const prefs = await db.query.bodyPrefs.findFirst({
    where: eq(schema.bodyPrefs.userId, userId),
  });

  const nights: SleepNight[] = wellness.map((w) => ({
    date: w.date,
    sleepSecs: w.sleepSecs,
    sleepDeepSecs: w.sleepDeepSecs,
    sleepRemSecs: w.sleepRemSecs,
    sleepLightSecs: w.sleepLightSecs,
    sleepAwakeSecs: w.sleepAwakeSecs,
    bedStart: w.bedStart,
    bedEnd: w.bedEnd,
  }));

  // v0.35: which night is on screen. `night` is raw URL input; selectNight
  // only honours it by matching a night already loaded.
  const { selected: shownNight, recent, index } = selectNight(nights, night);
  const isLatest = index === recent.length - 1;

  const stages = shownNight ? stageBreakdown(shownNight) : null;
  // "Your provider doesn't send stages" is only true when NO night has them.
  // Otherwise this night simply hasn't had its stages written yet, which is
  // routine: the Companion writes a night's duration before its stages.
  const stagesUnsupported = !nights.some((n) => n.sleepDeepSecs != null);
  const consistency = sleepConsistency(
    nights.filter((n) => n.date >= daysAgo(30))
  );
  const chrono = chronotype(nights);

  const bedWindow =
    shownNight?.bedStart != null && shownNight?.bedEnd != null
      ? {
          start: minsToHhMm(
            shownNight.bedStart.getHours() * 60 +
              shownNight.bedStart.getMinutes()
          ),
          end: minsToHhMm(
            shownNight.bedEnd.getHours() * 60 + shownNight.bedEnd.getMinutes()
          ),
        }
      : null;

  // Recommended bedtime tonight — calls the same owner, sleepDebtFrom(), as
  // the sleep vital's debt delta on Today. The two can't disagree by
  // construction now: there is one function that owns this computation,
  // not two call sites that happen to agree today.
  const debt = sleepDebtFrom(wellness, prefs ?? null, daysAgo(0));

  // Body battery — modelled, and labelled as such by the component itself.
  const todayYmd = daysAgo(0);
  const todayActivities = await db.query.activities.findMany({
    where: and(
      eq(schema.activities.userId, userId),
      // COALESCE at the SQL level, not just in JS: a plain
      // gte(startDateLocal, ...) would silently drop every pre-migration row
      // (startDateLocal is a nullable, not-yet-backfilled column — NULL >= x
      // is NULL/false in SQL), excluding them from the window entirely
      // rather than falling back to startDate.
      gte(
        sql`coalesce(${schema.activities.startDateLocal}, ${schema.activities.startDate})`,
        new Date(`${todayYmd}T00:00:00`)
      )
    ),
  });
  const todayMetric = await db.query.dailyMetrics.findFirst({
    where: eq(schema.dailyMetrics.userId, userId),
    orderBy: desc(schema.dailyMetrics.date),
  });
  // The waking window comes from the athlete's own schedule (wake time +
  // typical sleep need), never from tonight's debt-repayment bedtime — being
  // in debt must not silently compress the modelled day. A malformed
  // wakeTime degrades to the defaults instead of feeding NaN into the curve.
  const parsedWake = prefs?.wakeTime ? hhmmToMinutes(prefs.wakeTime) : null;
  const wakeMinutes = parsedWake ?? DEFAULT_WAKE_MINUTES;
  const bedMinutes =
    parsedWake != null
      ? typicalBedMinutes(
          wakeMinutes,
          prefs?.sleepNeedSecs ?? DEFAULT_SLEEP_NEED_SECS
        )
      : DEFAULT_BED_MINUTES;

  const now = new Date();
  const battery = computeBodyBattery({
    readiness: todayMetric?.readiness ?? null,
    wakeMinutes,
    bedMinutes,
    activities: todayActivities.map((a) => ({
      startMinutes:
        (a.startDateLocal ?? a.startDate).getHours() * 60 +
        (a.startDateLocal ?? a.startDate).getMinutes(),
      durationMin: (a.durationS ?? 0) / 60,
      load: a.load ?? 0,
    })),
    nowMinutes: now.getHours() * 60 + now.getMinutes(),
    // v0.63 gave computeBodyBattery a sleep-debt penalty and a "sleep debt"
    // tag, then never passed the value — both were dead in production while
    // `debt` sat computed 40 lines above.
    sleepDebtSecs: debt.debtSecs,
  });
  // Same "day N of 14" count Today's hero uses (calibrationProgress reads
  // the readiness baseline signal, not the battery model itself).
  const batteryCalibration = calibrationProgress(
    wellness.map((w) => ({
      hrvMs: w.hrvMs,
      restingHr: w.restingHr,
      hrvSdnnMs: w.hrvSdnnMs,
    }))
  );
  // remaining > 0 mirrors Today hero's own gate (band === "calibrating" &&
  // calibration.remaining > 0): readiness is null both during genuine
  // first-run calibration AND for an already-calibrated athlete who simply
  // has no HRV/RHR reading today. Only the first is "calibrating" — the
  // second is a same-vocabulary missing-input gap, not a false "day 14 of
  // 14" claim to a veteran athlete.
  const batteryFigure: Figure<number> =
    battery.current != null
      ? Figure.available(battery.current, "high")
      : batteryCalibration.remaining > 0
        ? Figure.calibrating(
            batteryCalibration.daysWithSignal,
            batteryCalibration.target,
            "days"
          )
        : Figure.missingInput("an HRV or resting-heart-rate reading for today");

  return (
    <div className="pb-10">
      {/* Desktop (xl): last night on the left, the trends beside it. */}
      <div className="xl:grid xl:grid-cols-2 xl:items-start xl:gap-x-4">
        <div>
          <SleepHistoryStrip
            locale={locale}
            nights={recent}
            selectedDate={shownNight?.date ?? null}
            href={(d) => href({ night: d })}
          />

          <SleepNightCard
            locale={locale}
            totalSecs={shownNight?.sleepSecs ?? null}
            stages={
              stages
                ? {
                    deepSecs: stages.deepSecs,
                    remSecs: stages.remSecs,
                    lightSecs: stages.lightSecs,
                    awakeSecs: stages.awakeSecs,
                  }
                : null
            }
            bedWindow={bedWindow}
            heading={
              isLatest
                ? m.lastNight
                : shownNight
                  ? formatDate(shownNight.date, locale)
                  : m.noSleepRecorded
            }
            prevHref={
              index > 0 ? href({ night: recent[index - 1].date }) : undefined
            }
            nextHref={
              index >= 0 && index < recent.length - 1
                ? // Stepping back to the newest night clears the param rather than
                  // pinning it, so the URL returns to its default shape.
                  index + 1 === recent.length - 1
                  ? href({ night: "" })
                  : href({ night: recent[index + 1].date })
                : undefined
            }
            stagesUnsupported={stagesUnsupported}
            bedtimeTonight={isLatest ? debt.bedtime : null}
          />

          {(consistency != null || chrono) && (
            <div className="glass mb-3 flex flex-wrap items-baseline gap-x-5 gap-y-1 rounded-[18px] px-4 py-3">
              {/* 30-day aggregates: they describe the athlete's rhythm, not the
              night selected above, so they live outside that card. */}
              {consistency != null && (
                <span className="text-label text-ink-muted">
                  {m.consistency}{" "}
                  <strong className="font-bold text-ink-secondary">
                    {Math.round(consistency.score)}
                  </strong>
                </span>
              )}
              {chrono && (
                <span className="text-label text-ink-muted">
                  {m.chronotype}{" "}
                  <strong className="font-bold text-ink-secondary">
                    {m.midpoint(chrono.midpointHhMm)}
                  </strong>
                </span>
              )}
              <span className="text-label text-ink-muted">
                {m.last30Nights}
              </span>
            </div>
          )}
        </div>
        <div>
          <BaselineTrendCard
            endDate={today}
            locale={locale}
            title={m.trends.sleepDuration}
            values={fillDailyGaps(wellness, 90, today, (w) =>
              w.sleepSecs != null ? w.sleepSecs / 3600 : null
            )}
            band={ownBaselineBand(wellness, today, (w) =>
              w.sleepSecs != null ? w.sleepSecs / 3600 : null
            )}
            tone="recovery"
            unit="h"
            decimals={1}
          />

          {wellness.some((w) => w.sleepScore != null) && (
            <BaselineTrendCard
              endDate={today}
              locale={locale}
              title={m.trends.sleepScore}
              values={fillDailyGaps(wellness, 90, today, (w) => w.sleepScore)}
              band={ownBaselineBand(wellness, today, (w) => w.sleepScore)}
              tone="recovery"
              unit=""
            />
          )}

          <BodyBatteryCurve
            current={batteryFigure}
            points={battery.points}
            tags={battery.tags}
            checkpoints={battery.checkpoints}
          />

          {wellness.every((w) => w.sleepSecs == null) && (
            <EmptyState icon={Moon} message={m.noSleepData} />
          )}
        </div>
      </div>
    </div>
  );
}

// ── Journal ───────────────────────────────────────────────────────────────

async function JournalTab({
  userId,
  milestones,
}: {
  userId: string;
  milestones: Awaited<ReturnType<typeof getMilestones>>;
}) {
  const { daysAgo } = await athleteDays(userId);
  const locale = await getLocale();
  const latest = await db.query.wellnessDaily.findFirst({
    where: eq(schema.wellnessDaily.userId, userId),
    orderBy: desc(schema.wellnessDaily.date),
  });

  // Five days back so the form can restore a day the athlete missed.
  const recentEntries = await db.query.wellnessDaily.findMany({
    where: and(
      eq(schema.wellnessDaily.userId, userId),
      gte(schema.wellnessDaily.date, daysAgo(4))
    ),
    orderBy: desc(schema.wellnessDaily.date),
  });

  // Only days the athlete logged: a row that holds nothing but synced
  // vitals is not an entry (see dayEntryOf).
  const entriesByDate: Record<string, DayEntry> = {};
  for (const row of recentEntries) {
    const entry = dayEntryOf(row);
    if (entry) entriesByDate[row.date] = entry;
  }

  const activeConnection = await db.query.connections.findFirst({
    where: and(
      eq(schema.connections.userId, userId),
      eq(schema.connections.status, "active")
    ),
    columns: { id: true },
  });

  const insights = await computeTagInsights(userId);
  const journalPrefsRow = await db.query.journalPrefs.findFirst({
    where: eq(schema.journalPrefs.userId, userId),
    columns: { usualBehaviorTags: true },
  });

  return (
    <div className="pb-10 xl:max-w-3xl">
      <CorrelationRows locale={locale} insights={insights} />

      {/* The daily log. The check-in sheet on Today is this same form for
          today (see CheckinSheet); here it can also reach the last five
          days. */}
      <JournalForm
        syncedHrv={latest?.hrvMs ?? null}
        syncedRhr={latest?.restingHr ?? null}
        syncedWeight={latest?.weightKg ?? null}
        syncedSleepHours={
          latest?.sleepSecs != null ? latest.sleepSecs / 3600 : null
        }
        entriesByDate={entriesByDate}
        hasActiveConnection={!!activeConnection}
        usualTags={journalPrefsRow?.usualBehaviorTags ?? []}
      />

      <div className="mt-6">
        {/* The page header's chip already carries the streak (v0.102 task 6
            removed the journal form's own duplicate) — this card shows the
            rest of the milestones only. */}
        <MilestonesCard locale={locale} {...milestones} hideStreak />
      </div>
    </div>
  );
}

// ── Labs ──────────────────────────────────────────────────────────────────

async function LabsTab({ userId }: { userId: string }) {
  const { daysAgo } = await athleteDays(userId);
  const locale = await getLocale();
  const [biomarkerRows, wellness, prefs] = await Promise.all([
    db.query.biomarkers.findMany({
      where: eq(schema.biomarkers.userId, userId),
      orderBy: desc(schema.biomarkers.measuredAt),
    }),
    db.query.wellnessDaily.findMany({
      where: and(
        eq(schema.wellnessDaily.userId, userId),
        gte(schema.wellnessDaily.date, daysAgo(90))
      ),
      orderBy: schema.wellnessDaily.date,
    }),
    db.query.bodyPrefs.findFirst({
      where: eq(schema.bodyPrefs.userId, userId),
    }),
  ]);

  // Latest value per biomarker + the prior one for a direction arrow.
  const byName = new Map<string, typeof biomarkerRows>();
  for (const b of biomarkerRows) {
    const list = byName.get(b.name) ?? [];
    list.push(b);
    byName.set(b.name, list);
  }
  const latest: BiomarkerRow[] = [];
  for (const list of byName.values()) {
    const sorted = [...list].sort((a, b) =>
      b.measuredAt.localeCompare(a.measuredAt)
    );
    const cur = sorted[0];
    latest.push({
      name: cur.name,
      displayName: cur.displayName,
      category: cur.category as BiomarkerCategory,
      value: cur.value,
      unit: cur.unit,
      measuredAt: cur.measuredAt,
      source: cur.source,
      prevValue: sorted[1]?.value ?? null,
    });
  }

  const trend = bpTrend(
    wellness.map((w) => ({
      date: w.date,
      systolic: w.systolic,
      diastolic: w.diastolic,
    }))
  );

  const bioAgeResult = bioAgeFrom(wellness, prefs ?? null, daysAgo(0));
  // A deterministic formula over already-known signals, same reasoning
  // correlationFigure and the CTL/ATL/TSB tiles already use — never a
  // modelled interval, so "high" throughout.
  const bioAge: Figure<BioAgeResult> =
    "insufficient" in bioAgeResult
      ? Figure.missingInput(bioAgeResult.missing.join(", "))
      : Figure.available(bioAgeResult, "high");

  return (
    <div className="space-y-4 pb-10 xl:max-w-3xl">
      <LabsHeadline
        locale={locale}
        bioAge={bioAge}
        biomarkerCount={latest.length}
        lastDraw={biomarkerRows[0]?.measuredAt ?? null}
      />
      <BloodPressureCard locale={locale} trend={trend} />
      <BiomarkerList locale={locale} rows={latest} />
      {/* Entry, not reading — folded, and last. */}
      <HealthUpload />
      <HealthManualEntry birthYear={prefs?.birthYear ?? null} />
    </div>
  );
}
