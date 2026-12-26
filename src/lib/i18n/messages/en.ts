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
  /** Monday first, like every week in the app. */
  weekdays: {
    names: [
      "Monday",
      "Tuesday",
      "Wednesday",
      "Thursday",
      "Friday",
      "Saturday",
      "Sunday",
    ],
    short: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    narrow: ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"],
  },
  dayStatus: {
    completed: "Completed",
    adapted: "Adapted",
    moved: "Moved",
    missed: "Missed",
    planned: "Planned",
    rest: "Rest",
    race: "Race day",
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
  train: {
    title: "Train",
    sections: "Train sections",
    tabs: {
      week: "Week",
      history: "History",
      season: "Season",
      fitness: "Fitness",
    },
    week: {
      calibrating: "calibrating",
      band: {
        green: "green",
        amber: "amber",
        red: "red",
        calibrating: "calibrating",
      },
      weekOf: (week: number, total: number) => `week ${week} of ${total}`,
      phase: (phase: string) => `${phase} phase`,
      sheets: {
        whyWeek: "Why this week",
        fuelling: "Session fuelling",
        planSetup: "Plan setup",
        races: "Races",
        planReview: "Plan review",
        addRide: "Add a ride",
        availability: "Availability",
      },
      changes: (n: number) => `What changed & why · ${n}`,
      changeCount: (n: number) => (n === 1 ? "1 change" : `${n} changes`),
      pacingWatts: (target: number, low: number, high: number) =>
        `Target ${target} W · hold ${low}–${high} W`,
      pacingPace: (target: string, low: string, high: string) =>
        `Target ${target} · hold ${low}–${high}`,
      confidence: (level: string) => `(${level} confidence)`,
      racePacing: "Race pacing:",
      appliesNextWeek: "Applies from next week — this week is already planned.",
      remainingSkeleton: (n: number) => `Remaining skeleton · ${n}`,
      colWeek: "Week",
      colPhase: "Phase",
      colTargetLoad: "Target load",
      warnPreRace:
        "This day was left clear to freshen you for your race. You can still add a session — Recover will record that it disagreed.",
      warnRed:
        "Today's readiness is red. You can still add a session — Recover will record that it disagreed.",
      nextWeekAvailability: "Next week's availability",
      setThisWeek: "Set this week's availability",
      setNextWeek: "Set next week's availability",
      planReady: (weeks: number) => `A ${weeks}-week plan is ready`,
      review: "Review →",
      notPlanned:
        "This week hasn't been planned yet. Start it now and it materializes from your skeleton — you can adjust your availability right after.",
      planThisWeek: "Plan this week",
      progress: "Progress",
      weeksToRace: "Weeks to race",
      weeksLeft: "Weeks left",
      noPlan:
        "No plan yet — generate one from a race goal, or plan just this week.",
      talkToCoach: "Talk to the coach",
      strip: {
        raceDay: (weekday: string, race: string | null) =>
          race ? `${weekday}, race day: ${race}` : `${weekday}, race day`,
        rest: (weekday: string, status: string) =>
          `${weekday}, ${status.toLowerCase()}`,
        session: (
          weekday: string,
          mins: number,
          hard: boolean,
          status: string
        ) =>
          `${weekday}, ${mins} minutes${hard ? ", hard session" : ""}, ${status.toLowerCase()}`,
      },
      day: {
        workout: (type: string, mins: string) => `${type} · ${mins} min`,
        stale: "This no longer fits today’s session — re-send to update it.",
        download: "Download .zwo",
        downloadFor: (name: string, date: string) => ` — ${name} for ${date}`,
        raceDay: "Race day",
        rest: "Rest",
        minFree: (mins: string) => `${mins} min free`,
        addRide: "Add a ride",
        credit: (count: number, clock: string) =>
          `${count} session${count === 1 ? "" : "s"} · ${clock}`,
        load: (load: number) => ` · ${load} load`,
        movedFrom: (weekday: string) => `moved from ${weekday}`,
        badge: { provisional: "provisional", pinned: "pinned" },
      },
      next: {
        title: "Next week",
        noAvailability: "No availability set for next week",
        assumes: "Assumes this week goes to plan. Firms up Monday.",
        provisional: "Provisional: ",
        summary: (sessions: number, open: number, hours: string) =>
          `${sessions} session${sessions === 1 ? "" : "s"} planned, ${open} open · ${hours}h planned`,
        ofTarget: (target: string) => ` of ${target} target`,
        showAll: (days: number, provisional: boolean) =>
          `Show all ${days} days${provisional ? " (provisional)" : ""} →`,
      },
    },
    actions: {
      errInvalid:
        "That move isn't allowed — a day involved may already hold two sessions, or the target day may be taken, unavailable, or too close to another hard session.",
      errNoOpenWeek: "No open week to change right now.",
      errGeneric: "Could not apply the change.",
      cappedNote:
        "Projection ends at plan end, before race day — it is not a race-day figure.",
      moved: "Moved.",
      swapped: "Swapped.",
      form: (raceDay: boolean, before: number, after: number, band: string) =>
        `${raceDay ? "Race-day form" : "Week-end form"}: ${before} → ${after} TSB (${band})`,
      loadChange: (delta: number) => `Load change: ${delta}`,
      confirm: "Confirm",
      close: "Close",
      cancel: "Cancel",
      planChange: "Plan change",
      move: "Move",
      swap: "Swap",
      skip: "Skip",
      targetDay: "Target day",
      targetDayPlaceholder: "Target day…",
      whatIf: "What if?",
      noTimeToday: "No time today",
      sending: "Sending…",
      send: "Send to intervals.icu",
      resend: "Re-send to intervals.icu",
      style: "Style",
      styles: { balanced: "Balanced", block_lite: "Block-lite" },
      season: "Season",
      seasonModes: { normal: "Normal", off_season: "Off-season" },
      startReentry: "Start re-entry",
      reentryWeek: (n: 1 | 2) => `Re-entry week ${n}`,
      subjects: { planStyle: "plan style", seasonMode: "season mode" },
      quickNoPlan: "There's no active plan to change. Nothing was changed.",
      quickFailed: (subject: string) =>
        `Couldn't change the ${subject}. Nothing was changed — try again.`,
    },
    fuelling: {
      detail: "Session fuelling detail",
      confidence: { high: "high", medium: "medium", low: "low" },
      before: "Before:",
      during: "During:",
      after: "After:",
      and: "and",
      carbs: "g carbs",
      carbsPerHour: "g carbs/h",
      fluidPerHour: "ml fluid/h",
      protein: "g protein",
      assumptions: "Assumptions:",
    },
    rationale: {
      title: "Why this week",
      /** `article` is "a" or "an", chosen for how the hours figure is said. */
      plannedAgainst: (planned: string, article: string, target: string) =>
        `${planned} planned against ${article} ${target} target.`,
      lead: {
        race: (race: string | null, hours: string) =>
          `${race ?? "Your event"} asks about ${hours} a week.`,
        ceiling: (hours: string) =>
          `Your current training capacity calls for about ${hours} a week.`,
        floor: (hours: string) =>
          `Staying at maintenance calls for about ${hours} a week.`,
        fallback: (hours: string) =>
          `Your plan calls for about ${hours} a week.`,
      },
      noTime: "Your calendar offered no time at all this week.",
      offersRace: (hours: string) =>
        `Your calendar offers ${hours} — enough to ride it, not race it.`,
      offersInstead: (hours: string) =>
        `Your calendar offers ${hours} instead.`,
    },
    eventReadiness: {
      verdict: {
        ready: "You are ready for this.",
        on_track: "On track — the plan gets you there.",
        tight: "Tight. One missed week and it slips.",
        not_realistic: "Not realistic from here.",
      },
      longest: {
        Bike: "longest ride",
        Run: "longest run",
        Triathlon: "longest bike leg",
      },
      verb: { Bike: "ride", Run: "run", Triathlon: "race" },
      weeks: (n: number) => (n === 1 ? "1 week" : `${n} weeks`),
      noDemand: "No demand figure yet.",
      noVerdict: "No verdict yet.",
      asks: (
        weekly: string,
        longestNoun: string,
        longest: string,
        togo: string
      ) =>
        `Asks about ${weekly} a week, and a ${longestNoun} of about ${longest}. ${togo} to go.`,
      gapKnown: (needed: string, available: string, verb: string) =>
        `Closing the gap needs ${needed} of steady building, and there are ${available}. You can still ${verb} it — go in knowing what it asks.`,
      gapUnknown: (verb: string) =>
        `There is no recent training here to build from, so there is no honest estimate of how long closing the gap would take. You can still ${verb} it — go in knowing what it asks.`,
      averageDay:
        "Reasoning from an average day — add per-day distance and climbing to this event for a sharper longest-ride target.",
    },
    availability: {
      thisWeekHeading: "This week's availability",
      nextWeekHeading: "Next week's availability",
      thisWeek: "This week",
      nextWeek: "Next week",
      thisWeekLower: "this week",
      nextWeekLower: "next week",
      weekChoice: "Availability week",
      intro: "When you can train — the week plans itself around these blocks.",
      total: (time: string, week: string) => `${time} ${week}`,
      losing: (maintenance: string, ctl: number, week: string) =>
        `That's under the ${maintenance} it takes to hold your fitness — CTL is projected to fall to about ${ctl} ${week}.`,
      holding: (week: string, target: string) =>
        `Enough to hold your fitness, not to build it — ${week}'s plan asks for about ${target}.`,
      restoring: "Restoring…",
      backToStandardWeek: "Back to your standard week",
      backToStandardDay: "Back to your standard day",
      confirmWeek: "Confirm week",
      standardTitle: "Your standard week",
      standardIntro:
        "The time you normally have. Any single day you change from the week view overrides this — and keeps overriding it.",
      standardTotal: (time: string) => `${time} in a standard week`,
      addBlockOn: (day: string) => `Add a block on ${day}`,
      editPrecisely: (day: string) => `Edit ${day} precisely`,
      noTimeSet: "No time set",
      setTimeFor: (block: string) => `Set a time for ${block}`,
      setATime: (time: string) => `${time} · set a time`,
      energy: { easy: "Easy", normal: "Normal", full: "Full gas" },
      close: "Close",
      done: "Done",
      dialog: (day: string) => `Availability for ${day}`,
      restDay: "Rest — no time set for this day.",
      blockStart: (n: number) => `Block ${n} start time`,
      blockEnd: (n: number) => `Block ${n} end time`,
      blockRemove: (n: number) => `Remove block ${n}`,
      blockEnergy: (n: number) => `Block ${n} energy`,
      blockSports: (n: number) => `Block ${n} sports`,
      addBlock: "Add a block",
    },
    races: {
      title: "Races",
      status: {
        upcoming: "Upcoming",
        completed: "Completed",
        skipped: "Skipped",
      },
      days: (n: number) => `${n} days`,
      perDayDetail: "per-day detail",
      noDemand: "No distance/elevation set",
      sport: "Sport",
      sportFor: (race: string) => `Sport for ${race}`,
      eventDays: "Days",
      totalDistance: "Total distance (km)",
      totalElevation: "Total elevation (m)",
      expectedFinish: "Expected finish time (hours, optional)",
      expectedFinishHelp:
        "If you know roughly how long this takes you, this beats every estimate we can make.",
      perDayTitle: "Per-day detail (optional)",
      perDayHelp:
        "Enter each day and we can tell you what your longest training ride needs to be. Without it we assume every day is the average.",
      day: (n: number) => `Day ${n}`,
      dayDistance: (prefix: string, n: number) =>
        `${prefix}Day ${n} distance in km`,
      dayElevation: (prefix: string, n: number) =>
        `${prefix}Day ${n} elevation in m`,
      editPrefix: (race: string) => `Edit ${race}: `,
      saveFailed: "Couldn't save that race — please try again.",
      pastDate: "Race date must be today or later.",
      demandForm: (race: string) => `Demand form for ${race}`,
      goal: "Goal",
      goalFor: (race: string) => `Goal for ${race}`,
      goalPlaceholder: "What would make this a good day?",
      saving: "Saving…",
      save: "Save",
      cancel: "Cancel",
      empty: "No races yet — add one so the plan can taper toward it.",
      statusFor: (race: string) => `Status for ${race}`,
      editDemand: (race: string) => `Edit demand for ${race}`,
      delete: (race: string) => `Delete ${race}`,
      deleteConfirm: (race: string) => `Delete ${race}? This can't be undone.`,
      confidence: (level: string) => `(${level} confidence)`,
      racePacing: "Race pacing:",
      addToggle: "+ Add race",
      namePlaceholder: "Race name",
      typePlaceholder: "Type (e.g. marathon)",
      priority: "Priority",
      priorityA: "A — season goal",
      priorityB: "B — tune-up",
      priorityC: "C — training race",
      goalNotePlaceholder: "Goal note (optional)",
      adding: "Adding…",
      add: "Add race",
    },
    phases: {
      base: "Base",
      build: "Build",
      peak: "Peak",
      taper: "Taper",
      recovery: "Recovery",
    },
    planReview: {
      stale:
        "This proposal is no longer current, so ask your coach for a fresh one.",
      failed:
        "That didn't go through and nothing has changed, so try again in a moment.",
      sportChanged:
        "The race this plan targets has since changed sport, so this plan no longer matches it. Ask your coach for a fresh plan.",
      title: (sport: string, race: string) => `${sport} plan for ${race}`,
      summary: (weeks: number, start: string, race: string) =>
        `${weeks} weeks · starting ${start} · race ${race}`,
      label: "Plan preview",
      firstRace: "First race",
      recoveryBetween: "Recovery between races",
      weeks: (list: string) => `weeks ${list}`,
      total: "Total",
      week: (n: number, phase: string) => `Week ${n} · ${phase}`,
      load: (load: number, hours: number) => `${load} load · ${hours}h`,
      daysPerWeek: "Days per week",
      hoursPerWeek: "Hours per week",
      rebuilding: "Rebuilding…",
      rebuild: "Rebuild",
      starting: "Starting…",
      start: "Start this plan",
    },
    picker: {
      purposes: {
        recovery: "Recovery",
        aerobic_base: "Endurance",
        long: "Long",
        threshold: "Threshold",
        vo2max: "VO₂max",
      },
      ftpNote:
        "Targets are shown as % of FTP. Set your FTP in Settings to see them in watts.",
      filterPurpose: "Filter by purpose",
      allPurposes: "All purposes",
      filterFamily: "Filter by family",
      allShapes: "All shapes",
      longest: "Longest session",
      anyLength: "Any length",
      upTo: (mins: number) => `Up to ${mins} min`,
      count: (shown: number, total: number) => `${shown} of ${total} workouts`,
      recommended: "Recommended today",
      length: (min: number, max: number) => `Length (${min}–${max} min)`,
      adding: "Adding…",
      add: "Add to this day",
      none: "No workouts match those filters.",
    },
    fitness: {
      fitness: "Fitness",
      fatigue: "Fatigue",
      form: "Form",
      levelOver28d: "level over 28d",
      changeIn28d: (delta: number) =>
        `${delta > 0 ? "▲ +" : "▼ −"}${Math.abs(delta)} in 28d`,
      load7d: (load: number) => `7d load ${load}`,
      fresh: "fresh",
      deepFatigue: "deep fatigue",
      neutralZone: "neutral zone",
      maxPower: "Max Power",
      ramp: "Ramp",
      ramping: "Ramping ↑",
      tapering: "Tapering ↓",
      steady: "Steady",
      noLoadData: "No training-load data yet.",
      connectSource:
        "Connect a training source in Settings to build a fitness picture.",
      pmcChart:
        "Performance management chart: fitness, fatigue, and form over time",
      weeklyLoad: "Weekly load",
      lastWeeks: (n: number) => `Last ${n} weeks`,
      weeklyLoadChart: (n: number) =>
        `Weekly training load over the last ${n} weeks`,
      season: {
        title: "Season progress",
        empty:
          "No week timeline yet. Materialize a plan week to start tracking target vs actual.",
        subtitle: "Weekly target vs actual",
        latestTarget: "Latest target",
        latestActual: "Latest actual",
        adherence: "Season adherence",
        chart: "Season timeline chart showing weekly target and actual load",
        targetTitle: (week: string, load: string | null) =>
          `Target ${week}: ${load ?? "unknown"}`,
        actualTitle: (week: string, load: string) => `Actual ${week}: ${load}`,
        sessions: (n: number) => `${n} session${n === 1 ? "" : "s"}`,
        upcoming: "Latest week is upcoming.",
        inProgress: "Latest week is in progress.",
        complete: "Latest week is complete.",
        targetNote:
          "Target stays unknown when that week has no effective target.",
      },
    },
    history: {
      logActivity: "Log activity",
      scopeToday: "Today",
      scopeWeek: "7 days",
      load: "load",
      sessions: "sessions",
      views: { today: "Today", week: "Week", month: "Month" },
      filterBySport: "Filter by sport",
      all: "All",
      /** `month` is the month's own label ("December 2026") in month view. */
      empty: (
        sport: string | null,
        view: "today" | "week" | "month",
        month: string
      ): string => {
        const when =
          view === "today"
            ? "today"
            : view === "week"
              ? "in 7 days"
              : `in ${month.toLowerCase()}`;
        return sport
          ? `No ${sport} activities ${when}.`
          : `No activities ${when}.`;
      },
    },
  },
  body: {
    title: "Body",
    sections: "Body sections",
    baselines: "Baselines",
    tabs: {
      trends: "Trends",
      sleep: "Sleep",
      journal: "Journal",
      labs: "Labs",
    },
    streak: (days: number) => `Streak ${days}d ✓`,
    trends: {
      hrv: "HRV",
      restingHr: "Resting HR",
      weight: "Weight",
      vo2max: "VO2max",
      bloodOxygen: "Blood oxygen",
      wristTemp: "Wrist temperature",
      bmi: "BMI",
      leanMass: "Lean body mass",
      waist: "Waist circumference",
      respiratoryRate: "Respiratory rate",
      sleepingHr: "Sleeping HR",
      hrvSdnn: "HRV (SDNN)",
      readiness: "Readiness score",
      steps: "Steps",
      hydration: "Hydration",
      sleepDuration: "Sleep duration",
      sleepScore: "Sleep score",
    },
    noReadings: "No wellness readings in this range yet.",
    lastNight: "Last night",
    noSleepRecorded: "No sleep recorded",
    consistency: "Consistency",
    chronotype: "Chronotype",
    midpoint: (time: string) => `midpoint ${time}`,
    last30Nights: "last 30 nights",
    noSleepData: "No sleep data recorded yet.",
    energy: {
      title: "Estimated Energy",
      notEnough: "Not enough data yet.",
      now: (pct: number) => `${pct}% now`,
      modelled: "Modelled from readiness and training load",
    },
    upload: {
      title: "Add a blood test",
      intro:
        "Upload a PDF/photo or paste the values. They're extracted for you to review — nothing is saved until you confirm.",
      placeholder: "Paste lab values, e.g.\nLDL Cholesterol 95 mg/dL",
      file: "File",
      reading: "Reading…",
      extract: "Extract",
      parsedWithoutModel: "Parsed without a model — double-check the values.",
      marker: "Marker",
      value: "Value",
      unit: "Unit",
      confidence: "Conf.",
      removeRow: "Remove row",
      measured: "Measured",
      saving: "Saving…",
      save: (n: number) => `Save ${n}`,
      discard: "Discard",
    },
    manual: {
      title: "Your details & blood pressure",
      details: "Your details",
      birthYear: "Birth year",
      saving: "Saving…",
      save: "Save",
      logBp: "Log blood pressure",
      date: "Date",
      systolic: "Systolic",
      diastolic: "Diastolic",
    },
    night: {
      stages: {
        deepSecs: "Deep",
        remSecs: "REM",
        lightSecs: "Light",
        awakeSecs: "Awake",
      },
      previous: "Previous night",
      next: "Next night",
      none: "No sleep recorded for this night.",
      stagesUnsupported:
        "Your provider doesn't send sleep stages — total time only.",
      noStages: "No stages recorded for this night yet.",
      bedBy: (time: string) => `Tonight: bed by ${time}`,
      history: "Sleep history",
      noStageData: "no stage data",
    },
    bp: {
      title: "Blood Pressure",
      readings: (n: number): string =>
        `${n} ${n === 1 ? "reading" : "readings"}`,
      direction: {
        rising: "▲ rising",
        falling: "▼ falling",
        steady: "→ steady",
      },
      recentAverage: (sys: number, dia: number) =>
        `Recent average ${sys}/${dia} mmHg`,
    },
    milestones: {
      title: "Milestones",
      streak: "Logging streak",
      days: (n: number): string => `${n} ${n === 1 ? "day" : "days"}`,
      best: (n: number) => `best ${n}`,
      planWeeks: "Plan weeks completed (≥70%)",
      plans: "Plans completed",
    },
    bioAge: {
      title: "Biological Age",
      tile: "Biological age",
      notEnough: "Not enough inputs yet.",
      drivers: "What's driving it",
      younger: "younger",
      older: "older",
      yr: "yr",
    },
    labs: {
      title: "Labs",
      biomarkers: "Biomarkers",
      count: (n: number): string => `${n} biomarker${n === 1 ? "" : "s"}`,
      lastDraw: (day: string) => `last draw ${day}`,
      noDraw: "no draw recorded",
      empty: "No biomarkers yet — upload a blood test or add a reading.",
      categories: {
        lipids: "Lipids",
        metabolic: "Metabolic",
        hematology: "Hematology",
        hormones: "Hormones",
        vitamins: "Vitamins",
        organ: "Organ & inflammation",
        other: "Other",
      },
    },
    correlations: {
      title: "90-day correlations",
      auto: "auto",
      events: (n: number): string => `${n} ${n === 1 ? "event" : "events"}`,
      noEffect: "No detectable effect",
      nextDay: "next-day",
    },
    trendCard: {
      notEnough: "Not enough readings in this range yet.",
      againstBaseline: " against your baseline",
      currently: (value: string) => `, currently ${value}`,
    },
  },
  /** The daily log: the morning check-in sheet and Body's Journal form. */
  log: {
    // Keyed by the stored tag text. The stored value never changes with the
    // language; only what is shown does. An unknown tag shows as stored.
    tags: {
      "☕ Caffeine": "☕ Caffeine",
      "🍷 Alcohol": "🍷 Alcohol",
      "💧 Hydration": "💧 Hydration",
      "📱 Screen Time": "📱 Screen Time",
      "🧘 Meditation": "🧘 Meditation",
      "🧊 Cold Exposure": "🧊 Cold Exposure",
      "💊 Creatine": "💊 Creatine",
    } as Record<string, string>,
    tagGroups: {
      lifestyle: "Lifestyle & Nutrition",
      recovery: "Recovery & Supplements",
    },
    moods: {
      happy: "happy",
      neutral: "neutral",
      exhausted: "exhausted",
      injured: "injured",
      tired: "tired",
    },
    dayFlags: { ill: "Ill", travel: "Travel", altitude: "Altitude" },
    saving: "Saving…",
    checkin: {
      title: "Morning check-in",
      couldNotSave: "Could not save the check-in.",
      lastSynced: (day: string) => `Last synced ${day}`,
      synced: "✓ Synced",
      hrv: (v: number) => `HRV ${v}`,
      rhr: (v: number) => `RHR ${v}`,
      sleep: (clock: string) => `sleep ${clock}`,
      sliders: { energy: "Energy", soreness: "Soreness", stress: "Stress" },
      behaviors: "Yesterday's behaviors",
      usualPreToggled: "· usual pre-toggled",
      more: "+ more",
      notePlaceholder: "Anything to note?",
      note: "Note",
      dictate: "Dictate note",
      save: "Save check-in",
      skip: "Skip",
    },
    journal: {
      today: "Today",
      chooseDay: "Choose the day to log",
      logFor: (label: string, day: number, logged: boolean): string =>
        `Log for ${label} ${day}${logged ? " (logged)" : ""}`,
      stepFeeling: "1. Subjective Feeling",
      mood: "Mood",
      moodIs: (mood: string) => `Mood: ${mood}`,
      stepSliders: "2. Wellness Sliders",
      energy: "Energy",
      drained: "Drained",
      energized: "Energized",
      soreness: "Muscle Soreness",
      none: "None",
      verySore: "Very sore",
      stress: "Stress",
      calm: "Calm",
      overwhelmed: "Overwhelmed",
      notAnswered: (label: string) => `${label}: not answered`,
      ofTen: (label: string, value: number) => `${label}: ${value} of 10`,
      continue: "Continue",
      stepVitals: "3. Vitals Check",
      synced: "intervals.icu synced",
      vitalsTitle: "Today's Vitals",
      vitalsIntro:
        "Enter your morning readings. Log HRV & resting HR daily to unlock your readiness score after 14 days.",
      hrv: "HRV (ms)",
      restingHr: "Resting HR (bpm)",
      sleepHours: "Sleep (hours)",
      weight: "Weight (kg)",
      eg: (value: string) => `e.g. ${value}`,
      tagsTitle: "Behavior Tags",
      savedAsUsual: "Saved as your usual",
      rememberAsUsual: "Remember these as usual",
      unusualTitle: "Anything unusual today?",
      dayFlags: "Day flags",
      flaggedNote:
        "Flagged days still get a score — they're just left out of your baselines.",
      notesTitle: "Today's Notes",
      notesPlaceholder: "Anything on your mind — training, recovery, life...",
      saveFor: (day: string) => `Save check-in for ${day}`,
    },
  },
  coach: {
    title: "Coach",
    newChat: "New chat",
    // Shown when the coach's own language is "auto": the starters then follow
    // the interface language.
    suggestions: [
      "How should I train today?",
      "Why is my HRV low?",
      "Analyze my week",
    ],
    needsKey:
      "The AI coach needs an LLM key to work. Add your Anthropic API key or configure a local Ollama endpoint in Settings.",
    configure: "Configure AI Coach",
    ghostLabel: "Ghost chat — deletes after 24 hours",
    ghostNote: "Ghost chat — deletes in 24 h, no memories saved",
    historyLabel: (unread: number): string =>
      unread > 0 ? `History, ${unread} unread, and inbox` : "History and inbox",
    history: "History",
    startNew: "Start new chat",
    empty:
      "Ask about your readiness, training load, recovery trends — the coach cites your real numbers.",
    error: "Coach error:",
    connectionFailed: "Connection failed. Check LLM settings.",
    thinkingMode: "Thinking mode",
    quick: "Quick",
    deep: "Deep",
    placeholder: "Message your coach…",
    stopDictation: "Stop dictation",
    dictate: "Dictate a message",
    send: "Send message",
    dictationHint:
      "Speech is transcribed by your browser and may be processed on its vendor's servers. Recover never sees or stores audio.",
    search: "Search chats & reviews",
    fromCoach: "From your coach",
    nothingYet: "Nothing from the coach yet.",
    unread: "Unread",
    chats: "Chats",
    noConversations: "No conversations yet.",
    expand: "expand",
    collapse: "collapse",
  },
  settings: {
    title: "Settings",
    athlete: "Athlete",
    owner: "owner",
    admin: "Admin →",
    // Section names. The English ones are also what the capture script
    // clicks, and section-order.test.ts holds the two lists together.
    sections: {
      integrations: "Integrations",
      baselines: "Your baselines",
      coach: "AI & Coach",
      advanced: "Advanced / API",
      security: "Security",
      app: "App",
      data: "Data",
    },
    summary: {
      noneConnected: "none connected",
      more: (first: string, extra: number) => `${first} · +${extra} more`,
      memories: (n: number): string =>
        `${n} ${n === 1 ? "memory" : "memories"}`,
      notConfigured: "not configured",
      pushOff: "push off",
      pushOn: "push on",
      defaults: "defaults",
      tokens: (n: number): string => `${n} ${n === 1 ? "token" : "tokens"}`,
      webhooks: (n: number): string =>
        `${n} ${n === 1 ? "webhook" : "webhooks"}`,
      sessions: (n: number): string =>
        `${n} ${n === 1 ? "session" : "sessions"}`,
      data: "Export · Import CSV",
    },
    data: {
      exportTitle: "Data export",
      exportDetail: "Download all your data as JSON",
      exportLabel: "Export all your data as JSON",
      export: "Export",
      importTitle: "Import CSV",
      importDetail: "Wellness or activity data from any source",
      import: "Import",
    },
    footer: "Recover · Self-hosted · AGPL-3.0",
    debriefs: {
      title: "Ride debriefs",
      intro:
        "After a ride syncs, the coach asks how it went and writes a review.",
      toggle: "Ride debriefs",
      toggleDetail: "Ask how the ride went after it syncs",
      push: "Debrief push",
      pushDetail: "Notify when a ride is ready to debrief",
      pushNeedsDebriefs: "Turn ride debriefs on first",
    },
    usage: {
      title: "Coach usage",
      intro:
        "Tokens your own LLM endpoints processed. Tokens, not cost — pricing depends on your provider. Calls whose provider reports no usage aren't counted.",
      none: "No usage recorded yet.",
      thisMonth: (tokensIn: string, tokensOut: string) =>
        `This month: ${tokensIn} in / ${tokensOut} out`,
      lastMonth: (tokensIn: string, tokensOut: string) =>
        ` · last month ${tokensIn} / ${tokensOut}`,
    },
    sessions: {
      title: "Active Sessions",
      intro:
        "Devices currently signed in to your account. If you don't recognize one, revoke it.",
      thisDevice: "This device",
      activity: (lastActive: string, signedIn: string) =>
        `Last active ${lastActive} · Signed in ${signedIn}`,
      revoking: "Revoking…",
      revoke: "Revoke",
      none: "No active sessions found.",
      signingOut: "Signing out…",
      signOutOthers: (n: number) => `Sign out everywhere else (${n})`,
      signOutOthersNote:
        "Ends every session except this one — this device stays signed in.",
    },
    notifications: {
      title: "Notifications",
      intro: "Your readiness score, pushed to this device every morning.",
      notAllowed: "Notifications were not allowed by the browser.",
      enabled: "Notifications enabled on this device.",
      couldNotSave: "Could not save the subscription.",
      enableFailed: "Enabling notifications failed on this device.",
      disabled: "Notifications disabled on this device.",
      disableFailed: "Disabling failed — try again.",
      needsHttps:
        "Push needs HTTPS — open Recover through your tunnel or domain.",
      iosInstall:
        "On iPhone, install the app first: Share → Add to Home Screen (iOS 16.4+), then enable notifications from inside the installed app.",
      disable: "Disable on this device",
      enable: "Enable notifications",
      morning: "Morning readiness push",
      morningDetail: "Sent when your score is computed",
      sending: "Sending…",
      test: "Send test notification",
    },
    baselines: {
      saved: "Saved.",
      failed: "Failed.",
      sleepTitle: "Sleep & Energy",
      sleepIntro:
        "Your wake time is the only way Recover can suggest a bedtime — it isn't in any connected data source. Leave it blank and no bedtime is shown.",
      wakeTime: "Usual wake time",
      sleepTarget: "Sleep target (hours)",
      thresholdsTitle: "Training thresholds",
      thresholdsIntro:
        "Max HR and FTP compute training load from heart rate or power when an activity has no provider load. Threshold pace does something different — it anchors race-demand estimates for running. Leave any of these blank and you still get a result: unlabeled sessions count as easy time, and running demand estimates fall back to a less confident figure built from your history.",
      maxHr: "Max HR (bpm)",
      ftpOutdoor: "FTP (watts) — outdoor",
      ftpIndoor: "FTP (watts) — indoor (optional)",
      thresholdPace: "Threshold pace (sec/km)",
      eg: (value: string) => `e.g. ${value}`,
      strengthTitle: "Strength maxes",
      strengthIntro:
        "Your one-rep max per lift, in kilograms. Setting these turns on planned strength sessions; a lift you leave blank still gets sets and reps, just no weight target.",
      squat: "Squat 1RM (kg)",
      bench: "Bench 1RM (kg)",
      deadlift: "Deadlift 1RM (kg)",
      ohp: "Overhead press 1RM (kg)",
      saving: "Saving…",
      save: "Save",
    },
    baselineSummary: {
      wake: (time: string) => `wake ${time}`,
      maxHr: (bpm: number) => `max HR ${bpm}`,
      ftp: (watts: number) => `FTP ${watts}`,
      pace: (pace: string) => `pace ${pace}`,
      notSet: "not set",
      noFtp: "no FTP",
      noRunPace: "no run pace",
    },
  },
};

export type Messages = typeof en;
