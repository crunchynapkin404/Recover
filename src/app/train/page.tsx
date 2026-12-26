import { redirect } from "next/navigation";

import { requireUser } from "@/lib/session";
import { recordSurfaceView } from "@/lib/telemetry";

import { AppShell, shellUser } from "@/components/app-shell";

import { currentYm } from "@/components/train/view-tabs";

import {
  buildTrainHref,
  isRange,
  retiredTabRedirect,
  TRAIN_DEFAULTS,
  TRAIN_SHEETS,
  TRAIN_TABS,
  type TrainHref,
  type TrainTab,
} from "@/lib/log-href";

import { type AvailabilityWeekMode } from "@/components/train/availability-week-switcher";

import { WeekTab } from "./week-tab";
import { HistoryTab } from "./history-tab";
import { FitnessTab } from "./fitness-tab";

export const dynamic = "force-dynamic";

export const metadata = { title: "Train" };

export default async function TrainPage({
  searchParams,
}: {
  searchParams: Promise<{
    tab?: string;
    sport?: string;
    view?: string;
    month?: string;
    range?: string;
    availability?: string;
    day?: string;
    sheet?: string;
  }>;
}) {
  const user = await requireUser();
  const sp = await searchParams;

  // A retired tab is a redirect, not a 404 and not a silent fallback: the
  // athlete may have it bookmarked, and telemetry should record where they
  // actually landed rather than filing the visit under whatever
  // `TRAIN_TABS.find` falls back to. The decision itself lives in
  // retiredTabRedirect (lib/log-href.ts), which is unit-tested — this page
  // has no test harness of its own.
  const retiredRedirect = retiredTabRedirect(sp.tab);
  if (retiredRedirect) redirect(retiredRedirect);

  const tab: TrainTab = TRAIN_TABS.find((t) => t === sp.tab) ?? "week";
  // Recorded AFTER the tab resolves, not before. Train is three tabs behind
  // one path and the tab is the thing worth counting; recording at the top
  // of the render filed all three under `train`. `sp.tab` is untrusted URL
  // input, so it becomes a key only once TRAIN_TABS has vouched for it —
  // `?tab=garbage` records `train:week`, which is what actually renders.
  await recordSurfaceView(user.id, "train", tab);
  const view: "today" | "week" | "month" =
    sp.view === "today" || sp.view === "month" ? sp.view : "week";
  const month =
    sp.month && /^\d{4}-\d{2}$/.test(sp.month) ? sp.month : currentYm();
  const range = isRange(sp.range) ? Number(sp.range) : TRAIN_DEFAULTS.range;
  const sportFilter = sp.sport;
  // Direct reachability for the availability week switcher: a link to
  // `?availability=next` (the next-week preview, wired up separately) must
  // start the control in next-week mode on a fresh load, not only on click.
  const initialAvailabilityMode: AvailabilityWeekMode =
    sp.availability === "next" ? "next" : "this";
  // `?sheet=` is untrusted URL input: it becomes a value this module acts
  // on only once TRAIN_SHEETS has vouched for it, the same membership check
  // `openDayFrom` applies to `?day=` and SheetHost applies to a UUID before
  // either reaches a render (or, in the UUID's case, Postgres). An unknown
  // or absent value resolves to `undefined` — no sheet renders — never a
  // raw string carried forward into a render or a query.
  //
  // `?availability=next` falls back to the "availability" sheet when no
  // `?sheet=` is present at all (an explicit `?sheet=` still wins — the `??`
  // only fires when TRAIN_SHEETS found nothing to open). Task 4 moved
  // AvailabilityWeekSwitcher/IntakeForm off the page and into that sheet;
  // without this fallback, the Sunday push notification (`promptNextWeek
  // Availability`, already shipped, deep-linking to exactly
  // `/train?availability=next` with no `sheet=` — that URL cannot change
  // now that it is live) and the page's own "Set next week's availability"
  // link (`nextWeekAvailabilityHref` below, same query shape) would both
  // land the athlete on a page with the thing they came for sealed behind
  // an unopened sheet. Deriving it here, rather than redirecting to add
  // `sheet=availability` to the URL, fixes every such link at once — this
  // is also why `initialAvailabilityMode` above stays keyed on
  // `sp.availability` directly rather than on this derived value.
  //
  // Gated on `tab === "week"` (review finding 3, fix pass — and M1, final
  // whole-branch review, which widened the gate to the WHOLE expression):
  // `sheetParam` feeds `href` below, which every tab uses to build ITS OWN
  // links — without gating both halves, `/train?tab=history&sheet=races`
  // (or `&availability=next`) derived a sheet name on History exactly as
  // it would on Week, and every link History renders — including its own
  // "Week" segment, built through the very same `href`/`resolvedHref` — silently
  // carried `sheet=races` (or `sheet=availability`) forward, reopening
  // that sheet the moment the athlete switched back to Week, from a URL
  // that never named it. The fix pass this comment used to describe only
  // gated the `??` fallback (the `?availability=next` half) and left the
  // explicit-`?sheet=` half — `TRAIN_SHEETS.find((s) => s === sp.sheet)`
  // — ungated, on the claim that "nothing links `?sheet=` from History":
  // false. Week's own `TrainTabs` are built from `resolvedHref`, the same
  // `href` this derivation feeds, so an explicit `?sheet=` on any tab
  // leaked right back into Week's own tab link the moment the athlete
  // landed on, say, History with `?sheet=races` still in the URL (a
  // bookmark, a shared link, or simply not having stripped it on their
  // own tab switch). Gating the whole expression, not just the fallback,
  // closes both halves at once.
  const sheetParam =
    tab === "week"
      ? (TRAIN_SHEETS.find((s) => s === sp.sheet) ??
        (sp.availability === "next" ? "availability" : undefined))
      : undefined;

  // One href builder for every segment, filter and range link on the page —
  // switching one axis never drops the others (see src/lib/log-href.ts).
  // `sheet` carries the VALIDATED value, not the raw param: an invalid
  // `?sheet=` must not propagate into every link the page builds, the same
  // self-heal `day` still owes the raw `sp.day` it carries here (fixed only
  // for WeekTab's own links, via `resolvedHref`, after the M1 finding).
  const href: TrainHref = (over) =>
    buildTrainHref(
      {
        tab,
        view,
        month,
        range,
        sport: sportFilter ?? "",
        day: sp.day,
        sheet: sheetParam,
      },
      over
    );

  // Only the Week tab has sheet destinations (Task 1 of 5; the sheets
  // render from WeekTab, which already fetched everything they show,
  // rather than a second Today-style SheetHost re-querying it). WeekTab is
  // called directly, not as JSX, because its overlay must reach AppShell's
  // `overlay` slot: the shell's content wrapper is `relative z-10`, its own
  // stacking context, so a sheet mounted inside `children` — however high
  // its own z-index — can never rise above the sidebar/bottom-nav siblings
  // that sit outside it (see AppShell's own doc comment on `overlay`).
  const weekTab =
    tab === "week"
      ? await WeekTab({
          userId: user.id,
          href,
          initialAvailabilityMode,
          dayParam: sp.day,
          sheetParam,
        })
      : null;

  return (
    <AppShell wide user={shellUser(user)} overlay={weekTab?.overlay ?? null}>
      {tab === "week" && weekTab ? (
        weekTab.content
      ) : tab === "history" ? (
        <HistoryTab
          userId={user.id}
          href={href}
          view={view}
          month={month}
          sportFilter={sportFilter}
        />
      ) : (
        <FitnessTab userId={user.id} href={href} range={range} />
      )}
    </AppShell>
  );
}
