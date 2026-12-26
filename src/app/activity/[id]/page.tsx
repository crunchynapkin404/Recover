import { canonicalSport } from "@/lib/canonical-sport";
import { messagesFor } from "@/lib/i18n/messages";
import { getLocale } from "@/lib/i18n/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireUser } from "@/lib/session";
import { recordSurfaceView } from "@/lib/telemetry";
import { getOrFetchActivityDetail } from "@/lib/activity-streams";
import { AppShell, shellUser } from "@/components/app-shell";
import { StreamChart } from "@/components/activity/stream-chart";
import { LapsTable } from "@/components/activity/laps-table";
import { StreamDataEmpty } from "@/components/activity/stream-data-empty";
import {
  ActivityDebriefSection,
  ActivityDebriefSheet,
} from "@/components/debrief/activity-debrief-section";
import { DeleteActivityButton } from "@/components/activity/delete-activity-button";
import { chartFill, STREAM_COLORS } from "@/lib/charts";
import { activityStats, activityMeta } from "@/lib/activity-stats";

const paceMinKm = (v: number) => {
  const m = Math.floor(v);
  const s = Math.round((v - m) * 60);
  return `${m}:${String(s).padStart(2, "0")}`;
};

export const metadata = { title: "Activity" };

export default async function ActivityPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const locale = await getLocale();
  const m = messagesFor(locale).activity;
  const user = await requireUser();
  await recordSurfaceView(user.id, "activity");
  const { id } = await params;
  const detail = await getOrFetchActivityDetail(user.id, id);
  if (!detail) notFound();
  const { activity, streams, laps, reason } = detail;

  // One owner, shared with Today's "just landed" block — see
  // src/lib/activity-stats.ts for why these stopped being two literals.
  const stats = activityStats(activity, locale);

  // A ride is read in km/h; min/km on a ride is a number no cyclist uses.
  const isRide = canonicalSport(activity.sport) === "Bike";
  const pace = isRide
    ? undefined
    : streams?.velocity_smooth?.map((v) =>
        v != null && v > 0.5 ? 1000 / 60 / v : null
      );
  const speed = isRide
    ? streams?.velocity_smooth?.map((v) => (v != null ? v * 3.6 : null))
    : undefined;
  // The time stream's last sample is how long the streams run; the stored
  // duration is the fallback for a provider that sends none.
  const lastTime = streams?.time?.findLast((v) => v != null);
  const durationSecs = lastTime ?? activity.durationS ?? null;

  return (
    <AppShell
      user={shellUser(user)}
      // The pending debrief is a modal, so it goes in the `overlay` slot —
      // a sibling of the background BottomSheet marks `inert`. Among the
      // children it would sit inside that subtree and disable itself.
      overlay={<ActivityDebriefSheet activity={activity} />}
    >
      <header className="mb-5 pt-8">
        <Link
          href="/train?tab=history"
          className="mb-3 inline-flex items-center gap-1.5 text-label font-bold uppercase tracking-[0.15em] text-ink-secondary transition-colors hover:text-ink-primary"
        >
          <ArrowLeft aria-hidden className="size-3" /> {m.back}
        </Link>
        <div className="flex items-start justify-between gap-3">
          <h1 className="text-title font-bold tracking-[-0.03em]">
            {activity.name ?? activity.sport}
          </h1>
          <DeleteActivityButton
            activityId={id}
            activityName={activity.name ?? activity.sport}
          />
        </div>
        <p className="mt-1 text-label font-bold uppercase tracking-[0.15em] text-ink-secondary">
          {activityMeta(activity, locale)}
        </p>
      </header>

      <div className="space-y-3 pb-12">
        {/* 3×2 tiles (2b) — the glass stats card broken into its parts. */}
        <section className="grid grid-cols-3 gap-2">
          {stats.map((s) => (
            <div
              key={s.label}
              className="rounded-[14px] border border-hairline bg-surface-raised px-3 py-2.5"
            >
              <p className="font-mono text-caption font-bold leading-none text-ink-primary">
                {s.value}
                {s.unit && (
                  <span className="ml-0.5 text-label font-medium text-ink-muted">
                    {s.unit}
                  </span>
                )}
              </p>
              <p className="mt-1.5 text-label font-bold uppercase text-ink-muted">
                {s.label}
              </p>
            </div>
          ))}
        </section>

        <ActivityDebriefSection
          activityId={id}
          userId={user.id}
          locale={locale}
        />

        {streams?.heartrate && (
          <StreamChart
            locale={locale}
            durationSecs={durationSecs}
            label={m.streams.heartRate}
            unit="bpm"
            color={STREAM_COLORS.heartrate}
            values={streams.heartrate}
          />
        )}
        {streams?.watts && (
          <StreamChart
            locale={locale}
            durationSecs={durationSecs}
            label={m.streams.power}
            unit="W"
            color={STREAM_COLORS.power}
            values={streams.watts}
          />
        )}
        {pace && (
          <StreamChart
            locale={locale}
            durationSecs={durationSecs}
            label={m.streams.pace}
            unit="/km"
            color={STREAM_COLORS.pace}
            values={pace}
            format={paceMinKm}
          />
        )}
        {speed && (
          <StreamChart
            locale={locale}
            durationSecs={durationSecs}
            label={m.streams.speed}
            unit="km/h"
            color={STREAM_COLORS.pace}
            values={speed}
            format={(v) => v.toFixed(1)}
          />
        )}
        {streams?.altitude && (
          <StreamChart
            locale={locale}
            durationSecs={durationSecs}
            label={m.streams.elevation}
            unit="m"
            color={STREAM_COLORS.elevation}
            values={streams.altitude}
            size="short"
            fill={chartFill(STREAM_COLORS.elevation, 0.15)}
          />
        )}

        {laps && laps.length > 0 && <LapsTable laps={laps} locale={locale} />}

        {!streams && <StreamDataEmpty reason={reason} locale={locale} />}
      </div>
    </AppShell>
  );
}
