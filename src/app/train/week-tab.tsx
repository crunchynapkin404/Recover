import { getUserTimezone } from "@/lib/user-timezone";
import { phraseSentences } from "@/lib/i18n/phrases";
import { PACING_SENTENCES } from "@/lib/race/pacing";
import { reasonText } from "@/lib/i18n/reasons";
import { messagesFor } from "@/lib/i18n/messages";
import { formatDate, formatDateTime } from "@/lib/i18n/datetime";
import { getLocale } from "@/lib/i18n/server";
import Link from "next/link";

import { and, asc, desc, eq, gte, ne } from "drizzle-orm";

import { db, schema } from "@/lib/db";

import { getActivePlan } from "@/lib/active-plan";

import { WeekStrip } from "@/components/week/week-strip";
import {
  RacesSection,
  type RaceListItem,
} from "@/components/train/races-section";
import { IntakeForm } from "@/components/week/intake-form";
import { PinnedAction } from "@/components/week/pinned-action";
import { StandardWeek } from "@/components/train/standard-week";
import { PlanEmpty } from "@/components/train/plan-empty";
import { PlanPreviewCard } from "@/components/train/plan-preview-card";

import { WeekDayList } from "@/components/train/week-day-list";
import { workoutForDay } from "@/lib/interval/for-day";

import { SeasonProgress } from "@/components/train/season-progress";
import { FuellingLine, FuellingDetail } from "@/components/train/fuelling-card";
import { PlanStyleSwitch } from "@/components/train/plan-style-switch";
import { SeasonModeSwitch } from "@/components/train/season-mode-switch";
import { WeekRationale } from "@/components/week/week-rationale";
import { WeekSheet } from "@/components/week/week-sheet";
import { WorkoutPicker } from "@/components/train/workout-picker";
import { pickerWorkouts } from "@/lib/interval/picker";
import { recommendContextFor } from "@/lib/interval/picker-context";
import { canAddWorkout } from "@/lib/week-plan/add-chosen";
import { SummaryRow } from "@/components/week/summary-row";
import { EventReadiness } from "@/components/train/event-readiness";

import { RaceChip } from "@/components/today/race-chip";
import { raceCard, weeksFromDays } from "@/lib/race/outlook";
import { Unavailable } from "@/components/ui/unavailable";
import { isFirstRun } from "@/lib/first-run";

import { BAND_TEXT, BAND_DOT } from "@/lib/band-color";
import type { Band } from "@/lib/readiness";
import { Figure } from "@/lib/uncertainty";
import {
  addDaysYmd,
  getCurrentWeekPlan,
  listAdjustments,
  planConstraints,
} from "@/lib/week-plan/service";
import { formatDayRange } from "@/lib/format";
import { deriveDayActuals } from "@/lib/week-plan/actuals";
import { openDayFrom } from "@/lib/week-plan/day-shape";
import { verdictLine } from "@/lib/week-plan/verdict-line";
import {
  disciplinesOf,
  requirePlanSport,
  type PlanSport,
} from "@/lib/plan-sport";
import { previewFromDraft } from "@/lib/training-plan";
import { planRaceTargets } from "@/lib/plan-targets";
import { assembleWeeklyTarget } from "@/lib/week-plan/volume-inputs";
import {
  currentTargetLoad,
  seasonProgressPct,
  weekTargetLoad,
} from "@/lib/week-plan/volume";
import { plannedMins, availableMins } from "@/lib/week-plan/fill";
import { feasibilityFor, type Feasibility } from "@/lib/race/feasibility";
import type { EventDemandResult } from "@/lib/race/demand";
import {
  listRaces,
  racePacingResult,
  stagesByRaceIds,
} from "@/lib/race/service";
import { localYmd } from "@/lib/charts";
import { type TrainHref, type TrainSheetName } from "@/lib/log-href";
import {
  submitPlanStyleQuick,
  submitSeasonModeQuick,
  startWeek,
  submitAvailability,
} from "@/app/plan/actions";
import {
  AvailabilityWeekSwitcher,
  type AvailabilityWeekMode,
  type WeekIntake,
} from "@/components/train/availability-week-switcher";
import { type AvailabilityBlock } from "@/lib/availability/types";
import { formatAvailability } from "@/lib/availability/format";

import { projectWeek } from "@/lib/week-plan/project";
import { logger } from "@/lib/logger";
import {
  TrainHeader,
  fmtPace,
  verdictNode,
  resolveWeekIntake,
} from "./train-shared";

// ── Week (1c) ─────────────────────────────────────────────────────────────

