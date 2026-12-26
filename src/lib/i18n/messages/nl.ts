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
        subtitle: "Weekdoel tegenover gedaan",
        latestTarget: "Laatste doel",
        latestActual: "Laatst gedaan",
        adherence: "Plan gevolgd dit seizoen",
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
