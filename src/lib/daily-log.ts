import type { DayFlag } from "@/lib/day-flags";

/** What the athlete logged for one day, as the daily log form reads it. */
export interface DayEntry {
  energy: number | null;
  soreness: number | null;
  stress: number | null;
  mood: string | null;
  tags: string[] | null;
  dayFlags: DayFlag[] | null;
  notes: string | null;
}

interface WellnessRow {
  energy1_10: number | null;
  soreness1_10: number | null;
  stress1_10: number | null;
  mood: string | null;
  tags: string[] | null;
  dayFlags: DayFlag[] | null;
  notes: string | null;
}

/**
 * The athlete's entry in a wellness row, or null when they logged nothing.
 *
 * A row exists as soon as a source syncs the night's vitals, long before the
 * athlete opens the form. Such a row is not an entry: the form must still
 * start from the athlete's usual behaviours, and the day must not be marked
 * as logged. An explicitly saved empty tag list (`[]`) is an entry; a tags
 * column that was never written (`null`) is not.
 */
export function dayEntryOf(
  row: WellnessRow | null | undefined
): DayEntry | null {
  if (!row) return null;
  const logged =
    row.energy1_10 != null ||
    row.soreness1_10 != null ||
    row.stress1_10 != null ||
    row.mood != null ||
    row.tags != null ||
    (row.dayFlags?.length ?? 0) > 0 ||
    (row.notes ?? "") !== "";
  if (!logged) return null;
  return {
    energy: row.energy1_10,
    soreness: row.soreness1_10,
    stress: row.stress1_10,
    mood: row.mood,
    tags: row.tags,
    dayFlags: row.dayFlags,
    notes: row.notes,
  };
}
