import { rememberLocale } from "@/lib/i18n/remember";
import { reasonText } from "@/lib/i18n/reasons";
import { messagesFor, type Messages } from "@/lib/i18n/messages";
import { formatWeekday, formatWeekdayDay } from "@/lib/i18n/datetime";
import { getLocale } from "@/lib/i18n/server";
import Link from "next/link";
import { and, desc, eq, gte, ne } from "drizzle-orm";
import { Sparkles, User } from "lucide-react";
import { db, schema } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { recordSurfaceView } from "@/lib/telemetry";
import { getActivePlan } from "@/lib/active-plan";
import { isFirstRun } from "@/lib/first-run";
import { missingAnchors } from "@/lib/anchors-needed";
import { describeReadingAge } from "@/lib/today/reading-age";
import { Figure } from "@/lib/uncertainty";
import { AppShell, shellUser, avatarInitial } from "@/components/app-shell";
import { PullToRefresh } from "@/components/today/pull-to-refresh";
import { SyncChip } from "@/components/today/sync-chip";
import { getLatestMorningInsight } from "@/lib/morning-insight";
import { dayAdherence } from "@/lib/week-plan/day-adherence";
import { plannedMins } from "@/lib/week-plan/fill";
import {
  getCurrentWeekPlan,
  listAdjustments,
  planConstraints,
} from "@/lib/week-plan/service";
import { assembleWeeklyTarget } from "@/lib/week-plan/volume-inputs";
import { availableMins } from "@/lib/week-plan/fill";
import { raceCard } from "@/lib/race/outlook";
import type { Band } from "@/lib/readiness";
import { formatSleepDebt, sleepDebtFrom } from "@/lib/sleep-debt";
import { buildHrvTile } from "@/lib/today/hrv-tile";
import { debriefLineFor } from "@/lib/today/day-log";
import { sparkPath } from "@/lib/sparkline";
import {
  calibrationProgress,
  CALIBRATION_TARGET_DAYS,
} from "@/lib/calibration";
import {
  hasDayLog,
  previewStateFrom,
  resolveTodayState,
} from "@/lib/today/state";
import {
  BLOCK_ORDER,
  MORNING_LEAD_COUNT,
  MORNING_LEFT_COLUMN,
  type TodayBlockKey,
} from "@/lib/today/block-order";
import { getCachedActivityDetail } from "@/lib/activity-streams";
import {
  JustLandedCard,
  streamPath,
  type JustLandedStream,
} from "@/components/today/just-landed-card";
import { DayLogCard } from "@/components/today/day-log-card";
import { BedtimeCard } from "@/components/today/bedtime-card";
import { formatDuration } from "@/lib/format";
import { activityStats, activityMeta } from "@/lib/activity-stats";
import { AnchorPrompt } from "@/components/today/anchor-prompt";
import { CalibrationProgress } from "@/components/today/calibration-progress";
import { TodayHero, fmtTsb } from "@/components/today/today-hero";
import { VitalsGrid, type VitalTile } from "@/components/today/vitals-grid";
import { SessionCard } from "@/components/today/session-card";
import { DebriefChip } from "@/components/today/debrief-chip";
import { RaceChip } from "@/components/today/race-chip";
import { CoachBrief } from "@/components/today/coach-brief";
import { SheetHost, TODAY_SHEETS } from "@/components/today/sheet-host";
import { WeekRow } from "@/components/today/week-row";
import { listInboxItems } from "@/lib/coach-inbox";

function daysAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}

function greetingLine(m: Messages["today"]["greeting"]): string {
  const h = new Date().getHours();
  if (h < 12) return m.morning;
  if (h < 17) return m.afternoon;
  return m.evening;
}

/** Decimal hours → "7:12" for the sleep vital. */
function hoursToClock(hours: number): string {
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  return `${h}:${String(m).padStart(2, "0")}`;
}

