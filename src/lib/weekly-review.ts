/**
 * Weekly review generator — one proactive summary per user per review cycle,
 * written into the weekly thread (kind='weekly'). LLM-phrased when a provider
 * is configured, deterministic template otherwise. Never throws to callers.
 *
 * Scheduling: fires from the post-sync hook once the user's configured weekly
 * slot (day + hour, default Monday 07:00 — the notification_prefs column
 * default, see FALLBACK_REVIEW_HOUR below) has passed and no review exists
 * since that slot. Also re-checked every scheduler tick past BACKSTOP_HOUR
 * (scheduler.ts) so the slot doesn't have to wait for the next day's sync to
 * notice it's due — before that re-check existed, a 07:00 slot checked only
 * at the once-daily 05:00 sync always read as "not due yet" and fired a full
 * day late, every cycle. Exact-hour matching would silently never fire,
 * because syncs run at SYNC_HOUR, not at the user's review hour.
 */
import {
  and,
  desc,
  eq,
  gte,
  isNotNull,
  lte,
  ne,
  count,
  avg,
} from "drizzle-orm";
import { generateText } from "ai";
import { db, schema } from "@/lib/db";
import { getActivePlan } from "@/lib/active-plan";
import { logger } from "@/lib/logger";
import { resolveProvider } from "@/lib/llm-provider";
import { recordLlmUsage } from "@/lib/llm-usage";
import { buildSystemPrompt, languageDirective } from "@/lib/coach-persona";
import { deriveDayActuals } from "@/lib/week-plan/actuals";
import { addDaysYmd } from "@/lib/week-plan/service";
import {
  instantInZone,
  mondayOfYmd,
  serverTimezone,
  shiftYmd,
  weekdayOfYmd,
  ymdInZone,
} from "@/lib/timezone";
import { getUserTimezone } from "@/lib/user-timezone";
import { ctlBaselineYmd } from "@/lib/weekly-review-window";
import { weekAdherencePct, weekTargetLoad } from "@/lib/week-plan/volume";

export const WEEKLY_THREAD_TITLE = "Weekly Review";
/**
 * Fallback weekly/monthly review hour used ONLY when a user has no
 * notification_prefs row at all — `notification_prefs.weekly_review_hour`
 * is `smallint NOT NULL DEFAULT 7` (schema.ts), so for every user who has a
 * prefs row (getOrCreatePrefs in push.ts creates one for every user) this
 * constant is never consulted; the operative default is the column's own 7,
 * not this value. Kept distinct from BACKSTOP_HOUR (scheduler.ts, 9): that's
 * the hour past which the scheduler re-checks a due review, not the review's
 * own configured slot. No design doc found — a defensive default for a
 * structurally near-unreachable code path. Confidence: Low.
 */
export const FALLBACK_REVIEW_HOUR = 9;

/** Returns "2026-W03" style ISO week string for a given date. */
function isoWeekLabel(ymd: string): string {
  const year = ymd.slice(0, 4);
  const start = mondayOfYmd(`${year}-01-04`);
  const days =
    (Date.parse(`${ymd}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`)) /
    86_400_000;
  const weekNum = Math.floor(days / 7) + 1;
  return `${year}-W${String(weekNum).padStart(2, "0")}`;
}

/** Most recent occurrence of the configured weekly slot, always in the past week. */
export function mostRecentSlot(
  now: Date,
  reviewDay: number,
  reviewHour: number,
  timeZone: string = serverTimezone()
): Date {
  const today = ymdInZone(now, timeZone);
  const dayDiff = (weekdayOfYmd(today) - reviewDay + 7) % 7;
  const slotDay = shiftYmd(today, -dayDiff);
  const slot = instantInZone(slotDay, reviewHour * 60, timeZone);
  if (slot <= now) return slot;
  return instantInZone(shiftYmd(slotDay, -7), reviewHour * 60, timeZone);
}

