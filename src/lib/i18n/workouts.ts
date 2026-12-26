import { DEFAULT_LOCALE, type Locale } from "./locale";

/**
 * Dutch for the workout library (`src/lib/interval/library.ts`).
 *
 * The library stays English: its names are stored on planned workouts and
 * read by the coach and MCP clients. These two functions translate where a
 * name or its one-line reason is shown, and fall back to the English text,
 * so a workout added to the library without a line here still renders.
 * `src/lib/i18n/workouts.test.ts` fails when one is missing.
 *
 * A name is built from parts ("Long Ride with Tempo, Extended Long",
 * "Threshold Ladder 3-5-3"), so it is translated part by part: each
 * comma-separated part, with any trailing figures kept as they are.
 */
const NAME_PARTS: Record<string, string> = {
  "Recovery Spin": "Herstelrit",
  "Long Easy Spin": "Lange rustige rit",
  "Recovery with Cadence": "Herstel met cadans",
  "Long Recovery with Cadence": "Lang herstel met cadans",
  "Short Endurance": "Korte duurrit",
  Endurance: "Duurrit",
  "Long Endurance": "Lange duurrit",
  "Endurance with Tempo": "Duurrit met tempo",
  "Short Long Ride": "Korte lange rit",
  "Long Ride": "Lange rit",
  "Long Ride with Surges": "Lange rit met versnellingen",
  "Short Long Ride with Surges": "Korte lange rit met versnellingen",
  Threshold: "Drempel",
  "Sweet Spot": "Sweet spot",
  "Over-Under": "Over-under",
  "VO₂max": "VO₂max",
  "Recovery with Single-Leg Drills": "Herstel met eenbenig trappen",
  "Long Recovery with Single-Leg Drills": "Lang herstel met eenbenig trappen",
  Openers: "Openers",
  "Long Openers": "Lange openers",
  "Progressive Endurance": "Oplopende duurrit",
  "Short Endurance with Torque": "Korte duurrit op kracht",
  "Endurance with Torque": "Duurrit op kracht",
  "Long Endurance with Torque": "Lange duurrit op kracht",
  "Long Ride with Tempo": "Lange rit met tempo",
  "Threshold Ladder": "Drempelladder",
  "Threshold Floats": "Drempel met tempoherstel",
  "VO₂max Ramps": "VO₂max oplopend",
  Extended: "verlengd",
  Long: "lang",
  "Extended Long": "extra lang",
  Longest: "langst",
  "Long Build": "lange opbouw",
  "Short Build": "korte opbouw",
  "High Cadence": "hoge cadans",
  "Efforts at the End": "inspanningen aan het eind",
  "Three Sets": "drie sets",
  "Four Sets": "vier sets",
  "Five Sets": "vijf sets",
  "Six Sets": "zes sets",
  "Seven Sets": "zeven sets",
  "Eight Sets": "acht sets",
};