export async function WeekTab({
  userId,
  href,
  initialAvailabilityMode,
  dayParam,
  sheetParam,
}: {
  userId: string;
  href: TrainHref;
  initialAvailabilityMode: AvailabilityWeekMode;
  /** Raw `?day=`, untrusted — resolved against the open week via openDayFrom below. */
  dayParam: string | undefined;
  /** Already validated against TRAIN_SHEETS by the caller; `undefined` means no sheet is open. */
  sheetParam: TrainSheetName | undefined;
}): Promise<{ content: React.ReactNode; overlay: React.ReactNode }> {
  const locale = await getLocale();
  const m = messagesFor(locale).train.week;
  const timeZone = await getUserTimezone(userId);
  const plan = await getActivePlan(userId);

  // A plan the coach proposed but the athlete hasn't confirmed yet (v0.43).
  // At most one per athlete — previewTrainingPlan deletes any prior draft
  // before writing a new one — and independent of whether an active plan
  // also exists, so a draft for NEXT season still surfaces while this
  // season's plan keeps running.
  const draft = await db.query.trainingPlans.findFirst({
    where: and(
      eq(schema.trainingPlans.userId, userId),
      eq(schema.trainingPlans.status, "draft")
    ),
  });
  // `previewFromDraft` calls the throwing `requirePlanSport` plus several
  // queries. `/train` is force-dynamic and has no `error.tsx`, so an
  // uncaught throw here would break the whole page — including the
  // athlete's real active plan — over a draft that is meant to be harmless
  // to ignore. Same degraded-path pattern as the `projectWeek` call below:
  // take no preview rather than no page, but log it so a corrupted draft is
  // diagnosable.
  let draftPreview: Awaited<ReturnType<typeof previewFromDraft>> | null = null;
  if (draft) {
    try {
      draftPreview = await previewFromDraft(draft);
    } catch (err) {
      logger.error("draft plan preview failed; showing no preview", {
        userId,
        draftId: draft.id,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  // The readiness chip reads the same daily_metrics row Today's hero does,
  // so the two screens can never disagree about the athlete's band.
  const latestMetric = await db.query.dailyMetrics.findFirst({
    where: eq(schema.dailyMetrics.userId, userId),
    orderBy: desc(schema.dailyMetrics.date),
  });
  const recentWellness = await db.query.wellnessDaily.findMany({
    where: eq(schema.wellnessDaily.userId, userId),
    orderBy: desc(schema.wellnessDaily.date),
    limit: 30,
  });
  const bodyMassKg =
    recentWellness.find((w) => w.weightKg != null)?.weightKg ?? null;
  const readinessMetric =
    latestMetric?.readiness != null
      ? latestMetric
      : (
          await db.query.dailyMetrics.findMany({
            where: eq(schema.dailyMetrics.userId, userId),
            orderBy: desc(schema.dailyMetrics.date),
            limit: 7,
          })
        ).find((m) => m.readiness != null);
  const band = (readinessMetric?.band ?? "calibrating") as Band;
  const readiness = readinessMetric?.readiness ?? null;
  // The date `band`/`readiness` actually describe — `readinessMetric` can
  // fall back up to 7 days above, and verdictLine's readiness clause must
  // never quote a stale figure as if it were today's (Task 5 fix pass,
  // review finding 3).
  const readinessDate = readinessMetric?.date ?? null;

  const chip = (
    <span
      className={`shrink-0 rounded-full border border-current px-3 py-1 text-label font-bold ${BAND_TEXT[band]}`}
    >
      <span
        aria-hidden
        className={`mr-1.5 inline-block size-1.5 rounded-full align-middle ${BAND_DOT[band]}`}
      />
      {readiness != null ? `${readiness} · ${m.band[band]}` : m.calibrating}
    </span>
  );

  if (!plan) {
    // Skipped when a draft preview exists — a coach-proposed plan is worth
    // showing even to a first-run athlete. Otherwise this is the fork: a
    // first-run athlete with nothing at all gets a way back to the data
    // paths, while an established athlete between seasons keeps the
    // honest "no plan yet" wording untouched (see PlanEmpty).
    // The explicit `: boolean` is load-bearing here, unlike on Body/Coach: a
    // dropped `await` would type this ternary as `false | Promise<boolean>`,
    // and having a real `false` arm stops TS2801's "always truthy Promise"
    // check from firing — only this annotation still turns that mistake
    // into a compile error (a bare `Promise<boolean>` isn't assignable to
    // `boolean`).
    const firstRun: boolean = draftPreview ? false : await isFirstRun(userId);
    return {
      content: (
        <>
          <TrainHeader tab="week" href={href} action={chip} locale={locale} />
          {draftPreview ? (
            // Deliberately still inline, not the banner+sheet the with-plan
            // call site below gets (slice 2, task 5). That banner exists
            // because the card was pushing an open WEEK below the fold; on
            // this branch there is no week — `firstRun`/`PlanEmpty` are the
            // only other things this ternary could show, and draftPreview
            // here is mutually exclusive with both, so the card is not
            // burying anything, it IS the branch's entire content. It also
            // has nowhere to send a banner: this return hard-codes
            // `overlay: null` below regardless of `sheetParam` (no `week`,
            // no `resolvedHref`, none of the sheet machinery the with-plan
            // branch builds exists here), so a `?sheet=plan-review` link
            // would open a sheet this branch cannot render.
            <PlanPreviewCard preview={draftPreview} />
          ) : firstRun ? (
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
                    needs: "wellness data before it can plan your week",
                    fix: {
                      label: "Connect a device or log manually",
                      href: "/",
                    },
                  }}
                />
              </div>
            </div>
          ) : (
            <PlanEmpty locale={locale} />
          )}
        </>
      ),
      // No open week exists yet on this branch, so none of the five sheet
      // destinations have anything to show.
      overlay: null,
    };
  }

  // getCurrentWeekPlan, not getOpenWeekPlan: a week that has ended must not
  // render as this one. See its doc, and the 2026-09-07 report.
  const week = await getCurrentWeekPlan(userId);
  const adjustments = week ? await listAdjustments(week.id) : [];
  const races = await listRaces(userId);
  // Per-day stage detail per race — a separate table, so one batched query
  // rather than N+1. Final-review Finding I6: the races list must show
  // (and, part 2, let the athlete correct) what's actually driving each
  // race's demand, not just accept it silently on the add form. Shared with
  // the coach's get_races since v0.41, so the two cannot drift.
  const stagesByRace = await stagesByRaceIds(races.map((r) => r.id));
  // How each recently-raced race actually went, against the target the model
  // would have set. BOUNDED, and the bound is declared rather than assumed:
  // `racePacingResult` is one race per call and reads three tables, while this
  // list holds a whole season. A comparison for a race three seasons ago costs
  // a query and says nothing an athlete is looking for.
  //
  // Source: judgement, not a measurement. Confidence: Low. What would raise
  // it: usage telemetry showing how far back athletes actually scroll.
  const RACE_RESULTS_SHOWN = 3;
  const recentlyRaced = races
    .filter((r) => r.resultActivityId != null)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, RACE_RESULTS_SHOWN);
  const pacingResults = new Map(
    await Promise.all(
      recentlyRaced.map(
        async (r) =>
          [
            r.id,
            (await racePacingResult(userId, r.id))?.comparison ?? null,
          ] as const
      )
    )
  );

  const raceListItems: RaceListItem[] = races.map((r) => ({
    ...r,
    pacingResult: pacingResults.get(r.id) ?? null,
    // Narrowed to what the list renders: RaceListItem is a client-component
    // prop and has no use for the stage name.
    stages: (stagesByRace.get(r.id) ?? []).map((s) => ({
      dayNumber: s.dayNumber,
      distanceKm: s.distanceKm,
      elevationM: s.elevationM,
    })),
  }));
  const constraints = planConstraints(plan.constraints);
  // BlockSheet's per-block sport chips need the plan's real disciplines,
  // not `constraints.sports` verbatim: since v0.42 that field stores the
  // plan's single PlanSport (e.g. a triathlon plan holds ["Triathlon"]),
  // so passing it straight through collapsed every triathlete's chips to
  // one non-discipline value and BlockSheet's `sports.length > 1` gate hid
  // them entirely. `constraints.sports` stays the single stored authority
  // (the weekly rollover calls `requirePlanSport(constraints.sports?.[0])`
  // and would throw on anything else) — only this derived, UI-only view
  // expands it to disciplines. Rows written before v0.42 already stored
  // the disciplines directly (e.g. ["Swim","Bike","Run"]); those pass
  // through unchanged rather than through `requirePlanSport`, which
  // deliberately throws on a bare "Swim".
  const rawPlanSports =
    constraints.sports.length > 0 ? constraints.sports : ["Bike"];
  const blockSheetSports: string[] =
    rawPlanSports.length === 1
      ? [...disciplinesOf(requirePlanSport(rawPlanSports[0]))]
      : rawPlanSports;

  // Why this week looks the way it does — the same figures the rollover
  // derived, recomputed for display. Reading them off the stored week
  // instead would show a target that no longer matches what the athlete's
  // calendar and races now say.
  let rationale: {
    reasons: string[];
    targetHours: number | null;
    plannedHours: number | null;
    shortfall: { wantedHours: number; offeredHours: number } | null;
    raceName: string | null;
    source: "race" | "ceiling" | "floor" | "fallback" | null;
  } | null = null;
  // Is the athlete's next race reachable from here — the question anyone
  // entering a hard event actually has. Captured out of the `if (week)`
  // block below (where `volumeInputs` lives) so it survives to the render
  // section further down.
  let eventReadiness: {
    raceName: string;
    sport: PlanSport;
    feasibility: Figure<Feasibility>;
    demand: EventDemandResult;
  } | null = null;
  if (week) {
    // `adjustments` above already holds every plan_adjustments row for this
    // week (fetched for the "What changed & why" panel) — filter the array
    // already in scope instead of re-querying the same table.
    const reasons = adjustments
      .filter(
        (a) =>
          a.trigger === "weekly_rollover" || a.trigger === "availability_change"
      )
      .map((a) => reasonText(a.reason, locale));

    const availabilityHours = availableMins(week.days) / 60;
    // fallbackHours must be the active plan's own hoursPerWeek — exactly what
    // rolloverWeekPlan passes — never this week's own availability. A
    // fallback equal to availability makes `availability < target`
    // structurally false, so the shortfall could never fire and the shown
    // target would silently always equal whatever the calendar offered,
    // regardless of the plan's real hoursPerWeek. Routed through
    // assembleWeeklyTarget — the same producer the dashboard's WeekRow
    // calls — so the two surfaces can never show different numbers
    // (final-review Finding I5).
    const { target, ...volumeInputs } = await assembleWeeklyTarget(
      userId,
      new Date(),
      { availabilityHours, planHoursPerWeek: constraints.hoursPerWeek }
    );
    // plannedMins is the one definition of "the week's minutes" in this
    // codebase — the same function that produced `materialized_mins`. A
    // second hand-rolled sum here would let the figure the athlete reads
    // drift from the one the forecast reasons about.
    const plannedHours = plannedMins(week.days) / 60;

    rationale = {
      reasons,
      targetHours: target.hours,
      plannedHours,
      shortfall: target.shortfall,
      raceName: volumeInputs.targetRace?.name ?? null,
      source: target.source,
    };

    // Weeks until the event, counted from this week's Monday so it agrees
    // with the rest of the page rather than drifting by a day mid-week.
    // Days first (same shape as outlook.ts's own `daysOut`), then
    // `weeksFromDays` — task 6a: this used to round the ms/week figure
    // directly, which overstated weeks remaining (32 days out read "5
    // weeks", not 4) in exactly the direction that hurts a taper.
    // `weeksToRace` below calls the same `weeksFromDays`, so the two
    // cannot independently drift back to rounding.
    const raceDate = volumeInputs.targetRace?.date ?? null;
    const daysUntilEvent =
      raceDate == null
        ? null
        : Math.round(
            (new Date(raceDate + "T00:00:00").getTime() -
              new Date(week.weekStart + "T00:00:00").getTime()) /
              86_400_000
          );
    const weeksUntilEvent =
      daysUntilEvent == null
        ? null
        : Math.max(0, weeksFromDays(daysUntilEvent));

    // weeksUntilEvent may be null (no target race date) — feasibilityFor
    // handles that itself and states that exact reason, so no separate
    // null check is needed here.
    const feasibilityFigure = feasibilityFor({
      demand: volumeInputs.demand,
      currentWeeklyHours: volumeInputs.level.peakHours,
      longestSessionHours: volumeInputs.longestSessionHours,
      weeksUntilEvent,
    });

    // Populated whenever there is a target race with a priced (or refused)
    // demand result — not only the "available" case. Before this, an
    // unpriceable race fell through this condition entirely and the athlete
    // saw nothing at all; now EventReadiness itself renders the refusal —
    // and, since Task 7, the Figure it's handed states the reason for any
    // missing verdict, not only a missing demand figure.
    if (volumeInputs.targetRace && volumeInputs.demand) {
      eventReadiness = {
        raceName: volumeInputs.targetRace.name,
        sport: volumeInputs.targetRace.sport,
        feasibility: feasibilityFigure,
        demand: volumeInputs.demand,
      };
    }
  }

  const today = new Date();
  const todayYmd = localYmd(today);
  // The day WeekDayList expands and WeekStrip rings. dayParam is untrusted
  // URL input — openDayFrom checks it against this week's own dates (the
  // same class of guard SheetHost applies to a UUID before it reaches
  // Postgres) rather than parsing it, so a date outside this week falls
  // through to today, never to an empty panel or a stray render.
  const openDate = week ? openDayFrom(week.days, dayParam, todayYmd) : todayYmd;
  const openDaySlot = week?.days.find((d) => d.date === openDate) ?? null;
  // M1, final whole-branch review: `href` (the prop above) closes over the
  // RAW `dayParam` — every link it builds carried that verbatim, so an
  // invalid or stale `?day=` stuck to every tab/filter link on this page
  // forever instead of self-healing the moment openDayFrom resolves it.
  // From here on WeekTab uses this wrapped version instead — TrainHeader's
  // tabs, the next-week availability link, … — so they all carry the
  // RESOLVED day by default. `over.day` still wins when a caller sets it
  // explicitly (WeekStrip does, to point each bar at its own date), since
  // it's spread after the default below.
  const resolvedHref: TrainHref = (over) => href({ day: openDate, ...over });
  // Only reachable once a plan AND an open week both exist (this whole
  // block is past the `if (!plan) return` fork above) — the athlete this
  // module must never address is the first-run one, and that athlete can
  // never get here. `todayYmd`/`readinessDate` are what let verdictLine
  // tell "today" apart from a day the athlete has merely scrolled to
  // (Task 4's `?day=`, which is usually NOT today) — see verdict-line.ts's
  // module comment for the rest of this line's honesty rules.
  const verdict = openDaySlot
    ? verdictLine({
        openDay: openDaySlot,
        band,
        readiness,
        todayYmd,
        readinessDate,
        locale,
      })
    : null;

  const defaultRows = await db.query.availabilityDefaults.findMany({
    where: eq(schema.availabilityDefaults.userId, userId),
  });
  const standardWeek: AvailabilityBlock[][] = Array.from(
    { length: 7 },
    (_, i) =>
      (defaultRows.find((r) => r.weekday === i)?.blocks as
        AvailabilityBlock[] | undefined) ?? []
  );

  const blocks = await db.query.trainingBlocks.findMany({
    where: eq(schema.trainingBlocks.planId, plan.id),
    orderBy: [asc(schema.trainingBlocks.weekNumber)],
  });
  const remaining = blocks.filter((b) => b.weekNumber >= plan.currentWeek);
  const openBlock = blocks.find(
    (b) => b.weekNumber === (week?.skeletonWeek ?? plan.currentWeek)
  );

  // Next week does not exist as a row — it is derived on every render and
  // never written. See docs/specs/2026-07-29-next-week-preview-design.md.
  // Computed here, unconditionally whenever there's an open week, rather
  // than only inside the availability-intake block below: the rolling day
  // list's "next week" preview must still render once this week starts
  // completing (Sunday evening is exactly when an athlete needs to see
  // what's ahead), even though the intake/switcher below — which edits
  // THIS week's availability — rightly stops applying at that point. This
  // is also the ONLY `projectWeek` call for the render; the availability
  // intake block reuses `projected` rather than calling it a second time.
  const nextWeekStart = week ? addDaysYmd(week.weekStart, 7) : null;
  // `projectWeek` throws if the plan record it resolves to has disappeared
  // or if `periodize` yields no blocks for the requested skeleton week
  // (see project.ts's two explicit `throw`s). `/train` is force-dynamic,
  // so `next build` can never exercise this render path — an uncaught
  // throw here would break the whole page, not just the preview. Take the
  // degraded path (no preview, no switcher) instead, but log it — a
  // corrupted plan should be diagnosable, not silently swallowed.
  let projected: Awaited<ReturnType<typeof projectWeek>> = null;
  if (week && nextWeekStart) {
    try {
      projected = await projectWeek(userId, nextWeekStart, new Date());
    } catch (err) {
      logger.error("next-week projection failed; showing this week only", {
        userId,
        nextWeekStart,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }
  // Same link the deleted next-week prose note used to carry (Task 12,
  // Part D dedupe) — computed once here and threaded into the summary
  // below, so the "planned vs target" figures and the one action that
  // follows from them live in one place instead of two.
  const nextWeekAvailabilityHref = resolvedHref({ availability: "next" });
  const nextWeekPreview = projected
    ? {
        days: projected.days,
        pinned: projected.pinned,
        // `VolumeResult.hours` is a plain number, so this needs no fallback:
        // inside this branch `projected` is non-null and the figure is real.
        targetHours: projected.target.hours,
        availabilityHref: nextWeekAvailabilityHref,
      }
    : null;

  // Availability intake. This week's half only applies while the week
  // hasn't started completing — this week's availability is frozen once
  // Monday is done (unchanged rule). Next week's half is independent of
  // that: it must stay reachable all week, so the next-week entry point
  // this release exists for does not vanish the moment Monday completes
  // (review finding on this task, closed in the "Fix pass" section of
  // task-6-report.md). Either half may be null on its own — `intake`
  // itself is null only when NEITHER half applies (Monday completed and no
  // projection: nothing to show).
  const mondayCompleted = week?.days[0]?.status === "completed";
  let intake: {
    thisWeek: WeekIntake | null;
    nextWeek: WeekIntake | null;
  } | null = null;
  if (week && (!mondayCompleted || projected)) {
    const dates = week.days.map((d) => d.date);

    // Load per hour over the last 28 days, from real sessions only. Week-
    // independent — today's real rate feeds both this week's and next
    // week's verdict identically.
    const since = new Date();
    since.setDate(since.getDate() - 28);
    const recent = await db.query.activities.findMany({
      where: and(
        eq(schema.activities.userId, userId),
        ne(schema.activities.provider, "strava"),
        gte(schema.activities.startDate, since)
      ),
    });
    const hours = recent.reduce((s, a) => s + (a.durationS ?? 0) / 3600, 0);
    const load = recent.reduce((s, a) => s + (a.load ?? 0), 0);
    const loadPerHour = hours > 0 ? load / hours : null;

    // The real span of history, not "any activity means 28 days". An
    // athlete who synced their first ride yesterday must not be told what
    // their CTL will do.
    const oldest = recent.reduce<Date | null>((min, a) => {
      const d = a.startDateLocal ?? a.startDate;
      return min == null || d < min ? d : min;
    }, null);
    const historyDays =
      oldest == null
        ? 0
        : Math.floor((new Date().getTime() - oldest.getTime()) / 86_400_000);

    // This week's half — skipped once Monday has completed; this week's
    // availability is frozen from that point on (unchanged rule).
    const thisWeekData = mondayCompleted
      ? null
      : await resolveWeekIntake(userId, dates, {
          currentCtl: latestMetric?.ctl ?? null,
          loadPerHour,
          historyDays,
          effectiveTarget:
            currentTargetLoad({
              effectiveTarget: week.effectiveTarget,
              materializedMins: week.materializedMins,
              currentMins: plannedMins(week.days),
            }) ?? 0,
        });

    // Next week's OWN data — not this week's, copied. This is the second
    // critical fix from Task 5's review: the switcher used to hand next-
    // week mode this week's `resolved`/`dates`/`overrideDates`/`verdict`
    // unchanged, so unpinning or submitting in next-week mode acted on
    // this week's rows. `projected` (computed once, above, shared with the
    // rolling day list's preview) is `null` when there's no active plan to
    // project from (the spec's edge case: "No projection; the rolling list
    // shows this week only"), so there is no next-week half either — the
    // page below falls back to this week's plain `IntakeForm` (or nothing,
    // if Monday has also completed).
    //
    // `projected.weekStart` is read directly as next week's `weekStart`
    // here, rather than re-deriving or re-checking the outer
    // `nextWeekStart` local: `materializeWeek` always echoes its
    // `weekStart` input back unchanged (materialize.ts's
    // `weekStart: input.weekStart`), so the two are the same value by
    // construction, and `projected` is already narrowed non-null in this
    // branch — no second `&& nextWeekStart` check needed just to satisfy
    // the type checker.
    const nextWeekData = projected
      ? {
          ...(await resolveWeekIntake(
            userId,
            Array.from({ length: 7 }, (_, i) =>
              addDaysYmd(projected.weekStart, i)
            ),
            {
              currentCtl: latestMetric?.ctl ?? null,
              loadPerHour,
              historyDays,
              // NOT `projected.target.hours` — that's the pre-materialize
              // hours figure fed into `periodize`, a different unit than the
              // load quantity `availabilityVerdict` divides by `loadPerHour`.
              // `effectiveLoad` is `materializeWeek`'s actual result, the same
              // field this week's own `effectiveTarget` above reads off the
              // stored week (see `project.ts`'s `ProjectedWeek.effectiveLoad`
              // docstring).
              effectiveTarget: projected.effectiveLoad,
            }
          )),
          weekStart: projected.weekStart,
        }
      : null;

    intake = {
      thisWeek: thisWeekData ? { ...thisWeekData, weekStart: "" } : null,
      nextWeek: nextWeekData,
    };
  }

  // The "Availability" row's badge: the week's offered hours. This week's
  // total when it exists (the row's default landing view, matching
  // AvailabilityWeekSwitcher's own `initialMode` default of "this"); next
  // week's when Monday has completed and only that half remains. Omitted
  // rather than shown as "Rest" when nothing is offered yet — the same "no
  // badge over an invented string" rule Races follows for zero races.
  //
  // Review finding (fix pass): this used to re-reduce `resolved` itself —
  // the identical figure `resolveWeekIntake` above already computed as
  // `offeredMins` (to hand `availabilityVerdict` exactly this number) and
  // discarded. Reads it off `WeekIntake` instead of re-deriving it.
  const availabilityWeek = intake?.thisWeek ?? intake?.nextWeek ?? null;
  const availabilityBadge =
    availabilityWeek && availabilityWeek.offeredMins > 0
      ? formatAvailability(availabilityWeek.offeredMins)
      : undefined;

  // What the athlete actually trained, per local day, from the same
  // derivation the week plan books from — so the screen and the stored
  // numbers cannot disagree. They did before v0.44: this view was right and
  // the stored actuals were missing up to 60% of the week.
  const dayActuals = week
    ? await deriveDayActuals(
        userId,
        week.weekStart,
        addDaysYmd(week.weekStart, 6)
      )
    : {};

  // Next race as the compact row under the week; the full list stays in the
  // races section below. Owner: src/lib/race/outlook.ts (v0.87).
  const card = await raceCard(userId, today, week);

  // The two figures the retired Season tab left worth reading — see
  // SeasonProgress. Both are read off data this function already fetched,
  // not a new query:
  //
  // - progressPct comes from the OPEN week's own skeletonWeek, not
  //   plan.currentWeek — see seasonProgressPct's own doc comment
  //   (lib/week-plan/volume.ts) for why, and its tests for the arithmetic
  //   this used to carry inline, unpinned.
  // - weeksToRace is the same countdown the race chip prints as "N days",
  //   turned into weeks (rounded DOWN — task 6a, see `weeksFromDays`'s own
  //   doc comment — the same function `weeksUntilEvent` above calls, so
  //   the two figures cannot independently drift back to rounding); no
  //   second query for a figure this function already has for `card`.
  const progressPct = week
    ? seasonProgressPct(week.skeletonWeek, plan.weeksTotal)
    : null;
  const weeksToRace = card.daysOut != null ? weeksFromDays(card.daysOut) : null;
  const raceName = card.race?.name ?? null;

  // plan.raceDate/raceType have always meant the plan's FINAL target
  // (planRaceTargets, src/lib/plan-targets.ts); on a two-A-race season this
  // names the earlier one too, so the subtitle doesn't silently describe
  // only the race the plan ends on. Calendar fact only — no comparative
  // claim about the second race (the evidence pass found no source in
  // either direction), and this is additive: a single-race plan's subtitle
  // is unchanged, since `planTargets.first` is null there.
  const planTargets = planRaceTargets(plan);
  const subtitle = [
    plan.title,
    m.weekOf(Math.min(plan.currentWeek, plan.weeksTotal), plan.weeksTotal),
    openBlock?.phase ? m.phase(openBlock.phase) : null,
    planTargets.first
      ? `${planTargets.first.raceType} ${formatDate(planTargets.first.date, locale)} → ${planTargets.final.raceType} ${formatDate(planTargets.final.date, locale)}`
      : null,
  ]
    .filter(Boolean)
    .join(" · ");

  // The "why this week" destination (Task 1 of 5): the rationale, the
  // adjustments list, event readiness and the race-pacing prose, in that
  // order — everything the page used to only explain about this week's
  // shape, now behind the one row above rather than open on the page by
  // default. Built from data WeekTab already fetched for the page itself,
  // so the sheet can never show a different number than the row that opens
  // it (the same reason this whole slice renders sheets from WeekTab
  // rather than a second SheetHost re-querying it).
  // Gated on `week` as well as `sheetParam`: with no open week, the sheet
  // would hold at most the race-pacing prose (rationale/adjustments/
  // eventReadiness are all unset) and often nothing at all — and no row on
  // the page links here in that state either (the SummaryRow below is
  // itself gated on `rationale`, which needs `week`), so an empty dialog
  // would be reachable only by typing the URL directly.
  const whyWeekSheet =
    sheetParam === "why-week" && week ? (
      <WeekSheet
        title={m.sheets.whyWeek}
        closeHref={resolvedHref({ sheet: "" })}
      >
        {rationale && (
          <WeekRationale
            locale={locale}
            reasons={rationale.reasons}
            targetHours={rationale.targetHours}
            plannedHours={rationale.plannedHours}
            shortfall={rationale.shortfall}
            raceName={rationale.raceName}
            source={rationale.source}
            // The sheet's own <h2> (above) already reads "Why this week" —
            // WeekRationale's identical micro-label directly beneath it
            // would repeat the same three words twice in a row.
            hideHeading
          />
        )}

        {adjustments.length > 0 && (
          <div className="mt-4">
            <p className="label-micro mb-2">{m.changes(adjustments.length)}</p>
            <ul>
              {adjustments.map((a) => (
                <li
                  key={a.id}
                  className="border-b border-hairline py-2.5 last:border-0"
                >
                  <p className="text-caption text-ink-secondary">
                    <span aria-hidden className="mr-1.5 text-ink-muted">
                      ↻
                    </span>
                    {reasonText(a.reason, locale)}
                  </p>
                  <p className="mt-0.5 pl-4 text-label text-ink-muted">
                    {formatDateTime(a.createdAt, locale, timeZone)}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        )}

        {eventReadiness && (
          <EventReadiness
            raceName={eventReadiness.raceName}
            sport={eventReadiness.sport}
            feasibility={eventReadiness.feasibility}
            demand={eventReadiness.demand}
            locale={locale}
          />
        )}

        {/* Only the prose moves — the chip itself stays on the page next to
            `goalNote`. Rendered here rather than inside RaceChip: the chip
            is shared with Today, which is out of scope for pacing, and a
            target, a band and an assumption do not fit a chip — the
            assumption is what a chip would drop first, and it is the half
            that matters. */}
        {card.race && card.pacing?.available && (
          <p
            data-testid="race-pacing"
            className="mt-4 text-label text-ink-muted"
          >
            <span className="font-bold text-ink-secondary">
              {card.pacing.value.sport === "Bike"
                ? m.pacingWatts(
                    card.pacing.value.targetWatts,
                    card.pacing.value.lowWatts,
                    card.pacing.value.highWatts
                  )
                : m.pacingPace(
                    fmtPace(card.pacing.value.targetSecPerKm),
                    fmtPace(card.pacing.value.lowSecPerKm),
                    fmtPace(card.pacing.value.highSecPerKm)
                  )}
            </span>{" "}
            {card.pacing.why != null &&
              phraseSentences(card.pacing.why, PACING_SENTENCES, locale)}{" "}
            {m.confidence(card.pacing.confidence)}
          </p>
        )}
        {/* Every non-available kind, not just not_applicable. The seeded
            athlete has no threshold pace, so this is missing_input — which
            carries a fix link, and rendering nothing for it would throw
            away the whole point of the vocabulary. <Unavailable> is the
            house component for this and handles
            calibrating/missing_input/not_applicable uniformly. */}
        {card.race && card.pacing && !card.pacing.available && (
          <p className="mt-4 text-label text-ink-muted">
            {m.racePacing} <Unavailable locale={locale} state={card.pacing} />
          </p>
        )}
      </WeekSheet>
    ) : null;

  // Session fuelling for the open day.
  //
  // I1, final whole-branch review: this gate was `sheetParam === "fuelling"
  // && openDate && openDaySlot`, described in its own comment as refusing a
  // day with no session to fuel. It refused nothing. `openDate` is always a
  // member of `week.days` when a week exists (`openDayFrom` resolves an
  // absent or out-of-week `?day=` to a date IN the week), so `openDaySlot`
  // is always found and the whole condition collapsed to "an open week
  // exists". A rest day therefore got the full modal apparatus — scrim,
  // focus trap, body-scroll lock — over a panel saying "Session fuelling"
  // and nothing else, because `FuellingDetail` returns null on an empty
  // `workouts`. The focus trap's zero-focusables branch preventDefaults Tab
  // and the Close control sits outside the panel, so Escape was a keyboard
  // user's only way out.
  //
  // The sheet stays reachable and becomes honest instead of being gated
  // away: `?sheet=fuelling` is a URL an athlete can hold — a bookmark, a
  // shared link, a link that was right until a replan emptied the day — and
  // a destination that silently does nothing teaches less than one that
  // says what is missing. The spec's Risks section asks for exactly this,
  // in the `missing_input`/`fix` vocabulary the first-run branch above and
  // the race-pacing line below already speak.
  //
  // The `fix` is `pick-workout` because that is the actual remedy: what the
  // day needs is a session. It is offered only when `canAddWorkout` agrees
  // — the same predicate that decides whether WeekDayList renders "Add a
  // ride" on this day — so the link can never point at a picker that would
  // refuse to open. On a settled or past day the state renders with no fix,
  // which `Unavailable` handles.
  const fuellingFix =
    openDaySlot && canAddWorkout(openDaySlot, todayYmd).ok
      ? {
          label: m.sheets.addRide,
          href: resolvedHref({ sheet: "pick-workout", day: openDate }),
        }
      : undefined;
  const fuellingSheet =
    sheetParam === "fuelling" && openDaySlot ? (
      <WeekSheet
        title={m.sheets.fuelling}
        closeHref={resolvedHref({ sheet: "" })}
      >
        {openDaySlot.workouts.length > 0 ? (
          <FuellingDetail
            locale={locale}
            workouts={openDaySlot.workouts}
            bodyMassKg={bodyMassKg}
          />
        ) : (
          <Unavailable
            locale={locale}
            full
            state={{
              kind: "missing_input",
              needs:
                "a session on this day before it can tell you how to fuel it",
              fix: fuellingFix,
            }}
          />
        )}
      </WeekSheet>
    ) : null;

  // The "plan setup" destination (slice 2, task 2): PlanStyleSwitch and
  // SeasonModeSwitch (with the note explaining them), the Standard week
  // Collapsible's contents and the Remaining skeleton Collapsible's
  // contents — the two switches that used to render above the tabs
  // (the first thing seen, the last thing touched) and the two
  // Collapsibles that used to sit at the bottom of the page, now behind
  // the one row below rather than open by default in either place.
  // Not gated on `week`, unlike whyWeekSheet above: the switches and the
  // remaining skeleton were both reachable even with no open week before
  // this move (only Standard week's own content was — `week &&` below
  // keeps that same nesting), so gating the whole sheet on `week` would
  // make the switches unreachable in that state, deleting something the
  // engine still knows.
  const planSetupSheet =
    sheetParam === "plan-setup" ? (
      <WeekSheet
        title={m.sheets.planSetup}
        closeHref={resolvedHref({ sheet: "" })}
      >
        <div className="flex flex-wrap items-center gap-2">
          <PlanStyleSwitch
            effectiveStyle={constraints.planStyle}
            action={submitPlanStyleQuick}
          />
          <SeasonModeSwitch
            effectiveSeasonMode={constraints.seasonMode}
            reentryStage={constraints.reentryStage}
            action={submitSeasonModeQuick}
          />
          {/*
          WeekAdjustmentSwitch (v0.56–v0.60) is deliberately not rendered.
          Its action writes trainingBlocks.targetLoadTotal, but the open
          week the athlete actually trains is materialized from a target
          periodize() recomputes on the spot — service.ts says so outright:
          "Recomputed fresh, never read as authority". The persisted
          weekPlans row is not recomputed either, so pressing "Skip week"
          left this week's sessions untouched.

          That made the buttons worse than inert: targetLoadTotal IS read
          by the blocks table below, get_training_plan, get_plan_drift and
          race forecasting, so the number moved everywhere the plan is
          reported and nowhere it is executed. A live press had already
          left one athlete's block at 0 against a real week of 259.

          Re-enabling this needed a decision, not a patch: either the action
          re-materializes the open week, or the copy describes the skeleton
          it actually edits.

          DECIDED 2026-09-01 — NEITHER. It is not coming back. The need it
          served is already met, and better: readiness adaptation eases the
          week automatically off sourced constants, `zeroDay` ("No time
          today") pins a date to zero as a durable override, and Move
          retargets a session. Per-day and measured beats blanket and
          guessed — and "-30%" is a figure with no source, which
          ROADMAP.md:24 makes a hard gate. See that file's flow-and-friction
          entry for the full argument, including why the cost had risen.

          TWO THINGS HAVE CHANGED SINCE THAT WAS WRITTEN (2026-08-08), and
          both make the choice cost more than it reads here.

          The component is GONE, not disabled. `ca98ee4` (2026-08-11,
          "delete the 22 dead components") removed
          week-adjustment-switch.tsx and its test three days after this
          comment landed. "The controls stay off" describes a switch that
          can be flipped; there is nothing to flip. Either branch below now
          starts by rebuilding the component, which is why ROADMAP.md's
          "the week adjustment that has no path" is a strand item rather
          than a chore.

          And re-materializing now DISCARDS THE EXPORT PIN. Since v0.126.0 a
          ScheduledWorkout may carry `pin` — what was sent to the athlete's
          intervals.icu calendar and therefore to their head unit.
          materializeWeek builds days from the skeleton and knows nothing
          about it, and rolloverWeekPlan replaces `days` wholesale, so the
          first branch would silently forget what Recover told the device.
          That is precisely the disagreement the pin exists to prevent, so
          taking that branch means deciding what happens to a pinned session
          first — carry it, or clear it and say so on the surface.
        */}
        </div>
        {/* Both switches write plan constraints and stop there — the open
          week is already materialized in week_plans and nothing recomputes
          it, so this week keeps the sessions it has. The next-week preview
          (WeekDayList's `nextWeek` prop) DOES re-read constraints
          (projectWeek), so the athlete can see the effect immediately; it
          just isn't where they might look first. Saying so is cheaper than
          the alternative reading, which is that the control is broken. */}
        <p className="mt-1.5 text-label font-medium text-ink-muted">
          {m.appliesNextWeek}
        </p>

        {/* Same `week &&` gate the Standard week Collapsible carried before
          this move — `standardWeek` itself doesn't depend on `week`, but
          its own trigger only ever rendered once an open week existed. */}
        {week && (
          <div className="mt-4">
            <StandardWeek defaults={standardWeek} sports={blockSheetSports} />
          </div>
        )}

        {remaining.length > 0 && (
          <div className="mt-4">
            <p className="label-micro mb-2">
              {m.remainingSkeleton(remaining.length)}
            </p>
            <div className="hide-scrollbar overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="text-label font-bold uppercase tracking-[0.15em] text-ink-muted">
                    <th className="whitespace-nowrap px-4 py-2">{m.colWeek}</th>
                    <th className="whitespace-nowrap px-4 py-2">
                      {m.colPhase}
                    </th>
                    <th className="whitespace-nowrap px-4 py-2 text-right">
                      {m.colTargetLoad}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {remaining.map((b) => {
                    // The open week (week?.skeletonWeek) has a materialized
                    // effective target that supersedes the block's un-tapered
                    // skeleton value — every other row here is a future week
                    // with no weekPlans row yet, so its skeleton value is all
                    // there is. See week-plan/volume.ts's weekTargetLoad().
                    const resolved =
                      b.weekNumber === (week?.skeletonWeek ?? -1)
                        ? weekTargetLoad({
                            effectiveTarget: week?.effectiveTarget ?? null,
                            blockTarget: b.targetLoadTotal,
                          })
                        : null;
                    const targetLoad = resolved
                      ? resolved.available
                        ? resolved.value
                        : null
                      : b.targetLoadTotal;
                    return (
                      <tr
                        key={b.weekNumber}
                        className="border-t border-hairline"
                      >
                        <td className="px-4 py-2 font-numeric text-label text-ink-secondary">
                          {b.weekNumber}
                        </td>
                        {/* Task 12 per-pair override: pre-migration the
                          week-number cell (above) was 80% white and
                          phase/target were 60% — a genuine
                          alpha pair that flattened onto one token in
                          Task 6. Phase and target move to ink-muted;
                          the week number keeps ink-secondary. */}
                        <td className="px-4 py-2 text-label capitalize text-ink-muted">
                          {b.phase}
                        </td>
                        <td className="px-4 py-2 text-right font-numeric text-label text-ink-muted">
                          {targetLoad != null ? Math.round(targetLoad) : "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </WeekSheet>
    ) : null;

  // The "races" destination (slice 2, task 3): RacesSection (743 lines —
  // add / edit demand / set status / remove races) used to render from two
  // mutually exclusive call sites below the plan-setup row — a
  // `Collapsible`-wrapped list when `races.length > 0`, a bare
  // `<RacesSection/>` when it was 0. Both are replaced by the one row that
  // opens this sheet. `hideHeading`: the old Collapsible trigger supplied
  // "Races" as its own label; here the sheet's own `<h2>` does, exactly the
  // role task 1/2 already gave it for WeekRationale/StandardWeek. Not gated
  // on `week`, matching both old call sites — races were reachable
  // whenever a plan existed (this whole function body is past the
  // `if (!plan) return` fork), open week or not.
  const racesSheet =
    sheetParam === "races" ? (
      <WeekSheet title={m.sheets.races} closeHref={resolvedHref({ sheet: "" })}>
        <RacesSection races={raceListItems} hideHeading />
      </WeekSheet>
    ) : null;

  // The "availability" destination (slice 2, task 4 — the one that fixes
  // the measured regression): AvailabilityWeekSwitcher and both IntakeForms
  // used to render inline below the day list, showing THIS week's seven
  // days a second time next to WeekStrip's own seven. Moved unchanged
  // (slice 3 replaces their innards with a drag timeline; redesigning them
  // here would double that work) behind this one row.
  //
  // `closeHref` clears `availability` alongside `sheet` — not just
  // `resolvedHref({ sheet: "" })` like the other three sheets. `sheetParam`
  // derives "availability" from `?availability=next` above whenever no
  // `?sheet=` is present; leaving `availability=next` in the URL after an
  // explicit close would make the very next render re-derive the same
  // sheet open again, so the X button, the backdrop, Escape and swipe-
  // dismiss — all four route through this one `closeHref` — would look
  // like they do nothing.
  //
  // Gated on `intake`, exactly as the section this replaces was: `intake`
  // is null only when there is nothing to show (Monday completed and no
  // next-week projection) — WeekTab's `SummaryRow` below carries the same
  // gate, so there is never a row pointing at an empty sheet.
  // The "plan review" destination (slice 2, task 5): PlanPreviewCard — 21
  // rows, ~1.5 phone screens — moved off the page and behind the banner
  // below it. Unlike the other three sheets above, this one didn't need a
  // richer destination; it needed to stop being the FIRST thing on the
  // page while a draft was pending, since it rendered directly under
  // SeasonProgress and pushed the athlete's actual open week (WeekStrip,
  // the day list, everything below) beneath the fold. Gated on
  // `draftPreview`, the same shape as `whyWeekSheet`'s `week` gate above:
  // no draft, nothing for this sheet to hold, and the banner that links
  // here is itself gated on `draftPreview` too, so there is never a row
  // pointing at an empty sheet.
  const planReviewSheet =
    sheetParam === "plan-review" && draftPreview ? (
      <WeekSheet
        title={m.sheets.planReview}
        closeHref={resolvedHref({ sheet: "" })}
      >
        <PlanPreviewCard preview={draftPreview} variant="sheet" />
      </WeekSheet>
    ) : null;

  // The library picker (athlete-chosen workouts). Opened from an empty day's
  // "Add a ride" link, which carries `?day=` alongside `?sheet=` so the sheet
  // knows which day it is adding to — `sp.day` is untrusted URL input and is
  // matched against the week's own dates before it reaches anything.
  //
  // The whole library is resolved HERE, on the server: LIBRARY is 103
  // workouts and renderProfile walks every step of every one, which is
  // exactly what for-day.ts's doc comment says to keep out of the client
  // bundle. Gated on `week` — there is no day to add to without one.
  // Read only when the picker is open: one extra query on every Week render
  // to answer a question only this sheet asks would be a poor trade.
  const pickFtpWatts =
    sheetParam === "pick-workout"
      ? ((
          await db.query.bodyPrefs.findFirst({
            where: eq(schema.bodyPrefs.userId, userId),
          })
        )?.ftpWatts ?? null)
      : null;
  const pickDay =
    sheetParam === "pick-workout" && week
      ? (week.days.find((d) => d.date === dayParam) ?? null)
      : null;
  const pickEligible = pickDay ? canAddWorkout(pickDay, todayYmd) : null;
  const pickWorkoutSheet =
    pickDay && pickEligible?.ok ? (
      <WeekSheet
        title={m.sheets.addRide}
        closeHref={resolvedHref({ sheet: "" })}
      >
        <WorkoutPicker
          date={pickDay.date}
          today={todayYmd}
          workouts={pickerWorkouts(
            recommendContextFor(
              week!.days,
              pickDay.date,
              band,
              week!.effectiveTarget
            )
          )}
          ftpWatts={pickFtpWatts}
          warning={
            pickDay.restIntent === "pre_race"
              ? m.warnPreRace
              : band === "red"
                ? m.warnRed
                : null
          }
        />
      </WeekSheet>
    ) : null;

  const availabilitySheet =
    sheetParam === "availability" && intake ? (
      <WeekSheet
        title={m.sheets.availability}
        closeHref={resolvedHref({ sheet: "", availability: "" })}
      >
        {intake.thisWeek && intake.nextWeek ? (
          <AvailabilityWeekSwitcher
            // See the switcher's own call site doc (unchanged from before
            // the move) for why this key is still needed even now that the
            // whole tree only mounts while the sheet is open: `sheetParam`
            // can stay "availability" across a navigation that only flips
            // `?availability=`, e.g. the push notification landing while an
            // explicit `?sheet=availability` is already in the URL, which
            // does not by itself remount this component.
            key={initialAvailabilityMode}
            thisWeek={intake.thisWeek}
            nextWeek={intake.nextWeek}
            initialMode={initialAvailabilityMode}
            sports={blockSheetSports}
            action={submitAvailability}
          />
        ) : intake.nextWeek ? (
          <IntakeForm
            heading={m.nextWeekAvailability}
            resolved={intake.nextWeek.resolved}
            dates={intake.nextWeek.dates}
            overrideDates={intake.nextWeek.overrideDates}
            verdict={intake.nextWeek.verdict}
            sports={blockSheetSports}
            action={submitAvailability}
            weekStart={intake.nextWeek.weekStart}
          />
        ) : intake.thisWeek ? (
          <IntakeForm
            resolved={intake.thisWeek.resolved}
            dates={intake.thisWeek.dates}
            overrideDates={intake.thisWeek.overrideDates}
            verdict={intake.thisWeek.verdict}
            sports={blockSheetSports}
            action={submitAvailability}
          />
        ) : null}
      </WeekSheet>
    ) : null;

  // Review finding 3 on ded5f64 (Minor): `overlay: whyWeekSheet ??
  // planSetupSheet` was correct — the two params are mutually exclusive —
  // but grows one `??` per task, and tasks 3-5 are all still coming. A map
  // keyed on `sheetParam` means each of them adds a key here instead of
  // another `??`. Each entry is still independently gated above (e.g.
  // whyWeekSheet is null unless `sheetParam === "why-week" && week`), so
  // indexing by `sheetParam` picks the one real overlay. Every TRAIN_SHEETS
  // member had an entry as of that task's own task 5 ("plan-review" was the
  // last); disclosure slice 1's task 5 added "fuelling" on top, once
  // TRAIN_SHEETS grew that member. The `?? null` below is what a future
  // retired destination would fall through to, not a gap this map still has.
  const sheetOverlays: Partial<Record<TrainSheetName, React.ReactNode>> = {
    "why-week": whyWeekSheet,
    "plan-setup": planSetupSheet,
    races: racesSheet,
    availability: availabilitySheet,
    "plan-review": planReviewSheet,
    "pick-workout": pickWorkoutSheet,
    fuelling: fuellingSheet,
  };

  // The page's one pinned primary action (review finding 1, task 4's fix
  // pass: IntakeForm's own "Confirm week" submit moved into the
  // "availability" sheet with the form it terminates, and the page was
  // left with none — the athlete's headline task went from a permanently
  // visible button to two taps and a scroll). Link-shaped, not a submit:
  // AvailabilityWeekSwitcher mounts this week's and next week's IntakeForm
  // at once, toggled by client-only state, so there is no single form a
  // page-level button could bind its `formAction` to — see PinnedAction's
  // own `LinkProps` doc comment. The spec's own pinned-label list already
  // includes a pure-navigation entry ("Set next week's availability")
  // alongside the two submits, so this isn't a workaround, it's the shape
  // the spec described.
  //
  // The label follows the tense the athlete is actually in — a button
  // that still says "Set this week's availability" after the athlete
  // confirmed on Monday is noise, not a shortcut:
  //   - this week's half is still open (Monday hasn't completed it) AND
  //     unconfirmed → "Set this week's availability", landing on the
  //     sheet in its default (this-week) mode.
  //   - otherwise, whenever a next week is still worth setting →
  //     "Set next week's availability", reusing `nextWeekAvailabilityHref`
  //     verbatim rather than re-deriving the identical link the rolling
  //     day list's own CTA already builds above.
  //   - neither applies → no label, so the bar does not render at all.
  //     `intake` being non-null already guarantees `thisWeek` or
  //     `nextWeek` is set (see its own assembly above: the whole block is
  //     gated on `!mondayCompleted || projected`), so this is a defensive
  //     fallback rather than a state this app's own invariants can
  //     currently reach — kept because "hide when there is nothing behind
  //     the link" is the same rule the "Availability" `SummaryRow` below
  //     already lives by, not a new one invented for this button.
  //
  // I2, final whole-branch review: this used to say "Confirm week" — a
  // claim the tap itself never honoured, since PinnedAction renders a
  // `<Link>` here (see its own `LinkProps` doc comment above), not a
  // submit; the real "Confirm week" button is IntakeForm's, inside the
  // sheet this link only navigates to. An athlete who tapped it got an
  // editor, not a confirmation, and then had to press a SECOND,
  // identically-labelled control to do what the first one claimed.
  // Renamed to the same imperative-navigation phrasing the sibling
  // "Set next week's availability" label already uses (and the spec's
  // own pinned-label list already sanctions) — a link-shaped pinned
  // action promises to take you somewhere, never to have done something
  // on your behalf. `pinnedAvailabilityThisWeek` also drives whether the
  // "Availability" `SummaryRow` below renders at all: in this exact
  // state its href is byte-identical to this link's, so showing both was
  // two controls to one destination (option b of the two the review
  // offered; see the row's own comment for why b over a).
  const pinnedAvailabilityThisWeek =
    !week?.availabilityConfirmedAt && !!intake?.thisWeek;
  const pinnedAvailabilityLabel = pinnedAvailabilityThisWeek
    ? m.setThisWeek
    : intake?.nextWeek
      ? m.setNextWeek
      : null;
  const pinnedAvailabilityHref = pinnedAvailabilityThisWeek
    ? resolvedHref({ sheet: "availability" })
    : nextWeekAvailabilityHref;

  return {
    content: (
      <>
        <TrainHeader
          locale={locale}
          tab="week"
          href={resolvedHref}
          subtitle={subtitle}
          weekDates={
            week
              ? formatDayRange(
                  week.weekStart,
                  addDaysYmd(week.weekStart, 6),
                  locale
                )
              : undefined
          }
          action={chip}
        />

        {/* Only ever set once a plan and an open week both exist — see the
          `verdict` const above. Renders nothing (not a fallback sentence)
          whenever verdictLine itself declines to make a claim: nothing is
          always better than a cheerful lie. */}
        {verdict && (
          <p className="mb-4 text-body font-bold text-ink-primary">
            {verdictNode(verdict.text, verdict.emphasis)}
          </p>
        )}
        <SeasonProgress
          locale={locale}
          progressPct={progressPct}
          weeksToRace={weeksToRace}
          raceName={raceName}
        />

        {/* PlanPreviewCard itself moved into the "plan-review" sheet above
          (slice 2, task 5) — this banner is the one row that replaces it.
          It used to render here directly, 21 rows deep, pushing
          everything below (WeekStrip, the day list, the rest of this
          branch) below the fold for as long as the draft stayed
          unconfirmed.
          No manual `hover:bg-surface-overlay` here (review finding 5):
          `--glass-bg` resolves to `--surface-raised`, which equals
          `--surface-overlay` in light mode (both #ffffff), so that utility
          was a no-op there — and it was also redundant even where it did
          work, since `.glass:hover` (globals.css) already gives every
          glass row its own theme-safe hover affordance (a lift + shadow),
          the same one SummaryRow's identical `.glass` link rows rely on
          without any hover utility of their own. */}
        {/* Desktop (xl): the week on the left, the rows that open a sheet
          on the right. One column in DOM order everywhere below that. */}
        <div className="xl:grid xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] xl:items-start xl:gap-x-6">
          <div>
            {/* This week's availability is still open: the week's headline task,
          first on the page and in ordinary flow. See the note on its
          next-week counterpart at the end of this fragment. */}
            {pinnedAvailabilityLabel && pinnedAvailabilityThisWeek && (
              <PinnedAction
                label={pinnedAvailabilityLabel}
                href={pinnedAvailabilityHref}
                variant="inline"
              />
            )}

            {draftPreview && (
              <Link
                href={resolvedHref({ sheet: "plan-review" })}
                className="mb-4 flex items-center justify-between gap-3 rounded-[14px] glass px-3.5 py-2.5 text-caption text-ink-secondary"
              >
                <span>{m.planReady(draftPreview.weeksTotal)}</span>
                <span className="shrink-0 text-label font-bold text-accent">
                  {m.review}
                </span>
              </Link>
            )}

            {week ? (
              <>
                <section className="mb-4">
                  <WeekStrip
                    locale={locale}
                    days={week.days}
                    marks="bars"
                    selectedDate={openDate}
                    hrefForDay={(date) => resolvedHref({ day: date })}
                  />
                </section>

                <WeekDayList
                  locale={locale}
                  days={week.days}
                  today={todayYmd}
                  addRideHref={Object.fromEntries(
                    week.days
                      .filter(
                        (d) =>
                          d.workouts.length === 0 &&
                          canAddWorkout(d, todayYmd).ok
                      )
                      .map((d) => [
                        d.date,
                        resolvedHref({ sheet: "pick-workout", day: d.date }),
                      ])
                  )}
                  openDate={openDate}
                  nextWeek={nextWeekPreview}
                  actuals={dayActuals}
                  /* Resolved HERE, on the server, and only for the open day.
                 workoutForDay reaches LIBRARY — thirty workouts of data that
                 have no business in the client bundle — and it is pure, so
                 there is nothing to await and nothing to cache. A null entry
                 is the library refusing, and the row then renders exactly
                 what it did before this feature existed. */
                  structured={openDaySlot?.workouts.map((w) =>
                    workoutForDay(w, openDate)
                  )}
                />

                {/* C1, final whole-branch review: this used to bind to
              todaySlot/todayYmd while rendering directly beneath the OPEN
              day's row (WeekDayList, just above). Task 4 moved the open day
              off "today" everywhere else on this tab — the verdict, the
              strip, WeekDayList itself — and missed this call site, so a
              Wednesday spent looking at Saturday's long ride showed
              Wednesday's own fuelling instead (or nothing, when Wednesday
              was a rest day). The spec (§3, "The week card") puts fuelling
              INSIDE the open day; openDaySlot/openDate is that day.
              Disclosure slice 1, task 5: the open card (formerly
              FuellingCard) collapsed to this one line plus an ⓘ — the detail
              itself now lives in `fuellingSheet` above, opened from
              `href`. `openDaySlot &&` stays (FuellingLine itself only
              handles an empty `workouts` array, not a missing day slot). */}
                {openDaySlot && (
                  <FuellingLine
                    locale={locale}
                    workouts={openDaySlot.workouts}
                    bodyMassKg={bodyMassKg}
                    href={resolvedHref({ sheet: "fuelling" })}
                  />
                )}
              </>
            ) : (
              <section className="mb-6">
                <form className="glass rounded-[18px] p-5">
                  <p className="text-caption leading-relaxed text-ink-secondary">
                    {m.notPlanned}
                  </p>
                  <div className="mt-4">
                    <PinnedAction
                      label={m.planThisWeek}
                      formAction={startWeek}
                    />
                  </div>
                </form>
              </section>
            )}
          </div>

          {/* The rows that open a sheet. On a phone they follow the week, as
          before; from xl up they are the column beside it (see the grid
          above). The "not planned yet" form moved up into the main column
          with the week it stands in for: it only renders when there is no
          week, and then nothing in this `week &&` group renders, so the
          order on a phone is unchanged. */}
          <div>
            {week && (
              <>
                {/* WeekRationale, EventReadiness, the adjustments list and the
              race-pacing prose all moved into the "why-week" sheet below —
              this is the one row that replaces all four (slice 2, task 1).
              Gated on `rationale`, exactly as WeekRationale's own render
              used to be: both are set only once an open week exists. */}
                {rationale && (
                  <div className="mb-4">
                    <SummaryRow
                      label={m.sheets.whyWeek}
                      badge={
                        adjustments.length > 0
                          ? m.changeCount(adjustments.length)
                          : undefined
                      }
                      href={resolvedHref({ sheet: "why-week" })}
                    />
                  </div>
                )}

                {card.race && (
                  <>
                    {/* The chip's own mb-6 moved to its call sites in v0.99 slice 1
                  (Today's redesign owns block spacing there). Train is a later
                  slice, and the goalNote below is tuned to collapse against
                  this 24px — without it the note is pulled onto the chip. */}
                    <div className="mb-6">
                      <RaceChip {...card} locale={locale} />
                    </div>
                    {card.race.goalNote && (
                      <p className="-mt-5 mb-6 px-1 text-label text-ink-muted">
                        {card.race.goalNote}
                      </p>
                    )}
                  </>
                )}

                {/* AvailabilityWeekSwitcher and both IntakeForms moved into the
              "availability" sheet above — this is the one row that
              replaces them (slice 2, task 4, the task that fixes the
              measured regression: this section used to render THIS week's
              seven days a second time, right below WeekStrip's own seven).
              Gated on `intake`, exactly as the section it replaces was —
              AND, since I2 (final whole-branch review), on NOT
              `pinnedAvailabilityThisWeek`: in that state this row's href
              (`resolvedHref({ sheet: "availability" })`, unchanged below)
              is byte-identical to the pinned action's own, so showing
              both was two controls to one destination in a slice whose
              whole purpose was cutting control count (measured 21 → 17).
              Option (b) of the two the review offered, over (a)
              "relabel and keep both": the branch's own stated purpose is
              cutting control count, and once the pinned link is honestly
              labelled (done above), a summary row pointed at the exact
              same URL adds a second tap to the identical destination
              with no distinct information of its own — the row's only
              extra content, the hours badge, is one tap away either way,
              behind the same sheet. The row keeps its place once next
              week's half is the live one instead: `pinnedAvailabilityHref`
              is then `nextWeekAvailabilityHref` (`?availability=next`),
              a genuinely different landing mode than this row's plain
              link, so the two are not the same control twice. */}
                {intake && !pinnedAvailabilityThisWeek && (
                  <div className="mb-6">
                    <SummaryRow
                      label={m.sheets.availability}
                      badge={availabilityBadge}
                      href={resolvedHref({ sheet: "availability" })}
                    />
                  </div>
                )}
              </>
            )}

            {/* PlanStyleSwitch, SeasonModeSwitch, the Standard week
          Collapsible's contents and the Remaining skeleton Collapsible's
          contents all moved into the "plan-setup" sheet above — this is
          the one row that replaces all four (slice 2, task 2). Not gated
          on `week` or on either block having content: the switches were
          reachable whenever a plan exists before this move too (this
          whole function body is past the `if (!plan) return` fork), which
          this row preserves unchanged. */}
            <div className="mb-5">
              <SummaryRow
                label={m.sheets.planSetup}
                href={resolvedHref({ sheet: "plan-setup" })}
              />
            </div>

            {/* The next race already has its chip above with the countdown and
          form outlook. This is the management list (add / edit demand /
          set status / remove), moved into the "races" sheet above — this
          is the one row that replaces both old call sites (a
          Collapsible-wrapped list when races.length > 0, a bare
          RacesSection otherwise). No badge when there are no races yet —
          the empty case still needs a way in, and the sheet holds the
          empty-state UI RacesSection already provides, unchanged. */}
            <div className="mb-5">
              <SummaryRow
                label={m.sheets.races}
                badge={races.length > 0 ? String(races.length) : undefined}
                href={resolvedHref({ sheet: "races" })}
              />
            </div>
          </div>
        </div>

        {/* I1, final whole-branch review: this used to render INSIDE the
          `week ? (…)` branch, between the Availability and Plan setup
          rows — `PinnedAction` is `position: sticky`, so it always
          reserves its own in-flow slot, and that slot sat mid-document
          instead of at the bottom the spec's wireframe puts it (§3, "The
          new Week, top to bottom"): the ~78px gap visible in
          `.screenshots/week-slice2/train-dark-phone.png`, and at maximum
          scroll the button un-stuck and reappeared THERE instead of at
          the bottom. Moved to the end of the returned fragment, after
          every summary row (Why this week / Availability / Plan setup /
          Races), so the reserved slot — and the un-stuck button — land
          last, matching the wireframe. Still gated on
          `pinnedAvailabilityLabel`, unchanged: that's non-null only once
          `week` and `intake` both exist (see their own derivations
          above), so this renders nothing in the plan-empty branch, which
          has its own "Plan this week" PinnedAction. */}
        {/* 2026-12 UX audit: no longer sticky. This link is present all
          week, so pinned it sat over the day list and these rows for good.
          While THIS week is still unconfirmed it is the page's headline task
          and renders first, above the week strip (see the matching block
          near the top of this fragment). Once that is done, what remains is
          next week's — worth offering, not worth leading with — and it stays
          here, at the end of the page, in ordinary flow. */}
        {pinnedAvailabilityLabel && !pinnedAvailabilityThisWeek && (
          <PinnedAction
            label={pinnedAvailabilityLabel}
            href={pinnedAvailabilityHref}
            variant="inline"
          />
        )}
      </>
    ),
    overlay: sheetParam ? (sheetOverlays[sheetParam] ?? null) : null,
  };
}
