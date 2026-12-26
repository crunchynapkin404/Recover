import { DEFAULT_LOCALE, type Locale } from "./locale";

/**
 * Dutch for the short English phrases the engine hands the interface.
 *
 * The engine says what a figure is missing in plain English ("your FTP",
 * "training-load history") and the same sentence also goes to the coach and
 * the MCP tools, which stay English. Rather than thread a language through
 * every calculation, the interface looks the phrase up here at the moment it
 * is shown. A phrase that is not in the table is shown as the engine wrote
 * it, so nothing ever goes blank.
 *
 * tests/phrases-guard.test.ts reads the engine's source and fails when a
 * phrase is added or reworded without a Dutch line here.
 */
const NL: Record<string, string> = {
  // What a figure needs — shown after "Nodig:".
  "HRV, resting heart rate, and weight readings":
    "metingen van HRV, rusthartslag en gewicht",
  "a materialized week or block target": "een week- of blokdoel",
  "a race date to count back from":
    "een wedstrijddatum om vanaf terug te tellen",
  "a readiness score today": "een readiness-score voor vandaag",
  "a resting-heart-rate reading": "een meting van je rusthartslag",
  "a session on this day before it can tell you how to fuel it":
    "een sessie op deze dag, anders is er geen voedingsadvies te geven",
  "a sleep reading": "een slaapmeting",
  "a tracked race with computable demand":
    "een gevolgde wedstrijd waarvan de eis te berekenen is",
  "an HRV or resting-heart-rate reading for today":
    "een meting van HRV of rusthartslag voor vandaag",
  "an HRV reading": "een HRV-meting",
  "an active training plan": "een actief trainingsplan",
  "average power for the race": "het gemiddelde vermogen van de wedstrijd",
  "measured training history": "gemeten trainingsgeschiedenis",
  "more training history to project form":
    "meer trainingsgeschiedenis om je vorm te voorspellen",
  "some training data before the coach has anything to talk about":
    "wat trainingsgegevens, anders heeft de coach niets om over te praten",
  "the activity for this day, once it has synced":
    "de activiteit van deze dag, zodra die is gesynchroniseerd",
  "the result's distance and time": "de afstand en tijd van de uitslag",
  "this race's distance": "de afstand van deze wedstrijd",
  "this race's result activity":
    "de activiteit met de uitslag van deze wedstrijd",
  "this week's load target": "het belastingsdoel van deze week",
  "training-load history": "geschiedenis van je trainingsbelasting",
  "wellness data before it can plan your week":
    "wellnessgegevens, anders kan je week niet worden gepland",
  "your FTP": "je FTP",
  "your threshold pace": "je drempeltempo",

  // Inputs the biological-age estimate can be missing.
  "Birth year": "geboortejaar",
  "Resting HR": "rusthartslag",
  "Sleep consistency": "slaapregelmaat",
  "Body fat": "vetpercentage",

  // Why a figure does not apply.
  "Not supported for this sport yet.": "Nog niet beschikbaar voor deze sport.",
  "There was nothing planned for this day, so there is no plan to have followed.":
    "Er stond niets gepland voor deze dag, dus er is geen plan om te volgen.",
  "This day's share of the week's target rounds to nothing, so a percentage of it would not mean anything.":
    "Het aandeel van deze dag in het weekdoel is afgerond nul, dus een percentage daarvan zegt niets.",
  "still inside normal variation": "nog binnen de normale variatie",
  "Triathlon pacing is not supported yet. How hard you ride determines what is left for the run, and that link is not modelled — a bike target worked out as if no run followed would be worse than no target at all.":
    "Tempo-advies voor triatlon is er nog niet. Hoe hard je fietst bepaalt wat er overblijft voor het lopen, en dat verband zit niet in het model. Een fietsdoel alsof er geen loop volgt zou slechter zijn dan geen doel.",
  "This event runs over more than one day, and the distance recorded is the total across all of them — a single sustainable effort for that total would not describe any of the days.":
    "Dit evenement duurt meer dan één dag en de vastgelegde afstand is het totaal. Eén volhoudbare inspanning voor dat totaal zou geen enkele dag beschrijven.",
  "The result for this race is a Strava activity, and its numbers are excluded from AI analysis under Strava's API agreement — so it can be linked to the race, but not scored against the pacing target.":
    "De uitslag van deze wedstrijd is een Strava-activiteit. Volgens de voorwaarden van de Strava API blijven die cijfers buiten AI-analyse. De activiteit kan dus wel aan de wedstrijd worden gekoppeld, maar niet tegen het tempodoel worden afgezet.",

  // Where an activity came from.
  "logged by hand": "zelf ingevuld",

  // Fix links.
  "Set it": "Instellen",
  "Plan it": "Plannen",
  "Connect a device or log manually": "Koppel een apparaat of vul zelf in",
};

/** Whether the Dutch table has a line for this English phrase. */
export function hasPhrase(text: string): boolean {
  return Object.hasOwn(NL, text);
}

/**
 * An engine phrase in the athlete's language, or as written when there is no
 * translation. A comma-separated list ("HRV, Birth year") is translated item
 * by item when the whole is not a phrase of its own.
 */
export function phrase(text: string, locale: Locale = DEFAULT_LOCALE): string {
  if (locale !== "nl") return text;
  if (hasPhrase(text)) return NL[text];
  if (text.includes(", ")) {
    return text
      .split(", ")
      .map((part) => (hasPhrase(part) ? NL[part] : part))
      .join(", ");
  }
  return text;
}
