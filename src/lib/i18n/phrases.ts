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

  // What a server action answers after a form is sent (src/app/**/actions.ts).
  "AI coach settings removed.": "Instellingen van de AI-coach verwijderd.",
  "AI coach settings saved.": "Instellingen van de AI-coach opgeslagen.",
  "Added to your week.": "Toegevoegd aan je week.",
  "Anthropic API key is required.":
    "Een API-sleutel van Anthropic is verplicht.",
  "Apple Health disabled. Synced data is kept.":
    "Apple Health is uitgeschakeld. Gesynchroniseerde gegevens blijven bewaard.",
  "Apple Health enabled. Paste this URL into Health Auto Export.":
    "Apple Health is ingeschakeld. Plak deze URL in Health Auto Export.",
  "At least one scope is required.": "Kies minstens één bereik.",
  "Backfill queued. It runs in the background and can take several minutes.":
    "Aanvulling staat in de wachtrij. Die loopt op de achtergrond en kan enkele minuten duren.",
  "Both model fields are required.": "Beide modelvelden zijn verplicht.",
  "Choose a Health Auto Export JSON file.":
    "Kies een JSON-bestand van Health Auto Export.",
  "Coach settings saved.": "Coachinstellingen opgeslagen.",
  "Configure the AI coach first.": "Stel eerst de AI-coach in.",
  "Could not reach Oura. Try again.":
    "Oura is niet bereikbaar. Probeer het opnieuw.",
  "Could not update memory (max 280 chars).":
    "De herinnering is niet bijgewerkt (max. 280 tekens).",
  "FTP must be between 50 and 600 watts.":
    "FTP moet tussen 50 en 600 watt liggen.",
  "File too large (max 25 MB).": "Het bestand is te groot (max. 25 MB).",
  "Indoor FTP must be between 50 and 600 watts.":
    "FTP binnen moet tussen 50 en 600 watt liggen.",
  "Invalid language.": "Ongeldige taal.",
  "Invalid personality.": "Ongeldige persoonlijkheid.",
  "Invalid provider type.": "Ongeldig type aanbieder.",
  "Label is required.": "Een label is verplicht.",
  "Max HR must be between 100 and 230 bpm.":
    "Max. hartslag moet tussen 100 en 230 bpm liggen.",
  "Memory deleted.": "Herinnering verwijderd.",
  "Memory not found.": "Herinnering niet gevonden.",
  "Memory updated.": "Herinnering bijgewerkt.",
  "No recognized health metrics found in that file.":
    "In dat bestand staan geen herkende gezondheidsgegevens.",
  "Oura disconnected. Synced data is kept.":
    "Oura is ontkoppeld. Gesynchroniseerde gegevens blijven bewaard.",
  "Oura rejected that token.": "Oura heeft dat token geweigerd.",
  "Paste your Oura personal access token.":
    "Plak je persoonlijke toegangstoken van Oura.",
  "Pick at least one event.": "Kies minstens één gebeurtenis.",
  "Removed.": "Verwijderd.",
  "Session not found.": "Sessie niet gevonden.",
  "Session revoked.": "Sessie ingetrokken.",
  "Signed out of all other devices.": "Uitgelogd op alle andere apparaten.",
  "Sleep target must be between 4 and 12 hours.":
    "Het slaapdoel moet tussen 4 en 12 uur liggen.",
  "Strava disconnected. Synced data is kept.":
    "Strava is ontkoppeld. Gesynchroniseerde gegevens blijven bewaard.",
  "That doesn't look like a valid URL.": "Dat is geen geldige URL.",
  "That file isn't valid JSON.": "Dat bestand is geen geldige JSON.",
  "That length is not a number of minutes.": "Die duur is geen aantal minuten.",
  "That session could not be identified.": "Die sessie is niet gevonden.",
  "That workout could not be identified.": "Die workout is niet gevonden.",
  "Threshold pace must be between 150 and 600 seconds per km.":
    "Drempeltempo moet tussen 150 en 600 seconden per km liggen.",
  "Token created. Copy it now — it won't be shown again.":
    "Token gemaakt. Kopieer het nu, het wordt niet opnieuw getoond.",
  "Token not found.": "Token niet gevonden.",
  "Token revoked.": "Token ingetrokken.",
  "URL is required.": "Een URL is verplicht.",
  "URL must be http:// or https://.":
    "De URL moet beginnen met http:// of https://.",
  "Wake time must look like 07:00.": "Schrijf de wektijd als 07:00.",
  "Webhook created. Copy the secret now — it won't be shown again.":
    "Webhook gemaakt. Kopieer het geheim nu, het wordt niet opnieuw getoond.",
  "Webhook not found.": "Webhook niet gevonden.",
  "Webhook revoked.": "Webhook ingetrokken.",
  "Whoop disconnected. Synced data is kept.":
    "Whoop is ontkoppeld. Gesynchroniseerde gegevens blijven bewaard.",
  "Withings disconnected. Synced data is kept.":
    "Withings is ontkoppeld. Gesynchroniseerde gegevens blijven bewaard.",
  "A backfill is already queued or running.":
    "Er staat al een aanvulling in de wachtrij of er loopt er een.",
  "Account created — signing you in…": "Account gemaakt. Je wordt ingelogd…",
  "Activity logged!": "Activiteit opgeslagen!",
  "Blood pressure saved.": "Bloeddruk opgeslagen.",
  "Connect intervals.icu first.": "Koppel eerst intervals.icu.",
  "Could not reach intervals.icu. Try again.":
    "intervals.icu is niet bereikbaar. Probeer het opnieuw.",
  "Enter a plausible reading (e.g. 118 / 76).":
    "Vul een aannemelijke meting in (bijv. 118 / 76).",
  "Enter a realistic birth year.": "Vul een realistisch geboortejaar in.",
  "Failed to save activity.": "De activiteit is niet opgeslagen.",
  "File too large (max 15 MB).": "Het bestand is te groot (max. 15 MB).",
  "File too large (max 5 MB).": "Het bestand is te groot (max. 5 MB).",
  "Fill in at least one field.": "Vul minstens één veld in.",
  "Invite revoked.": "Uitnodiging ingetrokken.",
  "Job reset — picked up by the next scheduler tick.":
    "Taak teruggezet. De planner pakt hem bij de volgende ronde op.",
  "Next week updated around your availability.":
    "Volgende week is aangepast aan je beschikbaarheid.",
  "No biomarkers found. Try pasting the values as text.":
    "Geen biomarkers gevonden. Plak de waarden als tekst.",
  "No file selected.": "Geen bestand gekozen.",
  "No intervals.icu connection to configure.":
    "Er is geen koppeling met intervals.icu om in te stellen.",
  "No valid rows found.": "Geen geldige rijen gevonden.",
  "Nothing to save.": "Niets om op te slaan.",
  "Paste lab text or choose a file.": "Plak labtekst of kies een bestand.",
  "Paste your intervals.icu API key first.":
    "Plak eerst je API-sleutel van intervals.icu.",
  "Pick a valid date.": "Kies een geldige datum.",
  "Pick a valid measurement date.": "Kies een geldige meetdatum.",
  "Some of that week didn't come through. Nothing was changed.":
    "Een deel van die week is niet aangekomen. Er is niets gewijzigd.",
  "Sync requested — picked up by the next scheduler tick.":
    "Synchronisatie aangevraagd. De planner pakt hem bij de volgende ronde op.",
  "That doesn't look like a Monday. Nothing was changed.":
    "Dat is geen maandag. Er is niets gewijzigd.",
  "That week has already passed. Nothing was changed.":
    "Die week is al voorbij. Er is niets gewijzigd.",
  "Unsupported sync interval.":
    "Dit synchronisatie-interval wordt niet ondersteund.",
  "intervals.icu disconnected. Synced data is kept.":
    "intervals.icu is ontkoppeld. Gesynchroniseerde gegevens blijven bewaard.",
  "intervals.icu rejected that API key.":
    "intervals.icu heeft die API-sleutel geweigerd.",
  "Estimated from recent sessions, not measured.":
    "Geschat uit recente trainingen, niet gemeten.",
  "Uses your indoor FTP — outdoor effort may differ.":
    "Gebruikt je indoor-FTP — buiten kan de inspanning anders zijn.",
  "Past 8 h the sustainable-effort figure is a reading of an older band, not a published measurement — treat this as a starting point and adjust by feel.":
    "Boven de 8 uur is het cijfer voor vol te houden inspanning afgeleid uit een oudere bandbreedte, niet uit een gepubliceerde meting — zie het als startpunt en stuur bij op gevoel.",
  "Assumes an even effort at the pace Riegel's endurance model predicts for this distance from your threshold pace, with climbing priced as extra flat distance.":
    "Gaat uit van een gelijkmatige inspanning op het tempo dat het duurmodel van Riegel voor deze afstand voorspelt uit je drempeltempo, met klimmen meegerekend als extra vlakke afstand.",
  "Assumes a steady effort at a share of your FTP that falls as the event gets longer, on a course averaged from its total distance and climbing.":
    "Gaat uit van een gelijkmatige inspanning op een deel van je FTP dat daalt naarmate het evenement langer duurt, op een parcours gemiddeld uit de totale afstand en hoogtemeters.",
  "No FTP yet — set one in Settings, or add your expected finish time to this race.":
    "Nog geen FTP — stel er een in bij Instellingen, of voeg je verwachte eindtijd toe aan deze wedstrijd.",
  "No threshold pace and not enough recent runs to derive one — set a threshold pace in Settings, or add your expected finish time to this race.":
    "Geen drempeltempo en te weinig recente looptrainingen om er een af te leiden — stel een drempeltempo in bij Instellingen, of voeg je verwachte eindtijd toe aan deze wedstrijd.",
  "No recent swims to price the swim leg from — add your expected finish time to this race.":
    "Geen recente zwemtrainingen om het zwemonderdeel uit te berekenen — voeg je verwachte eindtijd toe aan deze wedstrijd.",
  "Unrecognised triathlon format, so the leg distances are unknown — add your expected finish time to this race.":
    "Onbekend triatlonformaat, dus de afstanden per onderdeel zijn onbekend — voeg je verwachte eindtijd toe aan deze wedstrijd.",
  "No distance on this race yet — add one, or add your expected finish time.":
    "Deze wedstrijd heeft nog geen afstand — voeg die toe, of voeg je verwachte eindtijd toe.",
  "Modelled from your FTP and the course profile.":
    "Gemodelleerd uit je FTP en het parcoursprofiel.",
  "Modelled from your threshold pace and the course profile.":
    "Gemodelleerd uit je drempeltempo en het parcoursprofiel.",
  "Modelled from your own thresholds and the standard distances.":
    "Gemodelleerd uit je eigen drempelwaarden en de standaardafstanden.",
  "Estimated from your synced FTP — set one in Settings for a sharper figure.":
    "Geschat uit je gesynchroniseerde FTP — stel er zelf een in bij Instellingen voor een scherper cijfer.",
  "Estimated from your recent runs — set a threshold pace in Settings for a sharper figure.":
    "Geschat uit je recente looptrainingen — stel een drempeltempo in bij Instellingen voor een scherper cijfer.",
  "Estimated partly from your recent sessions. Setting your FTP and threshold pace in Settings sharpens the bike and run legs; the swim is always paced from your recent swims.":
    "Deels geschat uit je recente trainingen. Met een FTP en drempeltempo in Instellingen worden het fiets- en looponderdeel scherper; het zwemmen volgt altijd uit je recente zwemtrainingen.",
  "Modelled from your indoor FTP — outdoor effort may differ. Set an outdoor FTP in Settings for a sharper figure.":
    "Gemodelleerd uit je indoor-FTP — buiten kan de inspanning anders zijn. Stel een buiten-FTP in bij Instellingen voor een scherper cijfer.",
  "Modelled partly from your indoor FTP — outdoor effort may differ. Set an outdoor FTP in Settings for a sharper figure.":
    "Deels gemodelleerd uit je indoor-FTP — buiten kan de inspanning anders zijn. Stel een buiten-FTP in bij Instellingen voor een scherper cijfer.",
  "Your expected finish time.": "Je verwachte eindtijd.",
  "Multi-sport estimates are downgraded because swim, bike, and run anchors interact.":
    "Schattingen voor meerdere sporten krijgen een lagere zekerheid omdat de ankers voor zwemmen, fietsen en lopen elkaar beïnvloeden.",
  "Hard session": "Zware sessie",
  "Double day": "Dubbele dag",
  "Rest day": "Rustdag",
  "Morning training": "Ochtendtraining",
  "Late training": "Late training",
  "debrief pending": "nabespreking open",
  "rest day": "rustdag",
  "double day": "dubbele dag",
  "hard day": "zware dag",
  "late session": "late sessie",
  "sleep debt": "slaaptekort",
  Morning: "Ochtend",
  Midday: "Middag",
  Evening: "Avond",
};