// `absolute`, because a title template only applies to CHILD segments and
// this page sits in the same segment as the layout that declares it.
export const metadata = { title: { absolute: "Today · Recover" } };

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ sheet?: string; activity?: string; state?: string }>;
}) {
  const locale = await getLocale();
  const m = messagesFor(locale).today;
  const user = await requireUser();
  // The coach writes the morning brief with no request to read a language
  // from; Today is the page every athlete opens, so the copy is kept here.
  await rememberLocale(user.id, locale);
  await recordSurfaceView(user.id, "today");
  // Sheet state lives in the URL so the morning and post-ride pushes can
  // deep-link straight into an open sheet, and Back closes it.
  const { sheet, activity: sheetActivity, state } = await searchParams;

  const allConnections = await db.query.connections.findMany({
    where: eq(schema.connections.userId, user.id),
    columns: { lastSyncAt: true },
  });
  const lastSyncAt =
    allConnections
      .map((c) => c.lastSyncAt)
      .filter((d): d is Date => d != null)
      .sort((a, b) => b.getTime() - a.getTime())[0]
      ?.toISOString() ?? null;

  const wellness = await db.query.wellnessDaily.findMany({
    where: and(
      eq(schema.wellnessDaily.userId, user.id),
      gte(schema.wellnessDaily.date, daysAgo(90))
    ),
    orderBy: schema.wellnessDaily.date,
  });

  const insight = await getLatestMorningInsight(user.id);

  // v0.9.2 living week — today's slot + latest adjustment, or nothing.
  //
  // getCurrentWeekPlan, not getOpenWeekPlan: a week that has ended is not
  // this one. `todaySlot` below was already safe (it matches on the date, so a
  // stale week simply has no row for today), but `otherDays` would have listed
  // last week's days as the rest of this one. Passing the null through to
  // raceCard is also right — it reads an explicit null as "no week" and
  // declines to forecast, rather than projecting from a week already over.
  const weekPlan = await getCurrentWeekPlan(user.id);
  const todayDate = new Date();
  const todayYmd = `${todayDate.getFullYear()}-${String(todayDate.getMonth() + 1).padStart(2, "0")}-${String(todayDate.getDate()).padStart(2, "0")}`;
  const todaySlot = weekPlan?.days.find((d) => d.date === todayYmd) ?? null;
  // How closely today matched what the plan asked. Reported only — nothing in
  // the engine reads it. Rendered on the done line, and only when the athlete
  // has said the session happened, which is what puts the card in that state.
  const todayAdherence =
    weekPlan && todaySlot
      ? dayAdherence({
          effectiveTarget: weekPlan.effectiveTarget,
          materializedMins: weekPlan.materializedMins,
          plannedMins: plannedMins([todaySlot]),
          actualLoad: todaySlot.actualLoad ?? null,
        })
      : null;
  const todayReason = weekPlan
    ? ((await listAdjustments(weekPlan.id))
        .filter((a) => a.date === todayYmd)
        .at(-1)?.reason ?? null)
    : null;
  const todayAdjustment =
    todayReason != null ? reasonText(todayReason, locale) : null;
  const otherDays = weekPlan
    ? weekPlan.days
        .filter((o) => o.date !== todayYmd)
        .map((o) => ({
          date: o.date,
          workoutCount: o.workouts.length,
          isRace: o.status === "race",
        }))
    : [];

  // ── Next race (v0.14) ──────────────────────────────────────────────────
  // Form-only projection, never called "readiness" — HRV/RHR can't be
  // forecast, so the band is an honest form outlook, not a score.
  // Owner: src/lib/race/outlook.ts (v0.87).
  const card = await raceCard(user.id, todayDate, weekPlan);

  const metrics = await db.query.dailyMetrics.findMany({
    where: and(
      eq(schema.dailyMetrics.userId, user.id),
      gte(schema.dailyMetrics.date, daysAgo(30))
    ),
    orderBy: schema.dailyMetrics.date,
  });

  const bodyPrefsRow = await db.query.bodyPrefs.findFirst({
    where: eq(schema.bodyPrefs.userId, user.id),
  });

  // ── Desktop (3a) extras ────────────────────────────────────────────────
  // This week's real volume against the plan's own stated target. Both come
  // from stored data; when the plan states no weekly hours, the row shows
  // what was done and claims no target.
  const weekActivities = await db.query.activities.findMany({
    where: and(
      eq(schema.activities.userId, user.id),
      gte(schema.activities.startDate, new Date(daysAgo(7))),
      ne(schema.activities.provider, "strava")
    ),
    columns: { durationS: true },
  });
  const weekHours =
    weekActivities.reduce((sum, a) => sum + (a.durationS ?? 0), 0) / 3600;

  // ── State inputs (v0.99 slice 1) ────────────────────────────────────────
  // The most recent session, for "just landed". Strava rows are excluded
  // here for the same reason weekActivities excludes them: a ride that
  // synced from both providers exists twice, and the duplicate would
  // shadow the row that carries the debrief.
  const recentActivity = await db.query.activities.findFirst({
    where: and(
      eq(schema.activities.userId, user.id),
      ne(schema.activities.provider, "strava"),
      gte(schema.activities.startDate, new Date(daysAgo(1)))
    ),
    orderBy: desc(schema.activities.startDate),
  });

  // End, not start: a three-hour ride starting at 15:00 has only just
  // finished at 18:00.
  const lastSessionEndedAt = recentActivity
    ? new Date(
        (recentActivity.startDateLocal ?? recentActivity.startDate).getTime() +
          (recentActivity.durationS ?? 0) * 1000
      )
    : null;

  const todayWellness = wellness.find((w) => w.date === todayYmd) ?? null;

  const todayState =
    previewStateFrom(state) ??
    resolveTodayState({
      now: todayDate,
      lastSessionEndedAt,
      hasDayLog: hasDayLog(todayWellness),
    });

  // Same resolver every other surface uses, so the dashboard cannot disagree
  // with the engine about which plan it is describing. The old `columns`
  // projection is dropped on purpose: one shared shape beats saving four
  // columns on one query.
  const activePlan = await getActivePlan(user.id);
  // The same derived, race/ceiling-aware figure /train's WeekRationale
  // shows — never the plan's raw typed constraints.hoursPerWeek — so the
  // two surfaces can never disagree (final-review Finding I5). weekPlan is
  // already fetched above for the today card, so this adds no query. No
  // active plan or no open week: null, same as before — WeekRow renders
  // nothing without `days` regardless.
  let hoursTarget: number | null = null;
  if (activePlan && weekPlan) {
    const constraints = planConstraints(activePlan.constraints);
    const availabilityHours = availableMins(weekPlan.days) / 60;
    const { target } = await assembleWeeklyTarget(user.id, todayDate, {
      availabilityHours,
      planHoursPerWeek: constraints.hoursPerWeek,
    });
    hoursTarget = target.hours;
  }

  // "Inbox: weekly review (Sun) · debrief — Endurance Spin (Mon)" — the two
  // most recent unread coach items, or nothing when the inbox is clear.
  const inboxItems = await listInboxItems(user.id, 6);
  const unreadTeaser = inboxItems.filter((i) => i.unread).slice(0, 2);
  const inboxTeaser =
    unreadTeaser.length > 0
      ? m.coach.inbox(
          unreadTeaser
            .map(
              (i) =>
                `${i.title.toLowerCase()} (${formatWeekday(i.createdAt, locale)})`
            )
            .join(" · ")
        )
      : null;

  // Avatar initial, per the 2a mockup; falls back to the generic glyph when
  // the account has no usable name.
  const initial = avatarInitial(user);

  // Use the most recent metric with a readiness score (today may be incomplete)
  const todayMetric =
    [...metrics].reverse().find((m) => m.readiness != null) ?? metrics.at(-1);
  const band = (todayMetric?.band ?? "calibrating") as Band;
  // The real null (not coalesced) so a calibrating athlete gets a track-only
  // ring and "—", never a modelled empty score.
  const readinessOrNull = todayMetric?.readiness ?? null;
  // The card says WHEN the reading is from whenever it is not today's. The
  // search above walks back through thirty days, so this is reachable — and
  // before v0.135 it was unmarked in every state, because the old marker
  // keyed on time of day rather than on the reading's own date.
  const readingAge = describeReadingAge(todayMetric?.date, todayYmd);

  // First-run calibrating progress ("day N of 14") — shown under the hero
  // while readiness learns the athlete's baseline.
  const calibration = calibrationProgress(
    wellness.map((w) => ({
      hrvMs: w.hrvMs,
      restingHr: w.restingHr,
      hrvSdnnMs: w.hrvSdnnMs,
    }))
  );

  // ── Onboarding ──────────────────────────────────────────────────────────
  // C3, whole-branch review 2026-08-12: this branch sat inside the file the
  // rest of this slice rewrote, but no capture could reach it — every
  // capture ran against an account with data — so it kept every pre-slice
  // utility — sub-floor pixel sizes, glass, white-alpha inks, a raw emerald
  // accent — straight through. Migrated with the same mapping the rest of the
  // slice used. Class names are described, not spelled: Tailwind compiles
  // literals it finds in comments, and the offender scan counts them.
  // The shared predicate, not an inline condition — three other tabs now ask
  // the same question, and this one used a 90-day window that treated a
  // returning athlete as new. See src/lib/first-run.ts.
  if (await isFirstRun(user.id)) {
    return (
      <AppShell user={shellUser(user)}>
        <div
          data-testid="first-run"
          className="flex min-h-[60svh] flex-col items-center justify-center text-center"
        >
          <div className="glass glass-no-hover mx-auto max-w-md rounded-[2.5rem] p-8">
            <h2 className="text-title font-bold tracking-tight text-ink-primary">
              {m.firstRun.welcome}
            </h2>
            <p className="mt-2 text-caption text-ink-secondary">
              {m.firstRun.intro}
            </p>

            {/* A plan does not need wellness data to exist — an athlete can
                build one before connecting anything — and Train renders it
                regardless. Without this row, such an athlete opened Today
                and saw only setup choices, with no sign that a training
                week was waiting one tab over. A link, not the session card:
                everything that card reads is loaded below this return. */}
            {activePlan && (
              <Link
                href="/train"
                data-testid="first-run-plan"
                className="mt-6 flex items-center justify-between gap-3 rounded-2xl border border-hairline px-5 py-3 text-left transition-colors hover:bg-surface-overlay"
              >
                <span className="text-caption font-bold text-ink-primary">
                  {m.firstRun.planReady}
                </span>
                <span className="shrink-0 text-label font-bold text-accent">
                  {m.firstRun.thisWeek}
                </span>
              </Link>
            )}

            <div className="mt-8 space-y-3 text-left">
              <Link
                href="/settings"
                className="flex w-full flex-col rounded-2xl bg-accent px-5 py-3 text-primary-foreground transition-opacity hover:opacity-90"
              >
                <span className="flex items-center gap-2 font-bold">
                  <Sparkles className="h-4 w-4" />
                  {m.firstRun.connect}
                </span>
                <span className="text-label font-medium text-primary-foreground">
                  {m.firstRun.connectDetail}
                </span>
              </Link>
              <Link
                href="/body?tab=journal"
                className="flex w-full flex-col rounded-2xl border border-hairline px-5 py-3 transition-colors hover:bg-surface-overlay"
              >
                <span className="font-bold text-ink-secondary">
                  {m.firstRun.logManually}
                </span>
                <span className="text-label font-medium text-ink-muted">
                  {m.firstRun.logManuallyDetail}
                </span>
              </Link>
              <Link
                href="/import"
                className="flex w-full flex-col rounded-2xl border border-hairline px-5 py-3 transition-colors hover:bg-surface-overlay"
              >
                <span className="font-bold text-ink-secondary">
                  {m.firstRun.importCsv}
                </span>
                <span className="text-label font-medium text-ink-muted">
                  {m.firstRun.importCsvDetail}
                </span>
              </Link>
            </div>

            <p className="mt-6 text-label text-ink-muted">
              {/* A single template-literal expression, not JSX text mixed
                  with {CALIBRATION_TARGET_DAYS} — Next.js's compiler drops
                  the space immediately after a same-line expression when the
                  following text wraps to a new line ("14days", not "14
                  days"), even though every spec-compliant JSX transform
                  (Babel, TypeScript, esbuild) preserves it and `prettier
                  --write` "cleans up" the usual {" "} workaround right back
                  into the broken form, trusting that same spec. One string
                  sidesteps the text/expression boundary entirely. Caught by
                  Task 6's first capture of this dataless-account branch —
                  see this file's isFirstRun comment above. */}
              {m.firstRun.calibration(CALIBRATION_TARGET_DAYS)}
            </p>
          </div>
        </div>
      </AppShell>
    );
  }

  // ── Derived data ────────────────────────────────────────────────────────
  // Below the first-run return on purpose: an athlete with nothing at all is
  // asked to connect something, not for a number they have no basis for yet.
  // The two treatments never stack.
  const anchors = await missingAnchors(user.id);

  const latest = [...wellness]
    .reverse()
    .find((w) => w.hrvMs != null || w.hrvSdnnMs != null || w.restingHr != null);

  // The tile reads the decision computeDailyMetrics already made, rather than
  // re-resolving it — the tile and the ring must never name different metrics.
  const latestHrvMetric =
    metrics.find((m) => m.date === latest?.date)?.hrvMetric ?? null;

  const window7 = wellness.filter((w) => w.date >= daysAgo(7));

  const avg7rhr =
    window7.reduce((s, w) => s + (w.restingHr ?? 0), 0) /
    (window7.filter((w) => w.restingHr != null).length || 1);

  // ── Form (v0.10 Honest Load) ────────────────────────────────────────────
  // Effective ctl/atl from daily_metrics; null means calibrating — never ?? 0.
  const loadMetric =
    [...metrics].reverse().find((m) => m.ctl != null && m.atl != null) ?? null;
  const todayCtl = loadMetric?.ctl ?? null;
  const todayAtl = loadMetric?.atl ?? null;
  const loadCalibrating = todayCtl == null || todayAtl == null;
  const tsb = loadCalibrating ? null : todayCtl! - todayAtl!;
  // Recovery: TSB range [-30, +20] → [0, 100]; null while load calibrates.
  const recoveryScore = loadCalibrating
    ? null
    : Math.max(0, Math.min(100, Math.round((tsb! + 30) * 2)));

  const sleepHours = latest?.sleepSecs != null ? latest.sleepSecs / 3600 : null;

  // sleepDebt is a recommendation for tonight (the sleep vital's delta). Its
  // waking-window inputs come from the athlete's own schedule.
  const sleepDebt = sleepDebtFrom(wellness, bodyPrefsRow ?? null, daysAgo(0));

  // ── Vitals sparklines (7d) — "" when fewer than two real points ─────────
  const rhrSparkPath = sparkPath(window7.map((w) => w.restingHr));
  const sleepSparkPath = sparkPath(window7.map((w) => w.sleepSecs));
  const formSparkPath = sparkPath(
    metrics
      .filter((m) => m.date >= daysAgo(7))
      .map((m) => (m.ctl != null && m.atl != null ? m.ctl - m.atl : null))
  );

  const rhrGood = latest?.restingHr != null && latest.restingHr <= avg7rhr;

  const vitals: VitalTile[] = [
    buildHrvTile({ latest, metric: latestHrvMetric, window7 }),
    {
      label: m.vitals.rhr,
      value:
        latest?.restingHr != null
          ? Figure.available(String(Math.round(latest.restingHr)), "high")
          : Figure.missingInput("a resting-heart-rate reading"),
      unit: "bpm",
      delta:
        latest?.restingHr != null && avg7rhr > 0
          ? {
              text: `${rhrGood ? "▼" : "▲"} 7d ${Math.round(avg7rhr)}`,
              tone: rhrGood ? "good" : "muted",
            }
          : null,
      sparkPath: rhrSparkPath,
      sparkClass: "stroke-chart-2",
      href: "/body?tab=trends",
    },
    {
      label: m.vitals.sleep,
      value:
        sleepHours != null
          ? Figure.available(hoursToClock(sleepHours), "high")
          : Figure.missingInput("a sleep reading"),
      delta:
        sleepDebt.debtSecs != null && sleepDebt.debtSecs > 0
          ? {
              text: formatSleepDebt(
                sleepDebt.debtSecs,
                messagesFor(locale).today.sleepDebtWord,
                locale === "nl"
              ),
              tone: "warn",
              confidence: sleepDebt.confidence === "low" ? "low" : undefined,
            }
          : null,
      sparkPath: sleepSparkPath,
      sparkClass: "stroke-chart-1",
      href: "/body?tab=sleep",
    },
    {
      label: m.vitals.form,
      value:
        tsb != null
          ? Figure.available(fmtTsb(tsb), "high")
          : Figure.missingInput("training-load history"),
      delta:
        todayCtl != null
          ? { text: `CTL ${Math.round(todayCtl)}`, tone: "muted" }
          : null,
      sparkPath: formSparkPath,
      sparkClass: "stroke-chart-4",
      href: "/body?tab=trends",
    },
  ];

  // Same column the score used, and the baseline the score actually ran
  // against — exp() of the stored ln-mean. The old raw 7-day rMSSD mean
  // next to an SDNN reading printed "HRV 91 vs 97 baseline" and invented a
  // deficit. Hoisted (v0.99 slice 1): TodayHero now renders up to three
  // times per state (full lead, compact recap, stale recap) and this must
  // not be duplicated three ways.
  const heroWhy = {
    hrv: latestHrvMetric
      ? latestHrvMetric === "rmssd"
        ? (latest?.hrvMs ?? null)
        : (latest?.hrvSdnnMs ?? null)
      : null,
    hrvBaseline:
      todayMetric?.hrvBaselineMean != null
        ? Math.exp(todayMetric.hrvBaselineMean)
        : null,
    rhr: latest?.restingHr ?? null,
    sleepHours,
    tsb,
  };

  // Only assembled when the state needs it — a cache read and a slot
  // lookup are cheap, but there is no reason to pay for them at 09:00.
  let justLanded: React.ComponentProps<typeof JustLandedCard> | null = null;
  if (todayState === "post-session" && recentActivity) {
    const detail = await getCachedActivityDetail(user.id, recentActivity.id);
    const a = detail?.activity ?? recentActivity;

    // One owner, shared with /activity/[id] — see src/lib/activity-stats.ts.
    const stats = activityStats(a, locale);

    // The plan's own ask for today, when there was one. Never a judgement
    // on the gap — that claim would have no owner.
    const plannedToday = todaySlot?.workouts[0] ?? null;
    const asked = plannedToday
      ? `${plannedToday.durationMins} min · ${plannedToday.intensity}`
      : null;
    const delivered = [
      a.durationS != null ? formatDuration(a.durationS) : null,
      a.load != null ? `${Math.round(a.load)} load` : null,
      a.avgHr != null ? `avg HR ${Math.round(a.avgHr)}bpm` : null,
    ]
      .filter(Boolean)
      .join(" · ");

    const review =
      a.debriefState === "answered" && a.reviewSummary ? a.reviewSummary : null;
    const answer =
      a.debriefState === "answered"
        ? [
            a.perceivedExertion != null
              ? `RPE ${Math.round(a.perceivedExertion)}`
              : null,
            a.feel != null ? `felt ${a.feel}` : null,
          ]
            .filter(Boolean)
            .join(" · ") || null
        : null;

    const streamSpecs: { label: string; key: string; className: string }[] = [
      {
        label: m.justLanded.streams.hr,
        key: "heartrate",
        className: "stroke-chart-5",
      },
      {
        label: m.justLanded.streams.power,
        key: "watts",
        className: "stroke-chart-4",
      },
      {
        label: m.justLanded.streams.pace,
        key: "velocity_smooth",
        className: "stroke-chart-1",
      },
      {
        label: m.justLanded.streams.elevation,
        key: "altitude",
        className: "stroke-chart-2",
      },
    ];
    const streams: JustLandedStream[] = streamSpecs
      .map((s) => ({
        label: s.label,
        className: s.className,
        path: streamPath(detail?.streams?.[s.key]),
      }))
      .filter((s) => s.path !== "");

    justLanded = {
      activityId: a.id,
      name: a.name ?? a.sport,
      meta: activityMeta(a, locale),
      asked,
      delivered,
      stats,
      debrief:
        answer || a.debriefNotes || review
          ? { answer, notes: a.debriefNotes, review }
          : null,
      streams,
      lapCount: detail?.laps?.length ?? null,
    };
  }

  // ── Evening blocks ──────────────────────────────────────────────────────
  const tomorrowYmd = (() => {
    const d = new Date(todayDate);
    d.setDate(d.getDate() + 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  })();
  // Null when tomorrow falls outside the open week — the card renders
  // nothing rather than claiming a session that has not been planned.
  const tomorrowSlot =
    weekPlan?.days.find((d) => d.date === tomorrowYmd) ?? null;

  // Not `as const`: a tuple literal array infers each row as its own
  // "Energy"/"Soreness"/"Stress" literal union, which then rejects a
  // `string`-typed predicate as a widening rather than a narrowing.
  const sliderNames = messagesFor(locale).log.checkin.sliders;
  const dayLogRows: [string, number | null | undefined][] = [
    [sliderNames.energy, todayWellness?.energy1_10],
    [sliderNames.soreness, todayWellness?.soreness1_10],
    [sliderNames.stress, todayWellness?.stress1_10],
  ];
  const dayLogScores = dayLogRows
    .filter((s): s is [string, number] => s[1] != null)
    .map(([label, value]) => ({ label, value }));

  // The day's debrief, folded into the log the way the evening mockup does.
  // recentActivity's own window deliberately spans midnight ("post-session"
  // must keep leading on a ride that ended at 23:30 when the athlete opens
  // the app at 00:15), so it alone cannot tell "today" from "yesterday
  // evening" — debriefLineFor applies that same-day filter on top (C4,
  // whole-branch review 2026-08-12). Only the day-log's ATTRIBUTION needs
  // it; recentActivity itself, and the post-session window it feeds, stay
  // unnarrowed.
  const debriefLine = debriefLineFor(recentActivity, todayYmd);

  // ── Render (2a Today) ────────────────────────────────────────────────────
  return (
    <AppShell
      noChrome
      user={shellUser(user)}
      // `null` when no sheet is named, NOT an always-truthy <SheetHost/>:
      // AppShell derives `inert` for the whole background from this prop's
      // truthiness, and a JSX element is truthy even when the component
      // itself renders null. Passing it unconditionally made every control
      // on Today inert — permanently, with no sheet open.
      overlay={
        TODAY_SHEETS.some((s) => s === sheet) ? (
          <SheetHost
            userId={user.id}
            sheet={sheet}
            activityId={sheetActivity}
            closeHref="/"
            todayYmd={todayYmd}
          />
        ) : null
      }
    >
      <PullToRefresh>
        <main
          id="main-content"
          className="mx-auto max-w-lg px-6 pb-16 lg:max-w-6xl lg:px-10"
        >
          {/* ── Header ──────────────────────────────────────────────── */}
          <header className="mb-6 flex items-start justify-between pt-8 lg:mb-5">
            <div className="flex min-w-0 flex-col gap-1">
              <SyncChip
                variant="microLabel"
                datePrefix={formatWeekdayDay(new Date(), locale)}
                lastSyncAt={lastSyncAt}
              />
              <h1 className="text-title font-bold tracking-[-0.02em] text-ink-primary">
                {greetingLine(m.greeting)}
              </h1>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Link
                href="/?sheet=checkin"
                className="tap-target rounded-full bg-accent px-3.5 py-1.5 text-label font-bold text-primary-foreground transition-opacity hover:opacity-90"
              >
                {m.checkIn}
                <span className="hidden lg:inline"> · 60s</span>
              </Link>
              <Link
                href="/settings"
                // The accessible name has to name the destination: this is
                // the avatar button, so a screen-reader user hears only this
                // string before following it. It said "Menu" while the nav
                // tab did; both now say Settings, which is where it goes.
                aria-label={m.settings}
                className="glass flex size-9 shrink-0 items-center justify-center rounded-full"
              >
                {initial ? (
                  <span
                    aria-hidden
                    className="text-caption font-bold text-ink-primary"
                  >
                    {initial}
                  </span>
                ) : (
                  <User
                    className="size-5 text-ink-secondary"
                    strokeWidth={1.5}
                  />
                )}
              </Link>
            </div>
          </header>

          {(() => {
            const blocks: Record<TodayBlockKey, React.ReactNode> = {
              hero: (
                <TodayHero
                  locale={locale}
                  readiness={readinessOrNull}
                  band={band}
                  recoveryScore={recoveryScore}
                  sleepScore={latest?.sleepScore ?? null}
                  why={heroWhy}
                  readingAge={readingAge}
                />
              ),
              anchorPrompt: <AnchorPrompt missing={anchors} />,
              calibration:
                band === "calibrating" && calibration.remaining > 0 ? (
                  <CalibrationProgress
                    locale={locale}
                    daysWithSignal={calibration.daysWithSignal}
                    target={calibration.target}
                    prompt={calibration.prompt}
                  />
                ) : null,
              vitals: <VitalsGrid tiles={vitals} locale={locale} />,
              week: (
                <WeekRow
                  locale={locale}
                  days={weekPlan?.days ?? null}
                  hoursDone={weekHours}
                  hoursTarget={hoursTarget}
                />
              ),
              session: (
                <SessionCard
                  locale={locale}
                  slot={todaySlot}
                  adjustmentReason={todayAdjustment}
                  otherDays={otherDays}
                />
              ),
              // "post-session" means only that some activity ended in the
              // last few hours (see resolveTodayState) — it says nothing
              // about whether TODAY'S PLANNED SESSION is the one that
              // happened. Claiming "Done" from the state alone, regardless
              // of slot.status, told an athlete who rode a 20-minute
              // commute that their 90-minute threshold session was
              // complete, and dropped Mark done / move / swap / skip along
              // with it (C1, whole-branch review 2026-08-12). Only a slot
              // the plan engine itself marked "completed" gets the compact
              // done line; anything else — planned, missed, adapted, moved,
              // rest — gets the ordinary full card with its real actions.
              sessionDone:
                todaySlot?.status === "completed" ? (
                  <SessionCard
                    locale={locale}
                    slot={todaySlot}
                    adjustmentReason={todayAdjustment}
                    otherDays={otherDays}
                    variant="done"
                    adherence={todayAdherence}
                  />
                ) : (
                  <SessionCard
                    locale={locale}
                    slot={todaySlot}
                    adjustmentReason={todayAdjustment}
                    otherDays={otherDays}
                  />
                ),
              sessionTomorrow: (
                <SessionCard
                  locale={locale}
                  slot={tomorrowSlot}
                  adjustmentReason={null}
                  otherDays={otherDays}
                  heading={m.session.tomorrow}
                  allowMarkDone={false}
                />
              ),
              justLanded: justLanded ? (
                <JustLandedCard {...justLanded} locale={locale} />
              ) : null,
              dayLog: (
                <DayLogCard
                  locale={locale}
                  scores={dayLogScores}
                  tags={todayWellness?.tags ?? []}
                  notes={todayWellness?.notes ?? null}
                  debriefLine={debriefLine}
                />
              ),
              bedtime: (
                <BedtimeCard
                  locale={locale}
                  bedtime={sleepDebt.bedtime}
                  confidence={sleepDebt.confidence}
                />
              ),
              debriefChip: <DebriefChip userId={user.id} />,
              raceChip:
                card.race && card.daysOut != null && card.daysOut <= 21 ? (
                  <RaceChip {...card} locale={locale} />
                ) : null,
              coach: insight ? (
                <CoachBrief
                  locale={locale}
                  text={insight.text}
                  threadId={insight.threadId}
                  inboxTeaser={inboxTeaser}
                />
              ) : null,
            };

            // Reorder, never hide. The sequence lives in
            // src/lib/today/block-order.ts, which has its own tests
            // asserting every state shows every block — see that file for
            // why the rule is checked against concepts rather than keys.
            // data-block names which BLOCK_ORDER key rendered here (I1,
            // whole-branch review 2026-08-12) — the one thing that lets a
            // capture/verification script confirm the DOM actually reflects
            // BLOCK_ORDER, in order, rather than trusting that whatever
            // `blocks[key]` evaluates to is what a test believes it is. See
            // scripts/verify-surfaces.ts's assertBlockOrder.
            const ordered = BLOCK_ORDER[todayState].map((key) => (
              <div key={key} data-block={key} className="mb-6 empty:mb-0">
                {blocks[key]}
              </div>
            ));

            // The 7fr/5fr split is a morning-shaped layout — vitals and the
            // week on the left, the session and the coach on the right. It
            // cannot survive an arbitrary reorder, and desktop is not where
            // the post-session moment happens, so the other two states take
            // one honest column instead of a wrong two.
            if (todayState !== "morning")
              return <div className="min-w-0">{ordered}</div>;

            // FOUR CELLS, NOT TWO COLUMNS. Two column wrappers put every
            // left-column block ahead of every right-column one in the DOM,
            // so on a phone — where the grid is off and the DOM is the
            // layout — the session came after the anchor prompt, the vitals
            // and the week no matter what BLOCK_ORDER said. The lead pair
            // (hero, then session) now gets a row of its own: document order
            // is BLOCK_ORDER.morning exactly, a phone reads hero → session →
            // the rest, and at lg+ auto-placement fills hero | session on the
            // first row and the two remainders beneath them. Nothing is
            // reordered with CSS, so reading and tab order match what is
            // seen at every width.
            const isLeft = (n: React.ReactNode) =>
              MORNING_LEFT_COLUMN.has(
                String((n as React.ReactElement).key) as TodayBlockKey
              );
            const lead = ordered.slice(0, MORNING_LEAD_COUNT);
            const rest = ordered.slice(MORNING_LEAD_COUNT);
            return (
              <div className="lg:grid lg:grid-cols-[7fr_5fr] lg:items-start lg:gap-x-5">
                <div className="min-w-0">{lead.filter(isLeft)}</div>
                <div className="min-w-0">{lead.filter((n) => !isLeft(n))}</div>
                <div className="min-w-0">{rest.filter(isLeft)}</div>
                <div className="min-w-0">{rest.filter((n) => !isLeft(n))}</div>
              </div>
            );
          })()}
        </main>
      </PullToRefresh>
    </AppShell>
  );
}
