import { getUserTimezone } from "@/lib/user-timezone";
import { weekdayOfYmd } from "@/lib/timezone";
import { and, eq, gte, isNotNull, ne, sql } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { AUTO_TAGS, addDaysYmd, deriveAutoTags, localYmd } from "./auto-tags";
import { mean, welchCompare } from "./stats";
import { Figure } from "@/lib/uncertainty";

/**
 * A tag needs at least this many events to appear at all. Source:
 * `docs/specs/2026-07-17-v0.9.4-deeper-insights-design.md` ("a tag needs
 * ≥5 events to appear at all (unchanged)") — retained from v1, not
 * freshly derived. Confidence: Low.
 */
export const MIN_EVENTS = 5;
/**
 * Lookback window for tag/readiness correlation. Source: same design doc
 * ("90-day window kept from v1") — a retained convention, not re-derived.
 * Confidence: Low.
 */
export const WINDOW_DAYS = 90;
/**
 * Events below this still get a headline row, but as calibrating, not a
 * finding. Source: no design doc found citing this specific threshold —
 * a stricter data-sufficiency bar than `MIN_EVENTS`, invented for the
 * Figure<T> uncertainty-vocabulary work. Confidence: Low.
 */
export const MIN_EVENTS_FOR_EVIDENCE = 10;

export interface SplitInsight {
  impactPct: number;
  ciHalfWidthPct: number;
  conclusive: boolean;
  events: number;
  evidence: "limited" | "strong";
}

export interface TagInsight {
  emoji: string;
  behavior: string;
  auto: boolean;
  impactPct: number; // signed, rounded percentage points
  ciHalfWidthPct: number; // 95% CI half-width, rounded pp
  conclusive: boolean; // CI does not cross zero
  events: number;
  evidence: "limited" | "strong";
  splits: { weekday: SplitInsight | null; weekend: SplitInsight | null };
}

export interface CorrelateInput {
  manualTagsByDate: Map<string, string[]>;
  autoTagsByDate: Map<string, string[]>;
  readinessByDate: Map<string, number>;
}