/** Whether the Dutch table has a line for this English phrase. */
/**
 * Server-action answers that carry a figure. The action writes the English
 * sentence; each pattern here reads the figures back out of it.
 */
const NL_PATTERNS: readonly [RegExp, (m: RegExpExecArray) => string][] = [
  [
    /^Saved (\d{4}-\d{2}-\d{2})\. Readiness recomputed\.$/,
    (m) => `${m[1]} opgeslagen. Readiness is opnieuw berekend.`,
  ],
  [/^Saved (\d+) biomarkers\.$/, (m) => `${m[1]} biomarkers opgeslagen.`],
  [
    /^Imported (\d+) of (\d+) activities\.$/,
    (m) => `${m[1]} van ${m[2]} activiteiten geïmporteerd.`,
  ],
  [
    /^Imported (\d+) of (\d+) wellness entries\.$/,
    (m) => `${m[1]} van ${m[2]} wellnessregels geïmporteerd.`,
  ],
  [
    /^Invite created — expires (\d{4}-\d{2}-\d{2})\.$/,
    (m) => `Uitnodiging gemaakt. Verloopt op ${m[1]}.`,
  ],
  [
    /^Synced (\d+) wellness days and (\d+) activities \((.+) → (.+)\)\.$/,
    (m) =>
      `${m[1]} wellnessdagen en ${m[2]} activiteiten gesynchroniseerd (${m[3]} → ${m[4]}).`,
  ],
  [
    /^Connected as (.+)\. Synced (\d+) wellness days and (\d+) activities\.$/,
    (m) =>
      `Gekoppeld als ${m[1]}. ${m[2]} wellnessdagen en ${m[3]} activiteiten gesynchroniseerd.`,
  ],
  [
    /^Connected as (.+), but the first sync failed — use "Sync now" to retry\.$/,
    (m) =>
      `Gekoppeld als ${m[1]}, maar de eerste synchronisatie is mislukt. Probeer het opnieuw met "Nu synchroniseren".`,
  ],
];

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
  for (const [pattern, dutch] of NL_PATTERNS) {
    const match = pattern.exec(text);
    if (match) return dutch(match);
  }
  if (text.includes(", ")) {
    return text
      .split(", ")
      .map((part) => (hasPhrase(part) ? NL[part] : part))
      .join(", ");
  }
  return text;
}

/**
 * A figure's explanation in the athlete's language. The engine builds one
 * from whole sentences joined by a space, so each known sentence is replaced
 * where it stands and anything else is left as written.
 */
export function phraseSentences(
  text: string,
  sentences: readonly string[],
  locale: Locale = DEFAULT_LOCALE
): string {
  if (locale !== "nl") return text;
  if (hasPhrase(text)) return NL[text];
  return [...sentences]
    .sort((a, b) => b.length - a.length)
    .reduce(
      (out, sentence) =>
        hasPhrase(sentence) ? out.replace(sentence, NL[sentence]) : out,
      text
    );
}