const WHY: Record<string, string> = {
  "Turn the legs over; nothing more.": "Laat de benen draaien, meer niet.",
  "A longer easy ride when the plan wants volume without stress.":
    "Een langere rustige rit voor als het plan volume wil zonder belasting.",
  "Easy effort at high cadence — neuromuscular work without load.":
    "Rustige inspanning op hoge cadans: werk voor de aansturing, zonder belasting.",
  "As the short version, stretched.": "Zoals de korte versie, maar langer.",
  "Steady aerobic riding — the plan's default session.":
    "Gelijkmatig aeroob rijden: de standaardsessie van het plan.",
  "Steady aerobic riding.": "Gelijkmatig aeroob rijden.",
  "Steady aerobic riding at length.": "Gelijkmatig aeroob rijden, wat langer.",
  "The upper end of an endurance day.": "De bovenkant van een duurdag.",
  "Aerobic volume with two tempo blocks for shape.":
    "Aeroob volume met twee tempoblokken voor de vorm.",
  "As above, longer.": "Zoals hierboven, maar langer.",
  "The shortest ride the plan still calls long.":
    "De kortste rit die het plan nog lang noemt.",
  "Steady aerobic hours.": "Gelijkmatige aerobe uren.",
  "The long end of a long ride.": "De lange kant van een lange rit.",
  "Steady hours with short efforts late, on already-tired legs.":
    "Gelijkmatige uren met laat korte inspanningen, op al vermoeide benen.",
  "Three short blocks at threshold — the shortest session that still delivers the stimulus.":
    "Drie korte blokken op drempel: de kortste sessie die de prikkel nog geeft.",
  "Three blocks at threshold.": "Drie blokken op drempel.",
  "Three short sweet-spot blocks — less sharp than threshold, easier to repeat.":
    "Drie korte sweet-spotblokken: minder scherp dan drempel, makkelijker te herhalen.",
  "The same main set behind a longer build.":
    "Dezelfde hoofdset na een langere opbouw.",
  "Two longer sweet-spot blocks.": "Twee langere sweet-spotblokken.",
  "Four blocks at threshold — the classic mid-length session.":
    "Vier blokken op drempel: de klassieke middellange sessie.",
  "Alternating either side of threshold — clearing lactate while still working.":
    "Afwisselend net boven en net onder drempel: lactaat afvoeren terwijl je doorwerkt.",
  "Three long sweet-spot blocks — the upper end of a threshold day.":
    "Drie lange sweet-spotblokken: de bovenkant van een drempeldag.",
  "Six short, sharp efforts — the shortest VO₂max session worth doing.":
    "Zes korte, felle inspanningen: de kortste VO₂max-sessie die de moeite waard is.",
  "Five three-minute efforts with equal recovery.":
    "Vijf inspanningen van drie minuten met even lang herstel.",
  "Thirty on, thirty off — accumulates time near VO₂max at lower perceived cost.":
    "Dertig aan, dertig uit: bouwt tijd op bij VO₂max terwijl het lichter aanvoelt.",
  "Five four-minute efforts — the session most plans mean by VO₂max.":
    "Vijf inspanningen van vier minuten: de sessie die de meeste plannen met VO₂max bedoelen.",
  "Four five-minute efforts — longer and a little lower than 5×4.":
    "Vier inspanningen van vijf minuten: langer en iets lager dan 5×4.",
  "Eight three-minute efforts.": "Acht inspanningen van drie minuten.",
  "Twelve three-minute efforts — the upper end of a VO₂max day.":
    "Twaalf inspanningen van drie minuten: de bovenkant van een VO₂max-dag.",
  "Steady aerobic riding held at a deliberately high cadence.":
    "Gelijkmatig aeroob rijden op een bewust hoge cadans.",
  "As the short version, at a normal endurance length.":
    "Zoals de korte versie, op een normale duurlengte.",
  "The upper end of an endurance day, at cadence.":
    "De bovenkant van een duurdag, op cadans.",
  "The shortest long ride that still finishes with efforts on tired legs.":
    "De kortste lange rit die nog eindigt met inspanningen op vermoeide benen.",
  "The same shape as the mid-length version, over fewer hours.":
    "Dezelfde vorm als de middellange versie, in minder uren.",
  "The shortest sweet-spot session worth clipping in for.":
    "De kortste sweet-spotsessie waarvoor je nog inklikt.",
  "Two mid-length sweet-spot blocks.": "Twee middellange sweet-spotblokken.",
  "Four shorter blocks at threshold.": "Vier kortere blokken op drempel.",
  "Four blocks at threshold, a notch longer than 4×8.":
    "Vier blokken op drempel, een tikje langer dan 4×8.",
  "Five long blocks at threshold — the upper end of the session.":
    "Vijf lange blokken op drempel: de bovenkant van de sessie.",
  "A fourth over-under block, for a longer threshold day.":
    "Een vierde over-underblok, voor een langere drempeldag.",
  "Three three-minute efforts — a short introduction to the session.":
    "Drie inspanningen van drie minuten: een korte kennismaking met de sessie.",
  "Four three-minute efforts with equal recovery.":
    "Vier inspanningen van drie minuten met even lang herstel.",
  "Forty on, twenty off — a harder cousin of the 30/30.":
    "Veertig aan, twintig uit: een zwaardere variant van de 30/30.",
  "Six five-minute efforts behind a long build — the longest VO₂max day.":
    "Zes inspanningen van vijf minuten na een lange opbouw: de langste VO₂max-dag.",
  "Easy riding with isolated-leg work — pedalling mechanics at no metabolic cost.":
    "Rustig rijden met eenbenig trappen: traptechniek zonder belasting.",
  "The same drills in front of a longer easy ride.":
    "Dezelfde oefeningen voor een langere rustige rit.",
  "Drills early, then an hour of easy riding.":
    "Eerst oefeningen, dan een uur rustig rijden.",
  "A few short efforts on an otherwise easy ride — the day-before-a-race primer.":
    "Een paar korte inspanningen in een verder rustige rit: de voorbereiding op de dag voor een wedstrijd.",
  "The same primers with more easy riding behind them.":
    "Dezelfde prikkels met meer rustig rijden erna.",
  "Primers early, then a long easy spin.":
    "Eerst prikkels, dan een lange rustige rit.",
  "Steady, then a stronger finish — the ride gets harder as it goes.":
    "Gelijkmatig, dan een sterker slot: de rit wordt zwaarder naarmate hij vordert.",
  "A longer steady portion before the same stronger finish.":
    "Een langer gelijkmatig deel voor hetzelfde sterkere slot.",
  "An hour that finishes at the top of the aerobic range.":
    "Een uur dat eindigt aan de bovenkant van het aerobe bereik.",
  "Two hours with the last half-hour lifted.":
    "Twee uur waarvan het laatste halfuur omhoog gaat.",
  "The longest progressive ride the plan will ask for.":
    "De langste oplopende rit die het plan zal vragen.",
  "Big-gear, low-cadence efforts inside an easy ride — force without intensity.":
    "Inspanningen op een zwaar verzet en lage cadans in een rustige rit: kracht zonder intensiteit.",
  "The same torque work with a real endurance ride behind it.":
    "Hetzelfde krachtwerk met een echte duurrit erna.",
  "Three longer torque blocks, then an hour steady.":
    "Drie langere krachtblokken, dan een uur gelijkmatig.",
  "Torque work early, then two hours of aerobic riding.":
    "Eerst krachtwerk, dan twee uur aeroob rijden.",
  "Steady riding, then a sustained tempo block in the second half.":
    "Gelijkmatig rijden, dan een lang tempoblok in de tweede helft.",
  "Two tempo blocks behind a longer endurance body.":
    "Twee tempoblokken na een langer duurdeel.",
  "An hour steady, then three tempo blocks.":
    "Een uur gelijkmatig, dan drie tempoblokken.",
  "Two hours of endurance before the tempo work starts.":
    "Twee uur duur voordat het tempowerk begint.",
  "The longest tempo-carrying ride the plan will ask for.":
    "De langste rit met tempo die het plan zal vragen.",
  "Hard efforts saved for the end, when the legs are already tired.":
    "Zware inspanningen bewaard voor het eind, als de benen al moe zijn.",
  "Three efforts after forty minutes of steady riding.":
    "Drie inspanningen na veertig minuten gelijkmatig rijden.",
  "Over an hour steady, then the efforts.":
    "Ruim een uur gelijkmatig, dan de inspanningen.",
  "Two hours in the legs before the first effort.":
    "Twee uur in de benen voor de eerste inspanning.",
  "The longest durability ride the plan will ask for.":
    "De langste rit voor duurzaamheid die het plan zal vragen.",
  "Blocks that grow then shrink — the hardest one sits in the middle.":
    "Blokken die langer en dan korter worden: de zwaarste zit in het midden.",
  "The same shape, a step longer at every rung.":
    "Dezelfde vorm, op elke trede een stap langer.",
  "Three rungs topping out at eight minutes.":
    "Drie treden met als top acht minuten.",
  "Five rungs up to eight minutes and back down.":
    "Vijf treden tot acht minuten en weer terug.",
  "Five rungs topping out at ten minutes.":
    "Vijf treden met als top tien minuten.",
  "Fifty-four minutes at threshold, arranged so the longest block comes when the legs are warmest.":
    "Vierenvijftig minuten op drempel, zo geordend dat het langste blok komt als de benen het warmst zijn.",
  "A long ladder for a big threshold day.":
    "Een lange ladder voor een grote drempeldag.",
  "The longest ladder — eighty-two minutes at threshold.":
    "De langste ladder: tweeëntachtig minuten op drempel.",
  "Eight minutes at threshold, then four at tempo rather than easy — the effort never fully drops.":
    "Acht minuten op drempel, dan vier op tempo in plaats van rustig: de inspanning zakt nooit helemaal weg.",
  "Three blocks with tempo floats between them.":
    "Drie blokken met tempoherstel ertussen.",
  "Four blocks — forty-eight minutes with no easy riding inside the set.":
    "Vier blokken: achtenveertig minuten zonder rustig rijden in de set.",
  "Five blocks of the same shape.": "Vijf blokken met dezelfde vorm.",
  "Six blocks — a large sub-threshold load.":
    "Zes blokken: een grote belasting net onder drempel.",
  "The longest float session the plan will ask for.":
    "De langste sessie met tempoherstel die het plan zal vragen.",
  "Ten short bursts a set — hard enough to matter, short enough to repeat.":
    "Tien korte versnellingen per set: zwaar genoeg om te tellen, kort genoeg om te herhalen.",
  "Three sets of the same bursts.": "Drie sets van dezelfde versnellingen.",
  "Forty bursts in four sets.": "Veertig versnellingen in vier sets.",
  "Five sets — a substantial micro-interval day.":
    "Vijf sets: een stevige dag met micro-intervallen.",
  "Six sets of bursts.": "Zes sets versnellingen.",
  "Seven sets behind a long build.": "Zeven sets na een lange opbouw.",
  "The longest micro-interval session the plan will ask for.":
    "De langste sessie met micro-intervallen die het plan zal vragen.",
  "Three-minute reps that get harder each minute — the last one is the point.":
    "Herhalingen van drie minuten die elke minuut zwaarder worden: om de laatste gaat het.",
  "Five ramped reps.": "Vijf oplopende herhalingen.",
  "Six ramped reps.": "Zes oplopende herhalingen.",
  "Seven ramped reps.": "Zeven oplopende herhalingen.",
  "Eight ramped reps — twenty-four minutes of work.":
    "Acht oplopende herhalingen: vierentwintig minuten werk.",
  "The longest ramp session the plan will ask for.":
    "De langste oplopende sessie die het plan zal vragen.",
  "Two short big-gear efforts on a brief easy ride.":
    "Twee korte inspanningen op een zwaar verzet in een korte rustige rit.",
  "The float shape at its shortest — two five-minute blocks.":
    "De vorm met tempoherstel op zijn kortst: twee blokken van vijf minuten.",
  "Three ramped reps — the shortest VO₂max day of this shape.":
    "Drie oplopende herhalingen: de kortste VO₂max-dag in deze vorm.",
  "Ten ramped reps — thirty minutes of work.":
    "Tien oplopende herhalingen: dertig minuten werk.",
};

/** Figures at the end of a part: "3×4", "30/30", "5-8-10-8-5". */
const FIGURES = /^(.*?)( [0-9][0-9×/-]*)?$/;

function part(text: string): string | null {
  const match = FIGURES.exec(text);
  const base = match?.[1] ?? text;
  const figures = match?.[2] ?? "";
  const dutch = NAME_PARTS[base];
  return dutch == null ? null : `${dutch}${figures}`;
}

/** A library workout's name in the interface language. */
export function workoutName(
  name: string,
  locale: Locale = DEFAULT_LOCALE
): string {
  if (locale !== "nl") return name;
  const parts = name.split(", ").map(part);
  return parts.some((p) => p == null) ? name : parts.join(", ");
}

/** Whether every part of a name has Dutch. For the guard test. */
export function hasWorkoutName(name: string): boolean {
  return name.split(", ").every((p) => part(p) != null);
}

/** A library workout's one-line reason in the interface language. */
export function workoutWhy(
  why: string,
  locale: Locale = DEFAULT_LOCALE
): string {
  return locale === "nl" ? (WHY[why] ?? why) : why;
}

export function hasWorkoutWhy(why: string): boolean {
  return why in WHY;
}
