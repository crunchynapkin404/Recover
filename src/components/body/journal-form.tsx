"use client";

import type { DayEntry } from "@/lib/daily-log";
import { useLocale, useMessages, useSay } from "@/lib/i18n/client";
import { formatMonth, formatWeekdayDay } from "@/lib/i18n/datetime";
import { useActionState, useEffect, useState, useTransition } from "react";
import { useDictation } from "@/lib/use-dictation";
import { PendingButton } from "@/components/ui/pending-button";
import { CheckCircle, Mic, Star } from "lucide-react";
import { logWellness, type ActionResult } from "@/app/wellness/actions";
import { setUsualBehaviorTags } from "@/app/journal/actions";
import { ALL_DAY_FLAGS, type DayFlag } from "@/lib/day-flags";
import {
  Collapsible,
  CollapsibleTrigger,
  CollapsiblePanel,
} from "@/components/ui/collapsible";

function localYmd(d: Date): string {
  return d.toLocaleDateString("en-CA");
}

export type { DayEntry };

interface Props {
  syncedHrv: number | null;
  syncedRhr: number | null;
  syncedWeight: number | null;
  syncedSleepHours: number | null;
  /** Existing entries keyed by YYYY-MM-DD for the calendar strip days. */
  entriesByDate: Record<string, DayEntry>;
  /** True when user has an active intervals.icu / Strava connection. */
  hasActiveConnection: boolean;
  /**
   * The athlete's saved "usual" behavior tags (journalPrefs.usualBehaviorTags),
   * e.g. ["💧 Hydration", "💊 Creatine"]. Applied only to behavior tags, and
   * only on a day with no entry yet — never to mood, day flags, or the
   * energy/soreness/stress sliders. See journal-form.test.tsx for the
   * regression guard.
   */
  usualTags: string[];
  /**
   * Set when the form is the check-in sheet on Today. There is one daily log
   * and this is it: the sheet used to be a second, shorter form that saved
   * the same row without reading it first, so a morning check-in after an
   * evening journal entry started from blank sliders. In the sheet the form
   * is for `date` only (no day strip), opens on the sliders, and closes the
   * sheet once saved.
   */
  sheet?: { date: string; onSaved: () => void };
}

const MOODS = [
  { emoji: "😊", label: "happy" },
  { emoji: "😐", label: "neutral" },
  { emoji: "😫", label: "exhausted" },
  { emoji: "🤕", label: "injured" },
  { emoji: "😴", label: "tired" },
] as const;

/**
 * A MOODS index for a stored label, or null when the list does not contain
 * it. The null matters: `Array.findIndex` returns -1, which every
 * `!= null` guard in this component treats as a real selection, and
 * `MOODS[-1].label` then throws and takes the whole page to the global error
 * boundary. Shared by the initialiser and the day-switching handler so the
 * two cannot drift — the second one was still raw when the first was fixed.
 */
function moodIndexOrNull(mood: string | null | undefined): number | null {
  if (!mood) return null;
  const i = MOODS.findIndex((m) => m.label === mood);
  return i === -1 ? null : i;
}

const BEHAVIOR_TAGS = [
  {
    group: "lifestyle",
    tags: ["☕ Caffeine", "🍷 Alcohol", "💧 Hydration", "📱 Screen Time"],
  },
  {
    group: "recovery",
    tags: ["🧘 Meditation", "🧊 Cold Exposure", "💊 Creatine"],
  },
] as const;

