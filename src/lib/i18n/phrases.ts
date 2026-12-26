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

  // Plan review: what the preview warns about (WARNING_TEXT in plan-preview.ts).
  "No fitness history found, so this plan starts from an assumed CTL of 30 rather than a measured one.":
    "Er is geen fitnessgeschiedenis gevonden. Dit plan begint daarom bij een aangenomen CTL van 30 in plaats van een gemeten waarde.",
  "Weekly hours come from the figure you typed, not from your race and training history — one of those was missing.":
    "De uren per week komen uit het getal dat je invulde, niet uit je wedstrijd- en trainingsgeschiedenis. Een van die twee ontbrak.",
  "Your standard week offers less time than this plan wants; the weekly target is capped by what you have available.":
    "Je standaardweek biedt minder tijd dan dit plan vraagt. Het weekdoel is begrensd op de tijd die je hebt.",
  "There is little margin between now and race day for the volume this event asks for.":
    "Er is weinig ruimte tussen nu en de wedstrijddag voor het volume dat dit evenement vraagt.",
  "On your current volume there is not enough time before race day to prepare for this event.":
    "Met je huidige volume is er niet genoeg tijd tot de wedstrijddag om je op dit evenement voor te bereiden.",
  "Confirming this plan will also create the race on your calendar.":
    "Als je dit plan bevestigt, komt de wedstrijd ook in je kalender te staan.",
  "You have no standard week yet; confirming will create one from the hours above.":
    "Je hebt nog geen standaardweek. Bij bevestigen wordt er een gemaakt op basis van de uren hierboven.",
  "There are fewer than four weeks until race day, so this is a shortened plan rather than a full progression.":
    "Het is minder dan vier weken tot de wedstrijddag. Dit is daarom een ingekort plan en geen volledige opbouw.",
  "Your two A-races are close enough together that every week between them is either recovery or taper — there is no room to rebuild. The plan still covers both.":
    "Je twee A-wedstrijden liggen zo dicht bij elkaar dat elke week ertussen herstel of taper is. Er is geen ruimte om opnieuw op te bouwen. Het plan dekt ze wel allebei.",

  // Plan review: why a plan cannot be built (REFUSAL_TEXT in plan-preview.ts).
  "That race type does not name a sport, so there is nothing to build. Pick a race from your calendar, or use a race type this app plans for.":
    "Dit type wedstrijd hoort bij geen sport, dus er valt niets op te bouwen. Kies een wedstrijd uit je kalender of een type waarvoor deze app plant.",
  "That race is not on your calendar any more.":
    "Die wedstrijd staat niet meer in je kalender.",
  "Race day is more than 52 weeks away — check the date, or plan a nearer event first.":
    "De wedstrijddag is meer dan 52 weken weg. Controleer de datum of plan eerst een evenement dat dichterbij ligt.",
  "This plan targets at most two A-races. Pick the two that matter and make the others B or C.":
    "Dit plan richt zich op hooguit twee A-wedstrijden. Kies de twee die tellen en maak van de andere een B of C.",
  "Both target races must be A-priority and still upcoming. Change the second race's priority, or pick a different one.":
    "Beide doelwedstrijden moeten prioriteit A hebben en nog komen. Pas de prioriteit van de tweede wedstrijd aan of kies een andere.",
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
