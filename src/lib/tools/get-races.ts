import { z } from "zod";
import type { ToolDefinition, ToolContext } from "./registry";
import { schema } from "@/lib/db";
import type { Projected } from "@/lib/db/projected";
import { listRaces, stagesByRaceIds } from "@/lib/race/service";
import type { RaceStageDetail } from "@/lib/race/service";
import { assembleVolumeInputs } from "@/lib/week-plan/volume-inputs";
import { todayYmd } from "@/lib/timezone";
import { getUserTimezone } from "@/lib/user-timezone";
import {
  DEMAND_UNAVAILABLE_COPY,
  type DemandConfidence,
} from "@/lib/race/demand";

const parameters = z.object({
  status: z.enum(["upcoming", "completed", "skipped"]).optional(),
  priority: z.enum(["A", "B", "C"]).optional(),
});

/**
 * Columns of `races` deliberately withheld from the coach. Every entry needs
 * a reason about coaching relevance — see `Projected`.
 */
type WithheldRaceColumn =
  // Server-side ownership key. Every row the coach sees already belongs to
  // the athlete it is talking to, and `upsert_race` addresses rows by `id`.
  | "userId"
  // Debrief-scheduler bookkeeping: whether the post-race writeup has been
  // posted yet. Says nothing about the event or the athlete's preparation.
  | "debriefedAt"
  // Row lifecycle. `date` is when the race happens; these are when the row
  // was typed in, which no coaching answer depends on.
  | "createdAt"
  | "updatedAt";

/**
 * `resultActivityId` is deliberately NOT withheld, against the spec's
 * provisional list. It is the athlete's actual ride/run for a completed
 * race, and it is the coach's only route from "how did Alpine Tour go?" to
 * `get_activity` — which is precisely the kind of question this release
 * exists to stop answering with less than we hold.
 */
type ProjectedRace = Projected<typeof schema.races, WithheldRaceColumn> & {
  daysToRace: number;
  stages: RaceStageDetail[];
  /**
   * Set only on the race the volume model is currently targeting — the
   * highest priority, then nearest date. Null on every other race, and null
   * when no figure could be produced; `demandNote` then says why.
   */
  demandConfidence: DemandConfidence | null;
  /**
   * One sentence: where the number came from, or what to add so it can be
   * produced. Read straight off `assembleVolumeInputs` and never re-derived,
   * so the coach and the athlete's screen cannot disagree.
   */
  demandNote: string | null;
};

/** Whole calendar days from `today` to `ymd`; both are day strings. */
function daysBetween(today: string, ymd: string): number {
  return Math.round(
    (Date.parse(`${ymd}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) /
      86_400_000
  );
}

async function execute(args: z.infer<typeof parameters>, ctx: ToolContext) {
  const races = await listRaces(ctx.userId, args);
  const stages = await stagesByRaceIds(races.map((r) => r.id));
  const volume = await assembleVolumeInputs(ctx.userId, new Date());
  const targetId = volume.targetRace?.id ?? null;
  const today = todayYmd(await getUserTimezone(ctx.userId));
  return {
    races: races.map((r): ProjectedRace => ({
      id: r.id,
      name: r.name,
      raceType: r.raceType,
      sport: r.sport,
      date: r.date,
      priority: r.priority,
      status: r.status,
      goalNote: r.goalNote,
      eventDays: r.eventDays,
      distanceKm: r.distanceKm,
      elevationM: r.elevationM,
      demandHoursOverride: r.demandHoursOverride,
      expectedFinishHours: r.expectedFinishHours,
      resultActivityId: r.resultActivityId,
      daysToRace: daysBetween(today, r.date),
      stages: stages.get(r.id) ?? [],
      demandConfidence:
        r.id === targetId && volume.demand?.available
          ? volume.demand.confidence
          : null,
      demandNote:
        r.id !== targetId || volume.demand == null
          ? null
          : volume.demand.available
            ? volume.demand.confidenceReason
            : DEMAND_UNAVAILABLE_COPY[volume.demand.reason],
    })),
  };
}

export const getRacesTool: ToolDefinition<typeof parameters> = {
  name: "get_races",
  description:
    "List the athlete's races with everything on file for each: A/B/C priority, date, countdown in days, goal note, status, and what the event demands — the number of event days, total distance and elevation, the athlete's own weekly-hours override, and a `stages` array giving per-day number, name, distance and elevation. `stages` is empty BOTH for a one-day race AND for a multi-day event whose per-day detail has not been entered, so an empty array means no per-day detail is on file — never that the days are flat or easy. Check `eventDays` to tell the two apart. `demandConfidence` (high/medium/low, or null) and `demandNote` (one sentence explaining the figure, or why none exists) are set ONLY on the race the volume model is currently training the athlete for — the highest priority, then nearest date — and are null on every other race, so read them off THIS race rather than assuming they describe the athlete's A-race. A null `demandConfidence` therefore means one of two different things: either this is not the targeted race, or it IS the targeted race but no demand figure could be produced for it. Those are distinguished by `demandNote` — on the targeted race it always carries a sentence, and when the figure is missing that sentence names what the athlete must add (an expected finish time, a threshold pace, a recent tracked swim). The races table is the source of truth for races — prefer it over memory.",
  parameters,
  execute,
};