/**
 * The Monday of the week this review is about.
 *
 * Sunday is the only day that belongs to the week it closes. Every other day
 * sits inside a week that is still running, so the most recent COMPLETE week
 * is the previous one — which is why this was a flat `mondayOf(now) - 7` while
 * the slot defaulted to Monday.
 *
 * Moving the slot to Sunday evening (so the athlete gets the week's story
 * while it is still the week, and can plan the next one) breaks that
 * assumption: on Sunday 2026-09-13 the flat formula reviews 2026-08-31..09-06,
 * the week BEFORE the one that is ending. It would have been a full set of
 * real figures describing the wrong seven days, which is the one failure this
 * file's own window comment exists to prevent.
 *
 * Keyed on the SLOT rather than on `now`, so a review that fires late — the
 * 09:00 backstop picking up a missed Sunday evening — still describes the week
 * its slot belonged to.
 */
export function reviewWeekStartFor(
  slot: Date,
  timeZone: string = serverTimezone()
): string {
  const slotDay = ymdInZone(slot, timeZone);
  const monday = mondayOfYmd(slotDay);
  return weekdayOfYmd(slotDay) === 0 ? monday : shiftYmd(monday, -7);
}

async function findOrCreateWeeklyThread(userId: string) {
  const existing = await db.query.chatThreads.findFirst({
    where: and(
      eq(schema.chatThreads.userId, userId),
      eq(schema.chatThreads.kind, "weekly")
    ),
  });
  if (existing) return existing;
  const [created] = await db
    .insert(schema.chatThreads)
    .values({ userId, title: WEEKLY_THREAD_TITLE, kind: "weekly" })
    .returning();
  return created;
}

export async function getLatestWeeklyReview(userId: string): Promise<{
  text: string;
  threadId: string;
  createdAt: Date;
} | null> {
  const thread = await db.query.chatThreads.findFirst({
    where: and(
      eq(schema.chatThreads.userId, userId),
      eq(schema.chatThreads.kind, "weekly")
    ),
  });
  if (!thread) return null;
  // Reviews are stored as assistant messages so the thread UI renders them.
  const msg = await db.query.chatMessages.findFirst({
    where: and(
      eq(schema.chatMessages.threadId, thread.id),
      eq(schema.chatMessages.role, "assistant")
    ),
    orderBy: [desc(schema.chatMessages.createdAt)],
  });
  if (!msg) return null;
  return { text: msg.content, threadId: thread.id, createdAt: msg.createdAt };
}

