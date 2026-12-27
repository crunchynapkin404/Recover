"use server";

import { revalidatePath } from "next/cache";
import { db, schema } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { computeDailyMetrics } from "@/lib/metrics";
import { daysAgoYmd } from "@/lib/timezone";
import { getUserTimezone } from "@/lib/user-timezone";

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;
const MIN_NEED_SECS = 4 * 3600;
const MAX_NEED_SECS = 12 * 3600;
// v0.10 Honest Load: athlete thresholds for the native load engine.
const MIN_MAX_HR = 100;
const MAX_MAX_HR = 230;
const MIN_FTP = 50;
const MAX_FTP = 600;
/** v0.46: the running anchor, the exact analogue of ftpWatts. */
const MIN_THRESHOLD_PACE = 150;
const MAX_THRESHOLD_PACE = 600;
/**
 * Human lift bounds, wide on purpose: the point is to reject a typo or a
 * unit mix-up (a 500kg squat, a 2kg deadlift), not to judge the athlete.
 */
const MIN_ONE_RM_KG = 10;
const MAX_ONE_RM_KG = 400;
/**
 * Display names for the validation message below — keyed by the field name
 * with its `OneRmKg` suffix already stripped. Without this the message
 * rendered the raw camelCase field name verbatim ("overheadPress 1RM must
 * be between...").
 */
const LIFT_DISPLAY_NAMES: Record<string, string> = {
  squat: "Squat",
  bench: "Bench",
  deadlift: "Deadlift",
  overheadPress: "Overhead press",
};
/** Threshold changes re-shape computed load this far back. */
const RECOMPUTE_WINDOW_DAYS = 90;

export async function setBodyPrefs(input: {
  wakeTime: string | null;
  sleepNeedSecs: number;
  maxHr: number | null;
  ftpWatts: number | null;
  ftpWattsIndoor: number | null;
  thresholdPaceSecPerKm: number | null;
  squatOneRmKg: number | null;
  benchOneRmKg: number | null;
  deadliftOneRmKg: number | null;
  overheadPressOneRmKg: number | null;
}): Promise<{ ok: boolean; message?: string }> {
  const user = await requireUser();

  // Empty string means "cleared", not "00:00" — clearing must be possible.
  const wakeTime = input.wakeTime?.trim() ? input.wakeTime.trim() : null;
  if (wakeTime != null && !HHMM.test(wakeTime)) {
    return { ok: false, message: "Wake time must look like 07:00." };
  }
  if (
    !Number.isFinite(input.sleepNeedSecs) ||
    input.sleepNeedSecs < MIN_NEED_SECS ||
    input.sleepNeedSecs > MAX_NEED_SECS
  ) {
    return {
      ok: false,
      message: "Sleep target must be between 4 and 12 hours.",
    };
  }
  if (
    input.maxHr != null &&
    (!Number.isInteger(input.maxHr) ||
      input.maxHr < MIN_MAX_HR ||
      input.maxHr > MAX_MAX_HR)
  ) {
    return { ok: false, message: "Max HR must be between 100 and 230 bpm." };
  }
  if (
    input.ftpWatts != null &&
    (!Number.isInteger(input.ftpWatts) ||
      input.ftpWatts < MIN_FTP ||
      input.ftpWatts > MAX_FTP)
  ) {
    return { ok: false, message: "FTP must be between 50 and 600 watts." };
  }
  if (
    input.ftpWattsIndoor != null &&
    (!Number.isInteger(input.ftpWattsIndoor) ||
      input.ftpWattsIndoor < MIN_FTP ||
      input.ftpWattsIndoor > MAX_FTP)
  ) {
    return {
      ok: false,
      message: "Indoor FTP must be between 50 and 600 watts.",
    };
  }
  if (
    input.thresholdPaceSecPerKm != null &&
    (!Number.isInteger(input.thresholdPaceSecPerKm) ||
      input.thresholdPaceSecPerKm < MIN_THRESHOLD_PACE ||
      input.thresholdPaceSecPerKm > MAX_THRESHOLD_PACE)
  ) {
    return {
      ok: false,
      message: "Threshold pace must be between 150 and 600 seconds per km.",
    };
  }
  const oneRms = {
    squatOneRmKg: input.squatOneRmKg,
    benchOneRmKg: input.benchOneRmKg,
    deadliftOneRmKg: input.deadliftOneRmKg,
    overheadPressOneRmKg: input.overheadPressOneRmKg,
  };
  for (const [field, value] of Object.entries(oneRms)) {
    if (
      value != null &&
      (!Number.isInteger(value) ||
        value < MIN_ONE_RM_KG ||
        value > MAX_ONE_RM_KG)
    ) {
      const liftKey = field.replace(/OneRmKg$/, "");
      const liftName = LIFT_DISPLAY_NAMES[liftKey] ?? liftKey;
      return {
        ok: false,
        message: `${liftName} 1RM must be between ${MIN_ONE_RM_KG} and ${MAX_ONE_RM_KG} kg.`,
      };
    }
  }

  const before = await db.query.bodyPrefs.findFirst({
    where: (t, { eq }) => eq(t.userId, user.id),
  });

  const values = {
    wakeTime,
    sleepNeedSecs: input.sleepNeedSecs,
    maxHr: input.maxHr,
    ftpWatts: input.ftpWatts,
    ftpWattsIndoor: input.ftpWattsIndoor,
    thresholdPaceSecPerKm: input.thresholdPaceSecPerKm,
    ...oneRms,
  };
  await db
    .insert(schema.bodyPrefs)
    .values({ userId: user.id, ...values })
    .onConflictDoUpdate({
      target: schema.bodyPrefs.userId,
      set: values,
    });

  // New thresholds change the native load engine's per-activity numbers —
  // recompute the recent window so ctl/atl pick them up.
  if (
    (before?.maxHr ?? null) !== input.maxHr ||
    (before?.ftpWatts ?? null) !== input.ftpWatts
  ) {
    await computeDailyMetrics(
      user.id,
      daysAgoYmd(RECOMPUTE_WINDOW_DAYS, await getUserTimezone(user.id))
    );
  }

  revalidatePath("/settings");
  revalidatePath("/");
  return { ok: true };
}

/**
 * "Not now" on Today's anchor prompt.
 *
 * Removes the NAG, never the INFORMATION: the settings badge keeps naming
 * the gap and every Low-confidence "Set it" link keeps working, forever.
 * Dismiss answers "stop asking me on Today", not "tell me my numbers are
 * fine" — an athlete who dismissed and then wondered why a figure says Low
 * must still be able to find the reason.
 *
 * Upserts, because two of three production users have no body_prefs row at
 * all and the prompt is aimed squarely at them.
 */
export async function dismissAnchorPrompt(): Promise<void> {
  const user = await requireUser();
  const dismissed = { anchorPromptDismissedAt: new Date() };
  await db
    .insert(schema.bodyPrefs)
    .values({ userId: user.id, ...dismissed })
    .onConflictDoUpdate({
      target: schema.bodyPrefs.userId,
      set: dismissed,
    });

  revalidatePath("/");
  revalidatePath("/settings");
}
