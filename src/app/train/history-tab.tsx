import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import { messagesFor } from "@/lib/i18n/messages";
import { activityLocalYmd, daysAgoYmd } from "@/lib/timezone";
import { getUserTimezone } from "@/lib/user-timezone";
import { getLocale } from "@/lib/i18n/server";
import Link from "next/link";

import { and, desc, eq, ne } from "drizzle-orm";
import { Bike, Plus } from "lucide-react";
import { db, schema } from "@/lib/db";

import { ViewTabs } from "@/components/train/view-tabs";
import { EmptyState } from "@/components/ui/empty-state";

import {
  HistoryList,
  type HistoryGroup,
} from "@/components/train/history-list";
import { HistoryStatStrip } from "@/components/train/history-stat-strip";

import { type TrainHref } from "@/lib/log-href";

import { TrainHeader, monthLabelFor, feedbackLine } from "./train-shared";

// ── History (1d) ──────────────────────────────────────────────────────────

export async function HistoryTab({
  userId,
  href,
  view,
  month,
  sportFilter,
}: {
  userId: string;
  href: TrainHref;
  view: "today" | "week" | "month";
  month: string;
  sportFilter: string | undefined;
}) {
  const locale = await getLocale();
  const m = messagesFor(locale).train.history;
  const timeZone = await getUserTimezone(userId);
  const daysAgo = (n: number) => daysAgoYmd(n, timeZone);
  const sportNames = messagesFor(locale).activity.sports;
  const allActivities = await db.query.activities.findMany({
    where: and(
      eq(schema.activities.userId, userId),
      ne(schema.activities.provider, "strava")
    ),
    orderBy: desc(schema.activities.startDate),
    limit: 400,
  });

  const sports = [...new Set(allActivities.map((a) => a.sport))].sort();

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const windowStart =
    view === "today"
      ? startOfToday
      : view === "week"
        ? new Date(daysAgo(7))
        : new Date(`${month}-01T00:00:00`);
  const windowEnd =
    view === "month"
      ? new Date(
          new Date(`${month}-01T00:00:00`).getFullYear(),
          new Date(`${month}-01T00:00:00`).getMonth() + 1,
          1
        )
      : null;

  const sportActivities = sportFilter
    ? allActivities.filter((a) => a.sport === sportFilter)
    : allActivities;
  const activities = sportActivities.filter((a) => {
    const local = a.startDateLocal ?? a.startDate;
    return local >= windowStart && (windowEnd == null || local < windowEnd);
  });

  // Grouped by local day; the query already returns newest-first.
  const groups: HistoryGroup[] = [];
  for (const a of activities) {
    const key = activityLocalYmd(a, timeZone);
    const last = groups[groups.length - 1];
    const row = {
      id: a.id,
      name: a.name ?? a.sport,
      sport: a.sport,
      sportLabel:
        a.sport != null
          ? ((sportNames as Record<string, string>)[a.sport] ?? a.sport)
          : null,
      startDate: a.startDateLocal ?? a.startDate,
      durationS: a.durationS,
      load: a.load,
      distanceM: a.distanceM,
      feedback: feedbackLine(a, locale),
    };
    if (last && last.day === key) last.items.push(row);
    else groups.push({ day: key, items: [row] });
  }

  // The strip totals exactly what's listed below it — same filtered set, so
  // the summary can never disagree with the rows.
  const totalSecs = activities.reduce((s, a) => s + (a.durationS ?? 0), 0);
  const totalLoad = activities.reduce((s, a) => s + (a.load ?? 0), 0);
  const totalMeters = activities.reduce((s, a) => s + (a.distanceM ?? 0), 0);
  const scope =
    view === "today"
      ? m.scopeToday
      : view === "week"
        ? m.scopeWeek
        : monthLabelFor(month, locale);

  return (
    <>
      <TrainHeader
        tab="history"
        href={href}
        locale={locale}
        action={
          <Link
            href="/activity/log"
            className="flex shrink-0 items-center gap-1 rounded-full bg-accent/10 px-3 py-1.5 text-label font-bold text-accent transition-colors hover:bg-accent/20"
          >
            <Plus aria-hidden className="size-3" />
            {m.logActivity}
          </Link>
        }
      />

      {/* Desktop (xl): the list on the left, the summary and the filters in
        a column that stays in view on the right. In DOM order, and on
        anything narrower, the controls still come first. */}
      <div className="xl:grid xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] xl:items-start xl:gap-x-6">
        <div className="xl:sticky xl:top-8 xl:col-start-2 xl:row-start-1">
          <HistoryStatStrip
            scope={scope}
            stats={[
              { value: `${(totalSecs / 3600).toFixed(1)}h` },
              { value: String(Math.round(totalLoad)), label: m.load },
              { value: String(activities.length), label: m.sessions },
              ...(totalMeters > 0
                ? [{ value: (totalMeters / 1000).toFixed(0), label: "km" }]
                : []),
            ]}
          />

          <div className="mb-4">
            <ViewTabs active={view} month={month} href={href} locale={locale} />
          </div>

          {sports.length > 1 && (
            <SegmentedTabs
              size="pill"
              navLabel={m.filterBySport}
              current="true"
              className="hide-scrollbar -mx-6 mb-3 overflow-x-auto px-6 py-2"
              active={sportFilter ?? ""}
              items={[
                { key: "", label: m.all, href: href({ sport: "" }) },
                ...sports.map((s) => ({
                  key: s,
                  label: sportNames[s] ?? s,
                  href: href({ sport: s }),
                })),
              ]}
            />
          )}
        </div>

        <div className="pb-10 xl:col-start-1 xl:row-start-1">
          {groups.length > 0 ? (
            <HistoryList groups={groups} locale={locale} />
          ) : (
            <EmptyState
              icon={Bike}
              message={m.empty(
                sportFilter || null,
                view,
                monthLabelFor(month, locale)
              )}
            />
          )}
        </div>
      </div>
    </>
  );
}
