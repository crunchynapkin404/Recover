/**
 * The English text of the interface, and the SHAPE every other language must
 * have: `Messages` below is this object's type, so a key that exists here and
 * is missing in `nl.ts` is a type error, not an English word on a Dutch
 * screen.
 *
 * A message with a number or a name in it is a function, so each language
 * decides its own word order and plural ("1 session" / "2 sessions",
 * "1 sessie" / "2 sessies") instead of gluing fragments together.
 *
 * Grouped by where the text appears. Text the coach writes (plans, reviews,
 * the morning brief) is not here: that is generated, and its language is a
 * separate setting on the model's instructions.
 */
export const en = {
  nav: {
    today: "Today",
    train: "Train",
    coach: "Coach",
    body: "Body",
    settings: "Settings",
    skipToContent: "Skip to content",
    signOut: "Sign out",
  },
  language: {
    title: "Language",
    description:
      "The language of the interface and of dates and numbers. Translation is in progress: screens that are not done yet stay in English.",
    choose: "Interface language",
    en: "English",
    nl: "Nederlands",
  },
  today: {
    greeting: {
      morning: "Good morning",
      afternoon: "Good afternoon",
      evening: "Good evening",
    },
    checkIn: "Check in",
    settings: "Settings",
    firstRun: {
      welcome: "Welcome to Recover",
      intro: "Pick how your data gets in. You can add more sources anytime.",
      planReady: "Your training plan is ready",
      thisWeek: "This week →",
      connect: "Connect a device",
      connectDetail:
        "intervals.icu, Whoop, Oura, Apple Health, or Withings — fully automatic",
      logManually: "Log manually",
      logManuallyDetail: "Two morning taps: HRV and resting heart rate",
      importCsv: "Import CSV",
      importCsvDetail: "Bring wellness or activity history from anywhere",
      calibration: (days: number) =>
        `Recover needs ${days} days of HRV & resting HR to calibrate your readiness score — it'll show a day-by-day countdown while it learns your baseline.`,
    },
    hero: {
      readiness: "Readiness",
      readinessCalibrating: "Readiness calibrating",
      readinessScore: (score: number) => `Readiness ${score}`,
      verdict: {
        green: "✓ Strong · ready for intensity",
        amber: "⚡ Moderate · easy work",
        red: "⚠ Low · prioritize rest",
        calibrating: "Calibrating · learning baseline",
      },
      word: {
        green: "Strong",
        amber: "Moderate",
        red: "Low",
        calibrating: "Calibrating",
      },
      from: "From",
      hrvVsBaseline: (hrv: number, baseline: number) =>
        `HRV ${hrv} vs ${baseline} baseline`,
      slept: (clock: string) => `slept ${clock}`,
      recovery: "Recovery",
      sleep: "Sleep",
    },
    vitals: {
      rhr: "RHR",
      sleep: "Sleep",
      form: "Form · TSB",
    },
    session: {
      today: "Today's session",
      tomorrow: "Tomorrow's session",
      rest: "Rest",
      done: "✓ Done",
      pctOfPlan: (pct: number) => `${pct}% of plan`,
      markDone: "Mark done",
    },
    calibration: {
      title: "Calibrating readiness",
      day: (n: number) => `Day ${n}`,
      of: (target: number) => `of ${target}`,
      progress: "Readiness calibration progress",
    },
    anchors: {
      title: (count: number): string =>
        count === 1 ? "Set your anchor" : "Set your anchors",
      pace: "threshold pace",
      ftp: "FTP",
      paceWhy:
        "Your run figures are estimated from recent sessions rather than measured against a number you set.",
      ftpWhy:
        "Your ride targets fall back to a synced estimate rather than your own figure.",
      missing: (nouns: string[]) =>
        `Recover has no ${nouns.join(" and no ")} for you.`,
      set: (noun: string) => `Set your ${noun}`,
      notNow: "Not now",
      saving: "Saving…",
    },
    coach: {
      title: "Coach",
      reply: "Reply →",
      inbox: (items: string) => `Inbox: ${items}`,
    },
    dayLog: { title: "Today's log" },
    justLanded: {
      title: "Just landed",
      asked: "Asked:",
      delivered: "Delivered:",
      debrief: "Debrief",
      coach: "Coach: ",
      laps: (n: number) => `${n} laps recorded`,
      view: "View full activity, laps & streams →",
      streams: { hr: "HR", power: "Power", pace: "Pace", elevation: "Elev." },
    },
    debrief: {
      /** "How was <name>?" — the name is set in bold between the two. */
      howWasBefore: "How was ",
      howWasAfter: "?",
      cta: "Debrief · 30s →",
    },
    race: {
      days: (n: number) => `${n} days`,
      form: (value: string) => `form ${value}`,
      toPlanEnd: "to plan end",
      priority: (letter: string) => `${letter} race`,
    },
    week: {
      title: "This week",
      ofTarget: (target: string) => ` of ${target} target`,
      onTrack: "on track",
      behind: "behind",
      train: "Train →",
    },
    bedtime: {
      text: "Bed by, to hold tonight's payback inside what one night can repay",
    },
    sync: {
      justNow: "just now",
      never: "never",
      minsAgo: (n: number) => `${n}m ago`,
      hoursAgo: (n: number) => `${n}h ago`,
      daysAgo: (n: number) => `${n}d ago`,
      now: "NOW",
      neverCompact: "NEVER",
      minsCompact: (n: number) => `${n}M`,
      hoursCompact: (n: number) => `${n}H`,
      daysCompact: (n: number) => `${n}D`,
      syncing: "Syncing…",
      synced: (when: string) => `Synced ${when}`,
      /** The header micro-label: one line at 390px next to the date. */
      syncedShort: (when: string) => `Synced ${when}`,
      syncNow: "sync now",
      requested: "Sync was just requested — give it a minute.",
      failed: "Sync failed.",
    },
  },
};

export type Messages = typeof en;
