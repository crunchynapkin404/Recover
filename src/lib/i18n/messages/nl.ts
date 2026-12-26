import type { Messages } from "./en";

/**
 * Dutch. Informal ("je"), short, and with the training terms an athlete
 * actually uses: "Train", "Coach" and "Body" stay as the names of the tabs,
 * the way FTP and HRV stay FTP and HRV.
 */
export const nl: Messages = {
  nav: {
    today: "Vandaag",
    train: "Training",
    coach: "Coach",
    body: "Lichaam",
    settings: "Instellingen",
    skipToContent: "Naar de inhoud",
    signOut: "Uitloggen",
  },
  weekdays: {
    names: [
      "maandag",
      "dinsdag",
      "woensdag",
      "donderdag",
      "vrijdag",
      "zaterdag",
      "zondag",
    ],
    short: ["ma", "di", "wo", "do", "vr", "za", "zo"],
    narrow: ["ma", "di", "wo", "do", "vr", "za", "zo"],
  },
  dayStatus: {
    completed: "Gedaan",
    adapted: "Aangepast",
    moved: "Verplaatst",
    missed: "Gemist",
    planned: "Gepland",
    rest: "Rust",
    race: "Wedstrijddag",
  },
  language: {
    title: "Taal",
    description:
      "De taal van de app en van datums en getallen. De vertaling is nog bezig: schermen die nog niet klaar zijn blijven Engels.",
    choose: "Taal van de app",
    en: "English",
    nl: "Nederlands",
  },
  today: {
    greeting: {
      morning: "Goedemorgen",
      afternoon: "Goedemiddag",
      evening: "Goedenavond",
    },
    checkIn: "Check-in",
    settings: "Instellingen",
    firstRun: {
      welcome: "Welkom bij Recover",
      intro:
        "Kies hoe je gegevens binnenkomen. Je kunt later altijd bronnen toevoegen.",
      planReady: "Je trainingsplan staat klaar",
      thisWeek: "Deze week →",
      connect: "Koppel een apparaat",
      connectDetail:
        "intervals.icu, Whoop, Oura, Apple Health of Withings — volledig automatisch",
      logManually: "Zelf invullen",
      logManuallyDetail: "Twee tikken per ochtend: HRV en rusthartslag",
      importCsv: "CSV importeren",
      importCsvDetail: "Neem je wellness- of trainingshistorie mee van elders",
      calibration: (days) =>
        `Recover heeft ${days} dagen HRV en rusthartslag nodig om je readiness-score af te stellen. Zolang hij je basislijn leert, zie je per dag hoe ver hij is.`,
    },
    hero: {
      readiness: "Readiness",
      readinessCalibrating: "Readiness wordt afgesteld",
      readinessScore: (score) => `Readiness ${score}`,
      verdict: {
        green: "✓ Sterk · klaar voor intensiteit",
        amber: "⚡ Matig · rustig aan",
        red: "⚠ Laag · rust gaat voor",
        calibrating: "Afstellen · basislijn leren",
      },
      word: {
        green: "Sterk",
        amber: "Matig",
        red: "Laag",
        calibrating: "Afstellen",
      },
      from: "Van",
      hrvVsBaseline: (hrv, baseline) =>
        `HRV ${hrv} t.o.v. basislijn ${baseline}`,
      slept: (clock) => `${clock} geslapen`,
      recovery: "Herstel",
      sleep: "Slaap",
    },
    vitals: {
      rhr: "Rust-HR",
      sleep: "Slaap",
      form: "Vorm · TSB",
    },
    session: {
      today: "Training van vandaag",
      tomorrow: "Training van morgen",
      rest: "Rust",
      done: "✓ Gedaan",
      pctOfPlan: (pct) => `${pct}% van plan`,
      markDone: "Afvinken",
    },
    calibration: {
      title: "Readiness afstellen",
      day: (n) => `Dag ${n}`,
      of: (target) => `van ${target}`,
      progress: "Voortgang van het afstellen van readiness",
    },
    anchors: {
      title: (count) =>
        count === 1 ? "Stel je ankerwaarde in" : "Stel je ankerwaarden in",
      pace: "drempeltempo",
      ftp: "FTP",
      paceWhy:
        "Je loopcijfers zijn geschat uit recente trainingen in plaats van gemeten tegen een waarde die jij hebt ingesteld.",
      ftpWhy:
        "Je fietsdoelen vallen terug op een gesynchroniseerde schatting in plaats van je eigen waarde.",
      missing: (nouns) =>
        `Recover heeft geen ${nouns.join(" en geen ")} van je.`,
      set: (noun) => `Stel je ${noun} in`,
      notNow: "Niet nu",
      saving: "Opslaan…",
    },
    coach: {
      title: "Coach",
      reply: "Antwoorden →",
      inbox: (items) => `Inbox: ${items}`,
    },
    dayLog: { title: "Logboek van vandaag" },
    justLanded: {
      title: "Net binnen",
      asked: "Gevraagd:",
      delivered: "Gedaan:",
      debrief: "Nabespreking",
      coach: "Coach: ",
      laps: (n) => (n === 1 ? "1 ronde vastgelegd" : `${n} rondes vastgelegd`),
      view: "Bekijk hele activiteit, rondes en grafieken →",
      streams: {
        hr: "HR",
        power: "Vermogen",
        pace: "Tempo",
        elevation: "Hoogte",
      },
    },
    debrief: {
      howWasBefore: "Hoe was ",
      howWasAfter: "?",
      cta: "Nabespreken · 30s →",
    },
    race: {
      days: (n) => (n === 1 ? "1 dag" : `${n} dagen`),
      form: (value) => `vorm ${value}`,
      toPlanEnd: "tot einde plan",
      priority: (letter) => `${letter}-wedstrijd`,
    },
    week: {
      title: "Deze week",
      ofTarget: (target) => ` van ${target} doel`,
      onTrack: "op schema",
      behind: "achter",
      train: "Training →",
    },
    bedtime: {
      text: "Uiterlijk naar bed, zodat je vannacht niet meer inhaalt dan één nacht kan goedmaken",
    },
    sync: {
      justNow: "zojuist",
      never: "nooit",
      minsAgo: (n) => `${n} min geleden`,
      hoursAgo: (n) => `${n} u geleden`,
      daysAgo: (n) => `${n} d geleden`,
      now: "NU",
      neverCompact: "NOOIT",
      minsCompact: (n) => `${n} MIN`,
      hoursCompact: (n) => `${n} U`,
      daysCompact: (n) => `${n} D`,
      syncing: "Synchroniseren…",
      synced: (when) => `Gesynchroniseerd ${when}`,
      syncedShort: (when) => `Sync ${when}`,
      syncNow: "nu synchroniseren",
      requested: "Er is net al gesynchroniseerd. Geef het een minuutje.",
      failed: "Synchroniseren mislukt.",
    },
  },
  train: {
    title: "Training",
    sections: "Onderdelen van Training",
    tabs: {
      week: "Week",
      history: "Historie",
      season: "Seizoen",
      fitness: "Fitheid",
    },
    week: {
      calibrating: "afstellen",
      band: {
        green: "groen",
        amber: "oranje",
        red: "rood",
        calibrating: "afstellen",
      },
      weekOf: (week, total) => `week ${week} van ${total}`,
      phase: (phase) => `${phase}-fase`,
      sheets: {
        whyWeek: "Waarom deze week",
        fuelling: "Voeding bij de training",
        planSetup: "Planinstellingen",
        races: "Wedstrijden",
        planReview: "Plan bekijken",
        addRide: "Training toevoegen",
        availability: "Beschikbaarheid",
      },
      changes: (n) => `Wat is er veranderd en waarom · ${n}`,
      changeCount: (n) => (n === 1 ? "1 wijziging" : `${n} wijzigingen`),
      pacingWatts: (target, low, high) =>
        `Doel ${target} W · houd ${low}–${high} W`,
      pacingPace: (target, low, high) => `Doel ${target} · houd ${low}–${high}`,
      confidence: (level) => `(zekerheid: ${level})`,
      racePacing: "Wedstrijdtempo:",
      appliesNextWeek: "Geldt vanaf volgende week. Deze week is al gepland.",
      remainingSkeleton: (n) => `Resterend schema · ${n}`,
      colWeek: "Week",
      colPhase: "Fase",
      colTargetLoad: "Doelbelasting",
      warnPreRace:
        "Deze dag is vrijgehouden om fris aan je wedstrijd te beginnen. Je kunt toch een training toevoegen. Recover legt dan vast dat het het er niet mee eens was.",
      warnRed:
        "Je readiness is vandaag rood. Je kunt toch een training toevoegen. Recover legt dan vast dat het het er niet mee eens was.",
      nextWeekAvailability: "Beschikbaarheid volgende week",
      setThisWeek: "Vul je beschikbaarheid voor deze week in",
      setNextWeek: "Vul je beschikbaarheid voor volgende week in",
      planReady: (weeks) => `Er staat een plan van ${weeks} weken klaar`,
      review: "Bekijken →",
      notPlanned:
        "Deze week is nog niet gepland. Start hem nu, dan wordt hij uit je schema opgebouwd. Je beschikbaarheid kun je daarna meteen aanpassen.",
      planThisWeek: "Plan deze week",
      progress: "Voortgang",
      weeksToRace: "Weken tot wedstrijd",
      weeksLeft: "Weken te gaan",
      noPlan:
        "Nog geen plan. Maak er een vanuit een wedstrijddoel, of plan alleen deze week.",
      talkToCoach: "Praat met de coach",
      strip: {
        raceDay: (weekday, race) =>
          race
            ? `${weekday}, wedstrijddag: ${race}`
            : `${weekday}, wedstrijddag`,
        rest: (weekday, status) => `${weekday}, ${status.toLowerCase()}`,
        session: (weekday, mins, hard, status) =>
          `${weekday}, ${mins} minuten${hard ? ", zware training" : ""}, ${status.toLowerCase()}`,
      },
      day: {
        workout: (type, mins) => `${type} · ${mins} min`,
        stale:
          "Dit past niet meer bij de training van vandaag. Stuur hem opnieuw om hem bij te werken.",
        download: "Download .zwo",
        downloadFor: (name, date) => ` — ${name} voor ${date}`,
        raceDay: "Wedstrijddag",
        rest: "Rust",
        minFree: (mins) => `${mins} min vrij`,
        addRide: "Training toevoegen",
        credit: (count, clock) =>
          `${count === 1 ? "1 training" : `${count} trainingen`} · ${clock}`,
        load: (load) => ` · belasting ${load}`,
        movedFrom: (weekday) => `verplaatst van ${weekday}`,
        badge: { provisional: "voorlopig", pinned: "vast" },
      },
      next: {
        title: "Volgende week",
        noAvailability: "Nog geen beschikbaarheid voor volgende week",
        assumes:
          "Gaat ervan uit dat deze week volgens plan loopt. Maandag staat het vast.",
        provisional: "Voorlopig: ",
        summary: (sessions, open, hours) =>
          `${sessions === 1 ? "1 training" : `${sessions} trainingen`} gepland, ${open} open · ${hours} u gepland`,
        ofTarget: (target) => ` van ${target} doel`,
        showAll: (days, provisional) =>
          `Toon alle ${days} dagen${provisional ? " (voorlopig)" : ""} →`,
      },
    },
    actions: {
      errInvalid:
        "Die wijziging kan niet. Een van de dagen heeft misschien al twee trainingen, of de doeldag is bezet, niet beschikbaar of te dicht bij een andere zware training.",
      errNoOpenWeek: "Er is nu geen open week om te wijzigen.",
      errGeneric: "De wijziging is niet gelukt.",
      cappedNote:
        "De projectie stopt bij het einde van het plan, vóór de wedstrijddag. Het is geen cijfer voor de wedstrijddag.",
      moved: "Verplaatst.",
      swapped: "Gewisseld.",
      form: (raceDay, before, after, band) =>
        `${raceDay ? "Vorm op wedstrijddag" : "Vorm eind van de week"}: ${before} → ${after} TSB (${band})`,
      loadChange: (delta) => `Verandering in belasting: ${delta}`,
      confirm: "Bevestigen",
      close: "Sluiten",
      cancel: "Annuleren",
      planChange: "Planwijziging",
      move: "Verplaatsen",
      swap: "Wisselen",
      skip: "Overslaan",
      targetDay: "Doeldag",
      targetDayPlaceholder: "Doeldag…",
      whatIf: "Wat als?",
      noTimeToday: "Geen tijd vandaag",
      sending: "Versturen…",
      send: "Stuur naar intervals.icu",
      resend: "Opnieuw naar intervals.icu",
      style: "Stijl",
      styles: { balanced: "Gebalanceerd", block_lite: "Blokken-licht" },
      season: "Seizoen",
      seasonModes: { normal: "Normaal", off_season: "Buiten seizoen" },
      startReentry: "Start herintrede",
      reentryWeek: (n) => `Herintrede week ${n}`,
      subjects: { planStyle: "planstijl", seasonMode: "seizoensmodus" },
      quickNoPlan:
        "Er is geen actief plan om te wijzigen. Er is niets veranderd.",
      quickFailed: (subject) =>
        `De ${subject} wijzigen is niet gelukt. Er is niets veranderd. Probeer het opnieuw.`,
    },
    fuelling: {
      detail: "Details over voeding bij de training",
      confidence: { high: "hoog", medium: "gemiddeld", low: "laag" },
      before: "Vooraf:",
      during: "Tijdens:",
      after: "Na afloop:",
      and: "en",
      carbs: "g koolhydraten",
      carbsPerHour: "g koolhydraten/u",
      fluidPerHour: "ml vocht/u",
      protein: "g eiwit",
      assumptions: "Aannames:",
    },
    rationale: {
      title: "Waarom deze week",
      plannedAgainst: (planned, _article, target) =>
        `${planned} gepland tegenover een doel van ${target}.`,
      lead: {
        race: (race, hours) =>
          `${race ?? "Je wedstrijd"} vraagt ongeveer ${hours} per week.`,
        ceiling: (hours) =>
          `Wat je nu aankunt komt neer op ongeveer ${hours} per week.`,
        floor: (hours) => `Op peil blijven vraagt ongeveer ${hours} per week.`,
        fallback: (hours) => `Je plan vraagt ongeveer ${hours} per week.`,
      },
      noTime: "Je agenda bood deze week helemaal geen tijd.",
      offersRace: (hours) =>
        `Je agenda biedt ${hours}: genoeg om hem uit te rijden, niet om te racen.`,
      offersInstead: (hours) => `Je agenda biedt in plaats daarvan ${hours}.`,
    },
    eventReadiness: {
      verdict: {
        ready: "Je bent hier klaar voor.",
        on_track: "Op schema. Het plan brengt je er.",
        tight: "Krap. Eén gemiste week en het schuift.",
        not_realistic: "Vanaf hier niet realistisch.",
      },
      longest: {
        Bike: "langste rit",
        Run: "langste loop",
        Triathlon: "langste fietsonderdeel",
      },
      verb: { Bike: "rijden", Run: "lopen", Triathlon: "doen" },
      weeks: (n) => (n === 1 ? "1 week" : `${n} weken`),
      noDemand: "Nog geen cijfer voor wat de wedstrijd vraagt.",
      noVerdict: "Nog geen oordeel.",
      asks: (weekly, longestNoun, longest, togo) =>
        `Vraagt ongeveer ${weekly} per week, en een ${longestNoun} van ongeveer ${longest}. Nog ${togo} te gaan.`,
      gapKnown: (needed, available, verb) =>
        `Het gat dichten vraagt ${needed} gestaag opbouwen, en er zijn er ${available}. Je kunt hem nog steeds ${verb}. Ga erin met kennis van wat hij vraagt.`,
      gapUnknown: (verb) =>
        `Er is hier geen recente training om op voort te bouwen, dus er is geen eerlijke schatting van hoe lang het gat dichten duurt. Je kunt hem nog steeds ${verb}. Ga erin met kennis van wat hij vraagt.`,
      averageDay:
        "Geredeneerd vanuit een gemiddelde dag. Voeg per dag afstand en hoogtemeters toe aan deze wedstrijd voor een scherper doel voor de langste rit.",
    },
    availability: {
      thisWeekHeading: "Beschikbaarheid deze week",
      nextWeekHeading: "Beschikbaarheid volgende week",
      thisWeek: "Deze week",
      nextWeek: "Volgende week",
      thisWeekLower: "deze week",
      nextWeekLower: "volgende week",
      weekChoice: "Week voor beschikbaarheid",
      intro:
        "Wanneer je kunt trainen. De week plant zichzelf om deze blokken heen.",
      total: (time, week) => `${time} ${week}`,
      losing: (maintenance, ctl, week) =>
        `Dat is minder dan de ${maintenance} die nodig is om je fitheid vast te houden. CTL zakt ${week} naar verwachting tot ongeveer ${ctl}.`,
      holding: (week, target) =>
        `Genoeg om je fitheid vast te houden, niet om op te bouwen. Het plan van ${week} vraagt ongeveer ${target}.`,
      restoring: "Terugzetten…",
      backToStandardWeek: "Terug naar je standaardweek",
      backToStandardDay: "Terug naar je standaarddag",
      confirmWeek: "Week bevestigen",
      standardTitle: "Je standaardweek",
      standardIntro:
        "De tijd die je normaal hebt. Elke losse dag die je in het weekoverzicht aanpast gaat hierboven, en blijft dat doen.",
      standardTotal: (time) => `${time} in een standaardweek`,
      addBlockOn: (day) => `Blok toevoegen op ${day}`,
      editPrecisely: (day) => `${day} precies bewerken`,
      noTimeSet: "Geen tijd ingesteld",
      setTimeFor: (block) => `Tijd instellen voor ${block}`,
      setATime: (time) => `${time} · stel een tijd in`,
      energy: { easy: "Rustig", normal: "Normaal", full: "Vol gas" },
      close: "Sluiten",
      done: "Klaar",
      dialog: (day) => `Beschikbaarheid voor ${day}`,
      restDay: "Rust. Geen tijd ingesteld voor deze dag.",
      blockStart: (n) => `Begintijd blok ${n}`,
      blockEnd: (n) => `Eindtijd blok ${n}`,
      blockRemove: (n) => `Blok ${n} verwijderen`,
      blockEnergy: (n) => `Energie blok ${n}`,
      blockSports: (n) => `Sporten blok ${n}`,
      addBlock: "Blok toevoegen",
    },
    races: {
      title: "Wedstrijden",
      status: {
        upcoming: "Komt eraan",
        completed: "Gedaan",
        skipped: "Overgeslagen",
      },
      days: (n) => (n === 1 ? "1 dag" : `${n} dagen`),
      perDayDetail: "details per dag",
      noDemand: "Geen afstand of hoogtemeters ingevuld",
      sport: "Sport",
      sportFor: (race) => `Sport voor ${race}`,
      eventDays: "Dagen",
      totalDistance: "Totale afstand (km)",
      totalElevation: "Totale hoogtemeters (m)",
      expectedFinish: "Verwachte eindtijd (uren, optioneel)",
      expectedFinishHelp:
        "Als je ongeveer weet hoe lang je hierover doet, is dat beter dan elke schatting die wij kunnen maken.",
      perDayTitle: "Details per dag (optioneel)",
      perDayHelp:
        "Vul elke dag in, dan kunnen we zeggen hoe lang je langste trainingsrit moet zijn. Zonder gaan we ervan uit dat elke dag gemiddeld is.",
      day: (n) => `Dag ${n}`,
      dayDistance: (prefix, n) => `${prefix}Dag ${n} afstand in km`,
      dayElevation: (prefix, n) => `${prefix}Dag ${n} hoogtemeters in m`,
      editPrefix: (race) => `${race} bewerken: `,
      saveFailed: "Die wedstrijd opslaan is niet gelukt. Probeer het opnieuw.",
      pastDate: "De wedstrijddatum moet vandaag of later zijn.",
      demandForm: (race) => `Wat ${race} vraagt`,
      goal: "Doel",
      goalFor: (race) => `Doel voor ${race}`,
      goalPlaceholder: "Wanneer is dit een goede dag?",
      saving: "Opslaan…",
      save: "Opslaan",
      cancel: "Annuleren",
      empty:
        "Nog geen wedstrijden. Voeg er een toe, dan kan het plan ernaartoe afbouwen.",
      statusFor: (race) => `Status van ${race}`,
      editDemand: (race) => `Bewerk wat ${race} vraagt`,
      delete: (race) => `${race} verwijderen`,
      deleteConfirm: (race) =>
        `${race} verwijderen? Dit kan niet ongedaan worden gemaakt.`,
      confidence: (level) => `(zekerheid: ${level})`,
      racePacing: "Wedstrijdtempo:",
      addToggle: "+ Wedstrijd toevoegen",
      namePlaceholder: "Naam van de wedstrijd",
      typePlaceholder: "Type (bijv. marathon)",
      priority: "Prioriteit",
      priorityA: "A — seizoensdoel",
      priorityB: "B — voorbereiding",
      priorityC: "C — trainingswedstrijd",
      goalNotePlaceholder: "Doel (optioneel)",
      adding: "Toevoegen…",
      add: "Wedstrijd toevoegen",
    },
    phases: {
      base: "Basis",
      build: "Opbouw",
      peak: "Piek",
      taper: "Afbouw",
      recovery: "Herstel",
    },
    planReview: {
      stale:
        "Dit voorstel is niet meer actueel. Vraag je coach om een nieuw voorstel.",
      failed:
        "Dat is niet gelukt en er is niets veranderd. Probeer het zo nog eens.",
      sportChanged:
        "De wedstrijd waar dit plan naartoe werkt heeft inmiddels een andere sport, dus dit plan past er niet meer bij. Vraag je coach om een nieuw plan.",
      title: (sport, race) => `${sport}-plan voor ${race}`,
      summary: (weeks, start, race) =>
        `${weeks} weken · start ${start} · wedstrijd ${race}`,
      label: "Planvoorstel",
      firstRace: "Eerste wedstrijd",
      recoveryBetween: "Herstel tussen wedstrijden",
      weeks: (list) => `week ${list}`,
      total: "Totaal",
      week: (n, phase) => `Week ${n} · ${phase}`,
      load: (load, hours) => `belasting ${load} · ${hours} u`,
      daysPerWeek: "Dagen per week",
      hoursPerWeek: "Uren per week",
      rebuilding: "Opnieuw opbouwen…",
      rebuild: "Opnieuw opbouwen",
      starting: "Starten…",
      start: "Start dit plan",
    },
    picker: {
      purposes: {
        recovery: "Herstel",
        aerobic_base: "Duur",
        long: "Lang",
        threshold: "Drempel",
        vo2max: "VO₂max",
      },
      ftpNote:
        "Doelen staan in % van FTP. Vul je FTP in bij Instellingen om ze in watt te zien.",
      filterPurpose: "Filter op doel",
      allPurposes: "Alle doelen",
      filterFamily: "Filter op vorm",
      allShapes: "Alle vormen",
      longest: "Langste training",
      anyLength: "Elke lengte",
      upTo: (mins) => `Tot ${mins} min`,
      count: (shown, total) => `${shown} van ${total} trainingen`,
      recommended: "Aanbevolen voor vandaag",
      length: (min, max) => `Lengte (${min}–${max} min)`,
      adding: "Toevoegen…",
      add: "Toevoegen aan deze dag",
      none: "Geen trainingen die bij deze filters passen.",
    },
    fitness: {
      fitness: "Fitheid",
      fatigue: "Vermoeidheid",
      form: "Vorm",
      levelOver28d: "gelijk over 28 d",
      changeIn28d: (delta) =>
        `${delta > 0 ? "▲ +" : "▼ −"}${Math.abs(delta)} in 28 d`,
      load7d: (load) => `belasting 7 d ${load}`,
      fresh: "fris",
      deepFatigue: "diep vermoeid",
      neutralZone: "neutrale zone",
      maxPower: "Max. vermogen",
      ramp: "Opbouw",
      ramping: "Opbouwen ↑",
      tapering: "Afbouwen ↓",
      steady: "Stabiel",
      noLoadData: "Nog geen gegevens over trainingsbelasting.",
      connectSource:
        "Koppel een trainingsbron in Instellingen om een beeld van je fitheid op te bouwen.",
      pmcChart: "Grafiek van fitheid, vermoeidheid en vorm door de tijd",
      weeklyLoad: "Weekbelasting",
      lastWeeks: (n) => `Laatste ${n} weken`,
      weeklyLoadChart: (n) =>
        `Trainingsbelasting per week over de laatste ${n} weken`,
      season: {
        title: "Seizoensvoortgang",
        empty:
          "Nog geen weekoverzicht. Maak een week van je plan aan om doel en werkelijkheid te volgen.",
        subtitle: "Doel en gedaan",
        latestTarget: "Laatste doel",
        latestActual: "Laatst gedaan",
        adherence: "Plan gevolgd",
        chart: "Seizoensgrafiek met per week het doel en de gedane belasting",
        targetTitle: (week, load) => `Doel ${week}: ${load ?? "onbekend"}`,
        actualTitle: (week, load) => `Gedaan ${week}: ${load}`,
        sessions: (n) => (n === 1 ? "1 training" : `${n} trainingen`),
        upcoming: "De laatste week moet nog beginnen.",
        inProgress: "De laatste week is bezig.",
        complete: "De laatste week is afgerond.",
        targetNote:
          "Het doel blijft onbekend als die week geen geldig doel heeft.",
      },
    },
    history: {
      logActivity: "Activiteit loggen",
      scopeToday: "Vandaag",
      scopeWeek: "7 dagen",
      load: "belasting",
      sessions: "trainingen",
      views: { today: "Vandaag", week: "Week", month: "Maand" },
      filterBySport: "Filter op sport",
      all: "Alles",
      empty: (sport, view, month) => {
        const when =
          view === "today"
            ? "vandaag"
            : view === "week"
              ? "in 7 dagen"
              : `in ${month.toLowerCase()}`;
        return sport
          ? `Geen ${sport}-activiteiten ${when}.`
          : `Geen activiteiten ${when}.`;
      },
    },
  },
};