export async function generateWeeklyReview(userId: string): Promise<void> {
  const now = new Date();
  const timeZone = await getUserTimezone(userId);

  // ── Due-since-slot guard ────────────────────────────────────────────────
  const prefs = await db.query.notificationPrefs.findFirst({
    where: eq(schema.notificationPrefs.userId, userId),
  });
  // The OPERATIVE default is the column's own (notification_prefs.
  // weekly_review_day, Sunday since migration 0049) — getOrCreatePrefs in
  // push.ts writes a row for every user, so this `?? ` is the rowless path
  // only, and it is deliberately NOT the product default: the hour beside it
  // is FALLBACK_REVIEW_HOUR, which is shared with the monthly report and
  // pinned to the 09:00 backstop rather than to the review's own evening.
  const reviewDay = prefs?.weeklyReviewDay ?? 0;
  // FALLBACK_REVIEW_HOUR only applies when prefs is undefined (no row at
  // all) — see its own doc comment above for why that's rare in practice.
  const reviewHour = prefs?.weeklyReviewHour ?? FALLBACK_REVIEW_HOUR;
  const slot = mostRecentSlot(now, reviewDay, reviewHour, timeZone);

  const weekLabel = isoWeekLabel(ymdInZone(now, timeZone));

  // ── At-most-once-per-cycle guard ───────────────────────────────────────
  const thread = await findOrCreateWeeklyThread(userId);
  const latest = await db.query.chatMessages.findFirst({
    where: eq(schema.chatMessages.threadId, thread.id),
    orderBy: desc(schema.chatMessages.createdAt),
  });
  if (latest && latest.createdAt >= slot) {
    return; // already reviewed this cycle
  }

  // ── Skip if insufficient data ──────────────────────────────────────────
  // This gate is deliberately still a rolling 7-day window off raw
  // start_date — a "did anything happen recently" check, not a reported
  // number, so it does not need calendar-week or local-day bucketing.
  const sevenDaysAgo = new Date(now);
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const todayYmd = ymdInZone(now, timeZone);

  // Strava-sourced rows are excluded from every aggregate below: these
  // numbers feed the LLM prompt and plan adherence (Strava API AI clause).
  const [activityCount] = await db
    .select({ n: count() })
    .from(schema.activities)
    .where(
      and(
        eq(schema.activities.userId, userId),
        ne(schema.activities.provider, "strava"),
        gte(schema.activities.startDate, sevenDaysAgo)
      )
    );

  if ((activityCount?.n ?? 0) < 3) {
    logger.info("weekly review skipped — insufficient activities", {
      userId,
      count: activityCount?.n ?? 0,
    });
    return;
  }

  // The calendar week that just closed — the same window rolloverWeekPlan
  // uses, so the review's number and the stored number agree BY
  // CONSTRUCTION rather than by coincidence.
  //
  // This replaced a rolling 7-day window over raw start_date. That window
  // was neither a calendar week nor local-day bucketed, and it skipped the
  // coalesce(start_date_local, start_date) every other surface uses — so
  // the athlete was told a number no other screen agreed with, and the
  // message is stored verbatim and never rewritten.
  //
  // deriveDayActuals already excludes Strava (Nov 2024 API agreement) and
  // already coalesces the local timestamp, so routing through it closes all
  // three problems at once.
  const reviewWeekStart = reviewWeekStartFor(slot, timeZone);
  const reviewWeekEnd = addDaysYmd(reviewWeekStart, 6);
  const prevWeekStart = addDaysYmd(reviewWeekStart, -7);

  const [thisWeekDays, prevWeekDays] = await Promise.all([
    deriveDayActuals(userId, reviewWeekStart, reviewWeekEnd),
    deriveDayActuals(userId, prevWeekStart, addDaysYmd(prevWeekStart, 6)),
  ]);

  const sumLoad = (days: Awaited<ReturnType<typeof deriveDayActuals>>) =>
    Object.values(days).reduce((s, d) => s + d.load, 0);
  const sumCount = (days: Awaited<ReturnType<typeof deriveDayActuals>>) =>
    Object.values(days).reduce((s, d) => s + d.count, 0);

  // ── Gather this week's data ────────────────────────────────────────────
  const [thisWeekMetrics] = await db
    .select({
      avgReadiness: avg(schema.dailyMetrics.readiness).mapWith(Number),
    })
    .from(schema.dailyMetrics)
    .where(
      and(
        eq(schema.dailyMetrics.userId, userId),
        gte(schema.dailyMetrics.date, reviewWeekStart),
        lte(schema.dailyMetrics.date, reviewWeekEnd)
      )
    );

  // ── Current CTL/ATL/TSB from the resolved daily_metrics figure ─────────
  // Not wellness_daily directly — that's the raw provider input only,
  // null for a manual-only or Strava-only athlete even when the native
  // engine resolved real numbers. See
  // docs/specs/2026-08-10-ctl-atl-tsb-readiness-ownership-design.md.
  const latestMetrics = await db.query.dailyMetrics.findFirst({
    where: and(
      eq(schema.dailyMetrics.userId, userId),
      isNotNull(schema.dailyMetrics.ctl)
    ),
    orderBy: desc(schema.dailyMetrics.date),
  });

  const weekLoad = sumLoad(thisWeekDays);
  const prevLoad = sumLoad(prevWeekDays);
  const sessions = sumCount(thisWeekDays);
  const prevSessions = sumCount(prevWeekDays);
  const avgReadiness = Math.round(thisWeekMetrics?.avgReadiness ?? 0);
  const ctl = Math.round(latestMetrics?.ctl ?? 0);
  const atl = Math.round(latestMetrics?.atl ?? 0);
  const tsb = ctl - atl;
  const delta =
    prevLoad > 0 ? Math.round(((weekLoad - prevLoad) / prevLoad) * 100) : 0;

  // CTL delta over the SAME calendar week as load, sessions and readiness —
  // all four are rendered in one sentence below and must mean one thing.
  const prevMetrics = await db.query.dailyMetrics.findFirst({
    where: and(
      eq(schema.dailyMetrics.userId, userId),
      isNotNull(schema.dailyMetrics.ctl),
      lte(schema.dailyMetrics.date, ctlBaselineYmd(reviewWeekStart))
    ),
    orderBy: desc(schema.dailyMetrics.date),
  });
  const ctlDelta = Math.round(
    (latestMetrics?.ctl ?? 0) - (prevMetrics?.ctl ?? 0)
  );

  // ── Plan adherence (read-only here; writes happen after the review is
  //    stored, so a crash can't advance the plan without a review) ─────────
  const activePlan = await getActivePlan(userId);

  const currentBlock = activePlan
    ? await db.query.trainingBlocks.findFirst({
        where: and(
          eq(schema.trainingBlocks.planId, activePlan.id),
          eq(schema.trainingBlocks.weekNumber, activePlan.currentWeek)
        ),
      })
    : null;

  // The just-reviewed week's own materialized row, if it has one — read
  // BEFORE rolloverWeekPlan runs below, so `activePlan.currentWeek` still
  // names the week this review is about, not the one it rolls into.
  const currentWeekPlan = activePlan
    ? await db.query.weekPlans.findFirst({
        where: and(
          eq(schema.weekPlans.planId, activePlan.id),
          eq(schema.weekPlans.skeletonWeek, activePlan.currentWeek)
        ),
        orderBy: desc(schema.weekPlans.weekStart),
      })
    : null;

  const planAdherence = currentBlock
    ? {
        weekNumber: currentBlock.weekNumber,
        targetLoad: (() => {
          const resolved = weekTargetLoad({
            effectiveTarget: currentWeekPlan?.effectiveTarget ?? null,
            blockTarget: currentBlock.targetLoadTotal,
          });
          return resolved.available ? resolved.value : 0;
        })(),
        actualLoad: weekLoad,
        adherencePct: weekAdherencePct({
          effectiveTarget: currentWeekPlan?.effectiveTarget ?? null,
          blockTarget: currentBlock.targetLoadTotal,
          actualLoad: weekLoad,
        }),
      }
    : null;

  // ── The week ahead ─────────────────────────────────────────────────────
  //
  // Leads the message, because it is the half the athlete can still act on.
  // The review moved to Sunday evening for exactly this: what is coming is
  // worth more the evening before it starts than it is on Wednesday.
  //
  // "Next" is the week AFTER the one under review, which lands correctly for
  // either slot: from a Sunday slot the reviewed week is the one ending, so
  // this is the week starting tomorrow; from a Monday slot the reviewed week
  // is the one just closed, so this is the week the athlete is now in.
  //
  // projectWeek returns a forecast when no week_plans row exists yet — the
  // normal Sunday case, since the rollover runs on Monday — and reads the real
  // row once there is one. Best-effort: a review that cannot see next week is
  // still worth sending, and this must never be the reason one is not.
  const aheadWeekStart = addDaysYmd(reviewWeekStart, 7);
  let aheadLine = "";
  try {
    const { projectWeek } = await import("@/lib/week-plan/project");
    const { weekAheadSentence } = await import("@/lib/week-plan/week-ahead");
    const ahead = await projectWeek(userId, aheadWeekStart, now);
    if (ahead) {
      aheadLine =
        `🗓️ Next week: ${weekAheadSentence(ahead.days, ahead.target.hours)}` +
        `${ahead.provisional ? " (provisional)" : ""}.\n`;
    }
  } catch (err) {
    logger.warn("weekly review could not project the week ahead", {
      userId,
      message: err instanceof Error ? err.message : String(err),
    });
  }

  // ── Generate review ────────────────────────────────────────────────────
  const templateText =
    aheadLine +
    `📊 Week in review: ${Math.round(weekLoad)} load across ${sessions} sessions ` +
    `(${delta >= 0 ? "↑" : "↓"} ${Math.abs(delta)}% vs last week). ` +
    `Readiness averaged ${avgReadiness}. CTL ${ctl} (${ctlDelta >= 0 ? "+" : ""}${ctlDelta}).` +
    (planAdherence
      ? ` Plan week ${planAdherence.weekNumber}: ${planAdherence.adherencePct}% adherence.`
      : "");

  // v0.9.2 plan drift — quoted from the week's rollover adjustments (the
  // deterministic reasons carry the effective-vs-skeleton numbers); never
  // computed by the LLM.
  let driftLine = "";
  const { getOpenWeekPlan, listAdjustments } =
    await import("@/lib/week-plan/service");
  const openWeek = await getOpenWeekPlan(userId);
  if (openWeek) {
    const rolloverReasons = (await listAdjustments(openWeek.id))
      .filter((a) => a.trigger === "weekly_rollover")
      .map((a) => a.reason);
    driftLine =
      rolloverReasons.length > 0
        ? `Plan drift: this week's target was adjusted at rollover — ${rolloverReasons.join("; ")}\n`
        : "";
  }

  let text = templateText;
  try {
    const resolved = await resolveProvider(userId, "quick");
    if (resolved) {
      const instruction =
        `You are generating a weekly training review.\n\n` +
        `## This Week's Data\n` +
        `Total load: ${Math.round(weekLoad)} (last week: ${Math.round(prevLoad)}, delta: ${delta}%)\n` +
        `Sessions: ${sessions} (last week: ${prevSessions})\n` +
        `Avg readiness: ${avgReadiness}/100\n` +
        `CTL: ${ctl} (Δ ${ctlDelta}), ATL: ${atl}, TSB: ${tsb}\n` +
        (planAdherence
          ? `Plan adherence: ${planAdherence.adherencePct}% (target ${planAdherence.targetLoad}, actual ${planAdherence.actualLoad})\n`
          : "") +
        driftLine +
        (aheadLine ? `\n## The Week Ahead\n${aheadLine}` : "") +
        `\n## Instructions\n` +
        (aheadLine
          ? `- OPEN with the week ahead: it is what the athlete can still act on, and this arrives the evening before it starts\n` +
            `- Quote its session count and hours as given; never restate them as your own estimate\n` +
            `- Then the week just gone, briefly\n`
          : `- Lead with the headline: bigger/smaller/recovery week\n`) +
        `- Comment on readiness trend and recovery quality\n` +
        `- End with one actionable suggestion for next week\n` +
        `- Keep it to 3-4 sentences. Plain text only — no tool calls, no charts.`;

      const user = await db.query.users.findFirst({
        where: eq(schema.users.id, userId),
      });
      const system = buildSystemPrompt({
        userName: user?.name ?? "the athlete",
        todayDate: todayYmd,
        personality: resolved.personality,
        language: resolved.language,
      });

      const res = await generateText({
        model: resolved.provider(resolved.model),
        system,
        prompt: languageDirective(instruction, resolved.language),
        abortSignal: AbortSignal.timeout(15_000),
      });
      const out = res.text;
      await recordLlmUsage({
        userId,
        model: resolved.model,
        slot: resolved.slot,
        purpose: "weekly",
        inputTokens: res.totalUsage?.inputTokens ?? res.usage?.inputTokens,
        outputTokens: res.totalUsage?.outputTokens ?? res.usage?.outputTokens,
      });
      if (out.trim()) text = out.trim();
    }
  } catch (err) {
    logger.warn("weekly review LLM failed — using template", {
      userId,
      message: err instanceof Error ? err.message : String(err),
    });
  }

  // ── Store (assistant role so the thread UI renders it) ────────────────
  await db.insert(schema.chatMessages).values({
    threadId: thread.id,
    role: "assistant",
    content: text,
    toolCalls: {
      week: weekLabel,
      generated: text === templateText ? "template" : "llm",
    },
  });
  await db
    .update(schema.chatThreads)
    .set({ updatedAt: now })
    .where(eq(schema.chatThreads.id, thread.id));

  // Plan side-effects LAST: the stored review is the idempotency marker, so
  // a retry after a crash here can at worst redo these writes once.
  //
  // training_blocks actuals are deliberately NOT written here. rolloverWeekPlan
  // writes them below from bookWeekActuals/weekActuals — the plan-shaped
  // count of sessions completed, which is a different question from the
  // activity count this message reports. Two writers meant the review's
  // figure landed first and was silently overwritten; one writer means there
  // is nothing to diverge.
  if (activePlan && currentBlock && planAdherence) {
    await db
      .update(schema.trainingPlans)
      .set({ currentWeek: activePlan.currentWeek + 1 })
      .where(
        and(
          eq(schema.trainingPlans.id, activePlan.id),
          eq(schema.trainingPlans.currentWeek, activePlan.currentWeek)
        )
      );
  }

  // v0.9.2: the living week — close last week's plan, materialize this one.
  try {
    const { rolloverWeekPlan } = await import("@/lib/week-plan/service");
    await rolloverWeekPlan(userId);
  } catch (err) {
    logger.warn("week-plan rollover failed", {
      userId,
      message: err instanceof Error ? err.message : String(err),
    });
  }

  logger.info("weekly review generated", {
    userId,
    weekLabel,
    sessions,
    weekLoad,
  });
}