export function JournalForm({
  syncedHrv,
  syncedRhr,
  syncedWeight,
  syncedSleepHours,
  entriesByDate,
  hasActiveConnection,
  usualTags,
  sheet,
}: Props) {
  const say = useSay();
  const locale = useLocale();
  const log = useMessages().log;
  const m = log.journal;
  const [state, action, pending] = useActionState<
    ActionResult | null,
    FormData
  >(logWellness, null);

  // The sheet's day is the server's "today", the one the entry was read for.
  const todayYmd = sheet?.date ?? localYmd(new Date());
  const todayEntry = entriesByDate[todayYmd];

  const [selectedMood, setSelectedMood] = useState<number | null>(() => {
    if (!todayEntry?.mood) return null;
    // findIndex returns -1 for a stored mood MOODS does not contain, and -1
    // is NOT null — so the hidden input's `selectedMood != null` guard let it
    // through and evaluated MOODS[-1].label, throwing "Cannot read properties
    // of undefined". That unwound to the global error boundary and took the
    // whole Journal tab down to "This page couldn't load".
    //
    // Legacy values make this reachable on real data: production holds
    // mood='good', which the current UI can no longer produce but older rows
    // still carry, and every seeded demo database writes it daily. Unknown
    // means UNANSWERED, deliberately — promoting it to index 0 would submit
    // "happy" on the athlete's behalf, which is the exact defect the hidden
    // inputs in this component were written to prevent.
    return moodIndexOrNull(todayEntry.mood);
  });
  // null = unanswered. Never default to a number: a submitted 7 the athlete
  // never gave is indistinguishable from a real 7 once it's in the database.
  const [energy, setEnergy] = useState<number | null>(
    todayEntry?.energy ?? null
  );
  const [soreness, setSoreness] = useState<number | null>(
    todayEntry?.soreness ?? null
  );
  const [stress, setStress] = useState<number | null>(
    todayEntry?.stress ?? null
  );
  // Behavioural pre-toggle: a fresh day (no stored entry at all yet) starts
  // from the athlete's saved "usual" set; a day that already has a real
  // entry keeps its actual saved tags — even an explicit empty list — and is
  // never overridden by the default. Never applies to mood, day flags, or
  // the sliders below (untouched, still null = unanswered).
  const [activeTags, setActiveTags] = useState<Set<string>>(
    () => new Set(todayEntry ? (todayEntry.tags ?? []) : usualTags)
  );
  const [dayFlags, setDayFlags] = useState<Set<DayFlag>>(
    () => new Set(todayEntry?.dayFlags ?? [])
  );
  const [notes, setNotes] = useState(todayEntry?.notes ?? "");
  const [selectedDate, setSelectedDate] = useState(todayYmd);
  const [manualHrv, setManualHrv] = useState<string>("");
  const [manualRhr, setManualRhr] = useState<string>("");
  const [manualSleep, setManualSleep] = useState<string>("");
  const [manualWeight, setManualWeight] = useState<string>("");
  const [activeStep, setActiveStep] = useState<
    "feeling" | "sliders" | "vitals"
  >(sheet ? "sliders" : "feeling");
  const dictation = useDictation((chunk) =>
    setNotes((prev) => (prev ? `${prev} ${chunk}` : chunk))
  );

  // The sheet owns what "saved" means (it closes itself); the form on Body
  // just shows the action's message. Keyed on `state` alone: a new result
  // object arrives once per save.
  const onSaved = sheet?.onSaved;
  useEffect(() => {
    if (state?.ok) onSaved?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  const toggleDayFlag = (flag: DayFlag) => {
    setDayFlags((prev) => {
      const next = new Set(prev);
      if (next.has(flag)) next.delete(flag);
      else next.add(flag);
      return next;
    });
  };

  function switchDay(ymd: string) {
    setSelectedDate(ymd);
    const entry = entriesByDate[ymd];
    if (entry) {
      // A stored value shows as answered; its absence shows as unanswered.
      setEnergy(entry.energy ?? null);
      setSoreness(entry.soreness ?? null);
      setStress(entry.stress ?? null);
      // Same -1 hazard as the initialiser above, on the day-switching path:
      // selecting a past day whose stored mood is a legacy value would set
      // selectedMood to -1 and crash the page on the next render.
      setSelectedMood(moodIndexOrNull(entry.mood));
      setActiveTags(new Set(entry.tags ?? []));
      setDayFlags(new Set(entry.dayFlags ?? []));
      setNotes(entry.notes ?? "");
    } else {
      // No entry for this day — everything unanswered, except the
      // behavioural tags default to the athlete's saved "usual" set (mood,
      // day flags, and the sliders below stay unanswered/empty regardless).
      setEnergy(null);
      setSoreness(null);
      setStress(null);
      setSelectedMood(null);
      setActiveTags(new Set(usualTags));
      setDayFlags(new Set());
      setNotes("");
    }
    setManualHrv("");
    setManualRhr("");
    setManualSleep("");
    setManualWeight("");
  }

  // "Remember these as usual" — a deliberate, separate action (type="button",
  // its own transition) that is never triggered as a side effect of the main
  // "Save check-in" submit. Only ever writes the current *behavior tags*;
  // never reads or writes mood, day flags, or the sliders.
  const [rememberPending, startRemember] = useTransition();
  const [rememberSaved, setRememberSaved] = useState(false);

  function rememberUsualTags() {
    setRememberSaved(false);
    const tags = [...activeTags];
    startRemember(async () => {
      const result = await setUsualBehaviorTags(tags);
      if (result.ok) setRememberSaved(true);
    });
  }

  const toggleTag = (tag: string) => {
    setRememberSaved(false);
    setActiveTags((prev) => {
      const next = new Set(prev);
      if (next.has(tag)) next.delete(tag);
      else next.add(tag);
      return next;
    });
  };

  // Calendar strip: the last 5 days are selectable log dates.
  const days = Array.from({ length: 5 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (4 - i));
    return {
      ymd: localYmd(d),
      // The month, not "Oct 24": the day number sits in the circle below,
      // and repeating it made the button read "Oct 24 24".
      label: i === 4 ? m.today : formatMonth(d, locale),
      day: d.getDate(),
    };
  });

  return (
    <div className="space-y-6 pt-2" data-on-overlay={sheet ? "" : undefined}>
      {/* Calendar strip — selects which date the entry is for */}
      {!sheet && (
        <section
          aria-label={m.chooseDay}
          className="hide-scrollbar -mx-6 flex gap-4 overflow-x-auto px-6 py-2"
        >
          {days.map((d) => {
            const active = selectedDate === d.ymd;
            const hasEntry = !!entriesByDate[d.ymd];
            return (
              <button
                key={d.ymd}
                type="button"
                onClick={() => switchDay(d.ymd)}
                aria-pressed={active}
                // Contains what the button shows ("Oct" over "24"), WCAG 2.5.3
                // Label in Name, so a speech user can say what they see.
                aria-label={m.logFor(d.label, d.day, hasEntry)}
                className="flex min-w-[48px] flex-col items-center gap-2"
              >
                <span
                  className={`text-label font-bold uppercase ${active ? "text-chart-2" : "text-ink-muted"}`}
                >
                  {d.label}
                </span>
                {/* A real space between label and number: invisible in the
                  column layout, but without it the visible text reads as one
                  word ("Oct24") to checks of the name against it. */}{" "}
                <div
                  className={`glass relative flex h-10 w-10 items-center justify-center rounded-full text-label font-bold ${
                    active
                      ? "text-ink-primary ring-2 ring-accent ring-offset-2 ring-offset-surface-base"
                      : "text-ink-muted"
                  }`}
                >
                  {d.day}
                  {hasEntry && (
                    <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-accent" />
                  )}
                </div>
              </button>
            );
          })}
        </section>
      )}

      <form action={action} className="space-y-3">
        <input type="hidden" name="date" value={selectedDate} />
        {/* "" when unanswered — the action's zod preprocess turns it into
            undefined and upsertWellness skips the field entirely. */}
        <input type="hidden" name="energy" value={energy ?? ""} />
        <input type="hidden" name="soreness" value={soreness ?? ""} />
        <input type="hidden" name="stress" value={stress ?? ""} />
        {/* Always submitted: clearing every flag means "a normal day". */}
        <input
          type="hidden"
          name="dayFlags"
          value={JSON.stringify([...dayFlags])}
        />
        <input
          type="hidden"
          name="mood"
          value={selectedMood != null ? MOODS[selectedMood].label : ""}
        />
        <input
          type="hidden"
          name="tags"
          value={activeTags.size > 0 ? JSON.stringify([...activeTags]) : ""}
        />

        {/* 1. Subjective feeling */}
        <Collapsible
          open={activeStep === "feeling"}
          onOpenChange={(open) => open && setActiveStep("feeling")}
        >
          <CollapsibleTrigger
            badge={
              selectedMood != null ? (
                <CheckCircle aria-hidden className="size-4 text-chart-2" />
              ) : undefined
            }
          >
            <span className="label-micro">{m.stepFeeling}</span>
          </CollapsibleTrigger>
          <CollapsiblePanel>
            <div
              className="flex justify-between p-5 pt-4"
              role="radiogroup"
              aria-label={m.mood}
            >
              {MOODS.map((mood, i) => (
                <button
                  key={mood.label}
                  type="button"
                  role="radio"
                  aria-checked={selectedMood === i}
                  aria-label={m.moodIs(log.moods[mood.label])}
                  onClick={() => {
                    setSelectedMood(selectedMood === i ? null : i);
                    setActiveStep("sliders");
                  }}
                  className={`text-heading transition-[filter,box-shadow] ${
                    selectedMood === i
                      ? "rounded-full ring-2 ring-accent p-1"
                      : "grayscale hover:grayscale-0"
                  }`}
                >
                  <span aria-hidden>{mood.emoji}</span>
                </button>
              ))}
            </div>
          </CollapsiblePanel>
        </Collapsible>

        {/* 2. Wellness sliders */}
        <Collapsible
          open={activeStep === "sliders"}
          onOpenChange={(open) => open && setActiveStep("sliders")}
        >
          <CollapsibleTrigger>
            <span className="label-micro">{m.stepSliders}</span>
          </CollapsibleTrigger>
          <CollapsiblePanel>
            <div className="space-y-6 p-5 pt-4">
              {(
                [
                  [
                    m.energy,
                    energy,
                    setEnergy,
                    "text-chart-2",
                    m.drained,
                    m.energized,
                    true,
                    7,
                  ],
                  [
                    m.soreness,
                    soreness,
                    setSoreness,
                    "text-chart-3",
                    m.none,
                    m.verySore,
                    false,
                    4,
                  ],
                  [
                    m.stress,
                    stress,
                    setStress,
                    "text-chart-1",
                    m.calm,
                    m.overwhelmed,
                    false,
                    4,
                  ],
                ] as const
              ).map(
                ([
                  label,
                  value,
                  setter,
                  color,
                  lowLabel,
                  highLabel,
                  highIsGood,
                  resting,
                ]) => (
                  <div key={label} className="flex flex-col gap-2">
                    <div className="flex justify-between">
                      <span className="text-label font-bold text-ink-secondary">
                        {label}
                      </span>
                      <span
                        className={`text-label font-bold ${value == null ? "text-ink-muted" : color}`}
                      >
                        {value == null ? "—" : `${value}/10`}
                      </span>
                    </div>
                    {/* Unanswered sliders rest at a neutral position but submit
                        nothing. "Answered" is tracked on interaction, not on
                        value change: tapping exactly the resting value fires no
                        change event, so pointerdown/keydown commit it first and
                        change (if the thumb moved) overwrites with the real one.
                        pointerdown is guaranteed to precede input/change. */}
                    <input
                      type="range"
                      min="1"
                      max="10"
                      value={value ?? resting}
                      aria-label={
                        value == null
                          ? m.notAnswered(label)
                          : m.ofTen(label, value)
                      }
                      onPointerDown={() => setter((v) => v ?? resting)}
                      onKeyDown={() => setter((v) => v ?? resting)}
                      onChange={(e) => setter(Number(e.target.value))}
                      className={`w-full accent-emerald-500 ${value == null ? "opacity-50" : ""}`}
                    />
                    <div className="flex justify-between">
                      <span
                        className={`text-label font-medium ${!highIsGood ? "text-chart-2" : "text-chart-5"}`}
                      >
                        {lowLabel}
                      </span>
                      <span
                        className={`text-label font-medium ${highIsGood ? "text-chart-2" : "text-chart-5"}`}
                      >
                        {highLabel}
                      </span>
                    </div>
                  </div>
                )
              )}
              <button
                type="button"
                onClick={() => setActiveStep("vitals")}
                className="w-full rounded-2xl bg-surface-overlay py-3 text-label font-bold text-ink-secondary transition-colors hover:bg-surface-raised"
              >
                {m.continue}
              </button>
            </div>
          </CollapsiblePanel>
        </Collapsible>

        {/* 3. Vitals check */}
        <Collapsible
          open={activeStep === "vitals"}
          onOpenChange={(open) => open && setActiveStep("vitals")}
        >
          <CollapsibleTrigger>
            <span className="label-micro">{m.stepVitals}</span>
            {hasActiveConnection && (
              <span className="text-label font-bold uppercase text-ink-muted">
                {m.synced}
              </span>
            )}
          </CollapsibleTrigger>
          <CollapsiblePanel>
            <div className="p-5 pt-4">
              {/* Manual vitals — shown when no integration provides them automatically */}
              {!hasActiveConnection && (
                <div className="glass rounded-[2rem] p-6">
                  <h3 className="label-micro mb-6">{m.vitalsTitle}</h3>
                  <p className="mb-4 text-label text-ink-muted">
                    {m.vitalsIntro}
                  </p>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="manual-hrv"
                        className="mb-1 block text-label font-bold uppercase text-ink-muted"
                      >
                        {m.hrv}
                      </label>
                      <input
                        id="manual-hrv"
                        type="number"
                        name="hrvMs"
                        min={1}
                        max={300}
                        step={0.1}
                        value={manualHrv}
                        onChange={(e) => setManualHrv(e.target.value)}
                        placeholder={m.eg("55")}
                        className="w-full rounded-xl border border-hairline bg-surface-overlay px-3 py-2 text-caption text-ink-primary outline-none placeholder:text-ink-muted focus:border-accent"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="manual-rhr"
                        className="mb-1 block text-label font-bold uppercase text-ink-muted"
                      >
                        {m.restingHr}
                      </label>
                      <input
                        id="manual-rhr"
                        type="number"
                        name="restingHr"
                        min={20}
                        max={120}
                        step={1}
                        value={manualRhr}
                        onChange={(e) => setManualRhr(e.target.value)}
                        placeholder={m.eg("58")}
                        className="w-full rounded-xl border border-hairline bg-surface-overlay px-3 py-2 text-caption text-ink-primary outline-none placeholder:text-ink-muted focus:border-accent"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="manual-sleep"
                        className="mb-1 block text-label font-bold uppercase text-ink-muted"
                      >
                        {m.sleepHours}
                      </label>
                      <input
                        id="manual-sleep"
                        type="number"
                        name="sleepHours"
                        min={0}
                        max={24}
                        step={0.25}
                        value={manualSleep}
                        onChange={(e) => setManualSleep(e.target.value)}
                        placeholder={m.eg("7.5")}
                        className="w-full rounded-xl border border-hairline bg-surface-overlay px-3 py-2 text-caption text-ink-primary outline-none placeholder:text-ink-muted focus:border-accent"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="manual-weight"
                        className="mb-1 block text-label font-bold uppercase text-ink-muted"
                      >
                        {m.weight}
                      </label>
                      <input
                        id="manual-weight"
                        type="number"
                        name="weightKg"
                        min={20}
                        max={300}
                        step={0.1}
                        value={manualWeight}
                        onChange={(e) => setManualWeight(e.target.value)}
                        placeholder={m.eg("72")}
                        className="w-full rounded-xl border border-hairline bg-surface-overlay px-3 py-2 text-caption text-ink-primary outline-none placeholder:text-ink-muted focus:border-accent"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Vitals auto-submitted from sync — no manual entry needed */}
              {syncedHrv != null && (
                <input
                  type="hidden"
                  name="hrvMs"
                  value={syncedHrv.toFixed(0)}
                />
              )}
              {syncedRhr != null && (
                <input
                  type="hidden"
                  name="restingHr"
                  value={syncedRhr.toFixed(0)}
                />
              )}
              {syncedWeight != null && (
                <input
                  type="hidden"
                  name="weightKg"
                  value={syncedWeight.toFixed(1)}
                />
              )}
              {syncedSleepHours != null && (
                <input
                  type="hidden"
                  name="sleepHours"
                  value={syncedSleepHours.toFixed(1)}
                />
              )}
            </div>
          </CollapsiblePanel>
        </Collapsible>

        {/* 4. Behavior tags */}
        <div className="glass rounded-[2rem] p-6">
          <h3 className="label-micro mb-6">{m.tagsTitle}</h3>
          <div className="space-y-6">
            {BEHAVIOR_TAGS.map((group) => (
              <div key={group.group}>
                <h4 className="mb-3 text-label font-bold uppercase text-ink-muted">
                  {log.tagGroups[group.group]}
                </h4>
                <div className="flex flex-wrap gap-2">
                  {group.tags.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      aria-pressed={activeTags.has(tag)}
                      onClick={() => toggleTag(tag)}
                      className={`glass flex items-center gap-1.5 rounded-full border-hairline px-3 py-1.5 text-label font-medium ${
                        activeTags.has(tag) ? "tag-active" : ""
                      }`}
                    >
                      {log.tags[tag] ?? tag}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
          {/* Deliberate, separate action — never fires from the main
              "Save check-in" submit. Saves only the behavior tags currently
              checked above; mood, day flags, and the sliders are never read
              or written by this. */}
          <PendingButton
            type="button"
            onClick={rememberUsualTags}
            pending={rememberPending}
            // Icon plus a three-way idle label, so the types require this to
            // be spelled out rather than letting the button say nothing.
            pendingLabel={
              <>
                <Star aria-hidden className="size-3" />
                {log.saving}
              </>
            }
            className="mt-6 flex w-full items-center justify-center gap-1.5 rounded-2xl bg-surface-overlay py-2.5 text-label font-bold uppercase tracking-wide text-ink-secondary transition-colors hover:bg-surface-raised disabled:opacity-50"
          >
            <Star aria-hidden className="size-3" />
            {rememberSaved ? m.savedAsUsual : m.rememberAsUsual}
          </PendingButton>
        </div>

        {/* Day flags — facts that invalidate the day as a baseline reference.
            Visually distinct from behavior tags above: a tag is a choice you
            want measured, a flag is a fact that discounts the measurement. */}
        <div className="glass rounded-[2rem] p-6">
          <h3 className="label-micro mb-4">{m.unusualTitle}</h3>
          <div
            className="flex flex-wrap gap-2"
            role="group"
            aria-label={m.dayFlags}
          >
            {ALL_DAY_FLAGS.map(({ key, emoji }) => (
              <button
                key={key}
                type="button"
                aria-pressed={dayFlags.has(key)}
                onClick={() => toggleDayFlag(key)}
                className={`glass flex items-center gap-1.5 rounded-full border-hairline px-3 py-1.5 text-label font-medium ${
                  dayFlags.has(key) ? "tag-active" : ""
                }`}
              >
                <span aria-hidden>{emoji}</span> {log.dayFlags[key]}
              </button>
            ))}
          </div>
          <p className="mt-3 text-label text-ink-muted">{m.flaggedNote}</p>
        </div>

        {/* 5. Notes */}
        <div className="glass rounded-[2rem] p-6">
          <div className="mb-4 flex items-center gap-2">
            <span aria-hidden className="text-chart-2">
              ✏️
            </span>
            <label htmlFor="journal-notes" className="label-micro">
              {m.notesTitle}
            </label>
            {dictation.supported && (
              <button
                type="button"
                onClick={dictation.toggle}
                aria-pressed={dictation.dictating}
                aria-label={log.checkin.dictate}
                className={`tap-target ml-auto shrink-0 rounded-full p-1.5 transition-colors ${
                  dictation.dictating
                    ? "bg-success-tint text-success-ink"
                    : "text-ink-muted"
                }`}
              >
                <Mic aria-hidden className="size-4" />
              </button>
            )}
          </div>
          <textarea
            id="journal-notes"
            name="notes"
            maxLength={2000}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="h-32 w-full resize-none rounded-xl bg-transparent text-caption leading-relaxed text-ink-secondary outline-none placeholder:text-ink-muted focus-visible:ring-2 focus-visible:ring-accent"
            placeholder={m.notesPlaceholder}
          />
        </div>

        {/* Submit */}
        {state && (
          <p
            role="status"
            className={`text-center text-caption ${state.ok ? "text-chart-2" : "text-chart-5"}`}
          >
            {say(state.message)}
          </p>
        )}
        {/* In the sheet the form is three screens long and the sliders are
            all a quick check-in needs, so Save stays in reach at the bottom
            of the sheet instead of waiting below the last card. */}
        <div
          className={
            sheet ? "sticky bottom-0 z-10 bg-surface-overlay pt-2 pb-1" : ""
          }
        >
          <button
            type="submit"
            disabled={pending}
            className="w-full rounded-2xl bg-accent py-4 font-bold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {pending
              ? log.saving
              : m.saveFor(formatWeekdayDay(selectedDate, locale))}
          </button>
        </div>
      </form>
    </div>
  );
}