function splitTag(tag: string): { emoji: string; behavior: string } {
  // Keycap sequences (2️⃣) start with a digit — not Extended_Pictographic.
  const match = tag.match(/^(\p{Extended_Pictographic}️?|[0-9#*]️?⃣)\s*(.*)$/u);
  if (match) return { emoji: match[1], behavior: match[2] || tag };
  return { emoji: "🏷️", behavior: tag };
}

function isWeekend(ymd: string): boolean {
  const dow = weekdayOfYmd(ymd);
  return dow === 0 || dow === 6;
}

interface DayObs {
  date: string;
  next: number; // next-day readiness
  tags: Set<string>;
}

/**
 * Per-tag two-sample comparison: days carrying the tag vs days without it
 * (per-tag baseline — with 😴 Rest day in play most days carry some tag,
 * so an "untagged overall" baseline would be nearly empty).
 */
function compare(
  universe: DayObs[],
  tag: string
): Omit<TagInsight, "emoji" | "behavior" | "auto" | "splits"> | null {
  const tagged = universe.filter((u) => u.tags.has(tag)).map((u) => u.next);
  const untagged = universe.filter((u) => !u.tags.has(tag)).map((u) => u.next);
  if (tagged.length < MIN_EVENTS) return null;
  const w = welchCompare(tagged, untagged);
  if (!w) return null;
  const base = mean(untagged);
  if (base <= 0) return null;
  const impactPct = Math.round((w.diff / base) * 100);
  const ciHalfWidthPct = Math.round((w.halfWidth / base) * 100);
  return {
    impactPct,
    ciHalfWidthPct,
    conclusive: w.conclusive,
    events: tagged.length,
    evidence:
      tagged.length < MIN_EVENTS_FOR_EVIDENCE ||
      ciHalfWidthPct >= Math.abs(impactPct)
        ? "limited"
        : "strong",
  };
}

export function correlateTags(input: CorrelateInput): TagInsight[] {
  const manualTags = new Set<string>();
  for (const tags of input.manualTagsByDate.values())
    for (const t of tags) manualTags.add(t);

  // Universe: every day whose NEXT day has a readiness score. Days with
  // readiness but no tags still belong to every per-tag baseline.
  const allDates = new Set<string>([
    ...input.manualTagsByDate.keys(),
    ...input.autoTagsByDate.keys(),
  ]);
  for (const d of input.readinessByDate.keys()) allDates.add(addDaysYmd(d, -1));

  const universe: DayObs[] = [];
  for (const date of allDates) {
    const next = input.readinessByDate.get(addDaysYmd(date, 1));
    if (next == null) continue;
    universe.push({
      date,
      next,
      tags: new Set([
        ...(input.manualTagsByDate.get(date) ?? []),
        ...(input.autoTagsByDate.get(date) ?? []),
      ]),
    });
  }

  const allTags = new Set<string>();
  for (const u of universe) for (const t of u.tags) allTags.add(t);

  const weekdayU = universe.filter((u) => !isWeekend(u.date));
  const weekendU = universe.filter((u) => isWeekend(u.date));

  const out: TagInsight[] = [];
  for (const tag of allTags) {
    const headline = compare(universe, tag);
    if (!headline) continue;
    out.push({
      ...splitTag(tag),
      auto: AUTO_TAGS.has(tag) && !manualTags.has(tag),
      ...headline,
      splits: {
        weekday: compare(weekdayU, tag),
        weekend: compare(weekendU, tag),
      },
    });
  }

  return out.sort((a, b) => {
    if (a.conclusive !== b.conclusive) return a.conclusive ? -1 : 1;
    return a.conclusive
      ? Math.abs(b.impactPct) - Math.abs(a.impactPct)
      : b.events - a.events;
  });
}

export interface CorrelationFinding {
  impactPct: number;
  ciHalfWidthPct: number;
  /** True when the CI includes zero: a real finding of no effect, not a missing one. */
  noEffect: boolean;
}

interface EvidenceFields {
  impactPct: number;
  ciHalfWidthPct: number;
  conclusive: boolean;
  events: number;
  evidence: "limited" | "strong";
}

/**
 * Maps the conclusive/evidence fields to the shared uncertainty vocabulary:
 * a thin sample is `calibrating` (more tagged days will resolve it); a
 * strong-but-null sample is an `available`, high-confidence finding of no
 * effect — the distinction correlation-rows.tsx used to render identically.
 */
export function correlationFigure(
  insight: EvidenceFields
): Figure<CorrelationFinding> {
  if (insight.evidence === "limited") {
    // TWO different things produce `evidence: "limited"` (see the ternary
    // that sets it): too few tagged days, OR enough days whose confidence
    // interval is still wider than the effect. Only the first is a countdown.
    //
    // Mapping both to `calibrating` rendered the second as
    // "Calibrating — day 48 of 10 days" on a real seeded account. That is
    // unreadable, and worse than unreadable: it names a finish line the
    // athlete has already passed and tells them to wait for days they have.
    // More tagged days may narrow the interval or may never narrow it; what
    // is certain is that this is not a count toward ten.
    //
    // The Body page already guards exactly this class — it only claims
    // calibrating while `batteryCalibration.remaining > 0`, so a veteran
    // athlete never sees "a false 'day 14 of 14' claim" (body/page.tsx:564).
    // The guard was simply missing here.
    if (insight.events < MIN_EVENTS_FOR_EVIDENCE) {
      return Figure.calibrating(
        insight.events,
        MIN_EVENTS_FOR_EVIDENCE,
        "days"
      );
    }
    // No event count in the string: correlation-rows.tsx already renders
    // "· {events} events" after this message (line 51), so including it here
    // printed the number twice — "46 tagged days, still inside normal
    // variation · 46 events". The old copy had the same duplication and hid
    // it behind the nonsense of "day 48 of 10 days". Found by looking at the
    // rendered row, not by the tests, which never see the suffix.
    return Figure.notApplicable("still inside normal variation");
  }
  return Figure.available(
    {
      impactPct: insight.impactPct,
      ciHalfWidthPct: insight.ciHalfWidthPct,
      noEffect: !insight.conclusive,
    },
    "high"
  );
}

/** The one DB wrapper: window queries + auto-tag derivation + pure core. */
export async function computeTagInsights(
  userId: string,
  now = new Date()
): Promise<TagInsight[]> {
  const end = localYmd(now);
  const start = addDaysYmd(end, -WINDOW_DAYS);

  const [tagged, metrics, acts] = await Promise.all([
    db.query.wellnessDaily.findMany({
      where: and(
        eq(schema.wellnessDaily.userId, userId),
        gte(schema.wellnessDaily.date, start),
        isNotNull(schema.wellnessDaily.tags)
      ),
      columns: { date: true, tags: true },
    }),
    db.query.dailyMetrics.findMany({
      where: and(
        eq(schema.dailyMetrics.userId, userId),
        gte(schema.dailyMetrics.date, start),
        isNotNull(schema.dailyMetrics.readiness)
      ),
      columns: { date: true, readiness: true },
    }),
    // Strava is excluded from all analytics (API AI clause).
    db.query.activities.findMany({
      where: and(
        eq(schema.activities.userId, userId),
        ne(schema.activities.provider, "strava"),
        // COALESCE at the SQL level, not just in the deriveAutoTags remap
        // below: a plain gte(startDateLocal, ...) would silently drop every
        // pre-migration row (startDateLocal is a nullable, not-yet-backfilled
        // column — NULL >= x is NULL/false in SQL), excluding them from the
        // window entirely rather than falling back to startDate.
        gte(
          sql`coalesce(${schema.activities.startDateLocal}, ${schema.activities.startDate})`,
          new Date(`${start}T00:00:00`)
        )
      ),
      columns: {
        startDate: true,
        startDateLocal: true,
        durationS: true,
        load: true,
      },
    }),
  ]);

  return correlateTags({
    manualTagsByDate: new Map(tagged.map((t) => [t.date, t.tags ?? []])),
    autoTagsByDate: deriveAutoTags(
      acts,
      { start, end },
      await getUserTimezone(userId)
    ),
    readinessByDate: new Map(metrics.map((m) => [m.date, m.readiness!])),
  });
}
