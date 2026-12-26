"use client";

import { useLocale, useMessages } from "@/lib/i18n/client";
import { formatDay } from "@/lib/i18n/datetime";
import { useRouter } from "next/navigation";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { JournalForm, type DayEntry } from "@/components/body/journal-form";

export interface CheckinSheetProps {
  /** The day being logged, YYYY-MM-DD. */
  date: string;
  /** "Fri 24 Oct" — pre-formatted on the server. */
  dateLabel: string;
  /** What is already saved for `date`, or null on a day with no entry. */
  entry: DayEntry | null;
  /** The vitals a source already delivered, shown rather than asked for. */
  synced: {
    hrv: number | null;
    rhr: number | null;
    /** "7:42" — hours:minutes. */
    sleepClock: string | null;
    sleepHours: number | null;
    weight: number | null;
    /** Set when these are not today's numbers: the date they came from. */
    from: string | null;
  };
  hasActiveConnection: boolean;
  /** The athlete's saved usual behaviours, pre-toggled on a fresh day. */
  usualTags: string[];
  closeHref: string;
}

/**
 * The check-in, as a sheet over Today.
 *
 * It holds no form of its own. The daily log is one form (`JournalForm`,
 * also on Body's Journal tab), and this is that form for today, in a sheet:
 * same fields, same saved row, filled with whatever the day already has.
 * Before the 2026-12 UX audit this was a second, shorter form, and the two
 * disagreed about what a day contained.
 */
export function CheckinSheet({
  date,
  dateLabel,
  entry,
  synced,
  hasActiveConnection,
  usualTags,
  closeHref,
}: CheckinSheetProps) {
  const router = useRouter();
  const locale = useLocale();
  const m = useMessages().log.checkin;

  const syncedParts = [
    synced.hrv != null ? m.hrv(Math.round(synced.hrv)) : null,
    synced.rhr != null ? m.rhr(Math.round(synced.rhr)) : null,
    synced.sleepClock ? m.sleep(synced.sleepClock) : null,
  ].filter(Boolean);

  return (
    <BottomSheet title={m.title} subtitle={dateLabel} closeHref={closeHref}>
      {syncedParts.length > 0 && (
        <div
          className={`mb-4 flex flex-wrap items-baseline gap-x-2 rounded-xl border px-3.5 py-2.5 ${
            synced.from
              ? "border-hairline bg-surface-selected"
              : "border-accent/25 bg-success-tint"
          }`}
        >
          <span
            className={`text-label font-bold ${
              synced.from ? "text-ink-secondary" : "text-success-ink"
            }`}
          >
            {synced.from
              ? m.lastSynced(formatDay(synced.from, locale))
              : m.synced}
          </span>
          <span className="font-mono text-label text-ink-secondary">
            {syncedParts.join(" · ")}
          </span>
        </div>
      )}

      <JournalForm
        sheet={{
          date,
          onSaved: () => {
            router.push(closeHref);
            router.refresh();
          },
        }}
        syncedHrv={synced.hrv}
        syncedRhr={synced.rhr}
        syncedWeight={synced.weight}
        syncedSleepHours={synced.sleepHours}
        entriesByDate={entry ? { [date]: entry } : {}}
        hasActiveConnection={hasActiveConnection}
        usualTags={usualTags}
      />
    </BottomSheet>
  );
}
