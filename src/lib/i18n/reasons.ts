/**
 * The planner's reasons, shown in the athlete's language.
 *
 * Every change the planner makes to a week is stored with one English
 * sentence (`plan_adjustments.reason`), and the coach and the MCP tools read
 * that sentence as it is. The screens translate it here at display, which
 * also covers the rows written before the app had a second language. Each
 * pattern is one template from `src/lib/week-plan/`; tests/reasons-guard
 * fails when the planner gains a template this file does not know.
 *
 * A reason can be several joined by "; " (the week-load reasons), so a text
 * no pattern matches whole is translated part by part. A part without a
 * pattern stays English rather than disappear.
 */
import { formatDay } from "./datetime";
import { DEFAULT_LOCALE, type Locale } from "./locale";
import { nl } from "./messages/nl";

const YMD = "(\\d{4}-\\d{2}-\\d{2})";
const T = "([A-Z][A-Za-z]*)";
const N = "(\\d+(?:\\.\\d+)?)";

const day = (ymd: string) => formatDay(ymd, "nl");
const type = (name: string) => nl.train.sessionTypes[name] ?? name;
const types = (label: string) => label.split(" + ").map(type).join(" + ");
const num = (n: string) => n.replace(".", ",");

type Pattern = readonly [string, (m: string[]) => string];

const re = (source: string) => new RegExp(`^${source}$`);

const PATTERNS: readonly Pattern[] = [
  // ── week load (materialize.ts, effectiveWeekLoad) ──────────────────────
  [
    `last week was fully missed — restarting at ${N}% of the skeleton target \\(${N}\\)`,
    (m) =>
      `vorige week is helemaal gemist — herstart op ${m[1]}% van het weekdoel uit het plan (${m[2]})`,
  ],
  [
    `adherence was ${N}% — building on last week's actual load instead of the skeleton`,
    (m) =>
      `je deed ${m[1]}% van het plan — deze week bouwt voort op wat je vorige week echt deed, niet op het plan`,
  ],
  [
    `readiness was amber or worse on ${N} of the last 7 days — reduced ${N}%`,
    (m) =>
      `readiness was op ${m[1]} van de laatste 7 dagen oranje of slechter — ${m[2]}% minder`,
  ],
  [
    `ramp guard: week-over-week change clamped to ±${N}% of last week's actual load`,
    (m) =>
      `opbouwgrens: het verschil met vorige week is beperkt tot ±${m[1]}% van wat je toen deed`,
  ],
  [
    `taper: ramp guard downward clamp bypassed`,
    () => `taper: de ondergrens van de opbouwgrens geldt deze week niet`,
  ],
  // ── races and taper (materialize.ts) ───────────────────────────────────
  [
    `taper: (.+) on ${YMD} — no actual load or synced CTL to rescale, so the plan's own taper ladder stands unscaled: week target ${N}`,
    (m) =>
      `taper: ${m[1]} op ${day(m[2])} — geen gedane belasting of gesynchroniseerde CTL om mee te schalen, dus de taper uit het plan blijft staan: weekdoel ${m[3]}`,
  ],
  [
    `taper: (.+) on ${YMD} — week target set to ${N}% of current load \\(${N}\\)`,
    (m) =>
      `taper: ${m[1]} op ${day(m[2])} — weekdoel op ${m[3]}% van je huidige belasting (${m[4]})`,
  ],
  [
    `no taper: (.+) on ${YMD} is priority ([ABC]) — only an A race reshapes a week's volume, so no race taper is applied; the plan's own end-of-plan taper still reduces this week, but only as a partial reduction, not a purpose-built race taper`,
    (m) =>
      `geen taper: ${m[1]} op ${day(m[2])} heeft prioriteit ${m[3]} — alleen een A-wedstrijd verandert het weekvolume, dus er is geen wedstrijdtaper; de taper aan het eind van het plan verlaagt deze week wel, maar maar voor een deel`,
  ],
  [
    `mini taper: (.+) \\(([ABC])\\) with suppressed form — week target reduced to ${N}%`,
    (m) =>
      `mini-taper: ${m[1]} (${m[2]}) bij lage vorm — weekdoel verlaagd naar ${m[3]}%`,
  ],
  [
    `mini taper: (.+) \\(([ABC])\\) — week target reduced to ${N}%`,
    (m) => `mini-taper: ${m[1]} (${m[2]}) — weekdoel verlaagd naar ${m[3]}%`,
  ],
  [
    `race day: (.+) replaces the planned workout`,
    (m) => `wedstrijddag: ${m[1]} vervangt de geplande training`,
  ],
  [
    `B-race pre-day set to rest before (.+)`,
    (m) => `dag voor de B-wedstrijd is rust, voor ${m[1]}`,
  ],
  [
    `B-race pre-day opener placed before (.+)`,
    (m) => `korte activatie gepland op de dag voor ${m[1]}`,
  ],
  [
    `B-race tune: lowered intensity 2 days before (.+)`,
    (m) => `B-wedstrijd: intensiteit verlaagd 2 dagen voor ${m[1]}`,
  ],
  [
    `no quality 2 days before (.+) — stepped down to Endurance`,
    (m) =>
      `geen zware training 2 dagen voor ${m[1]} — teruggezet naar ${type("Endurance")}`,
  ],
  [`rest before (.+)`, (m) => `rust voor ${m[1]}`],
  // ── illness and fallbacks ──────────────────────────────────────────────
  [
    `contradictory signals: form looked stable, but illness was present — safety-first comeback mode applied`,
    () =>
      `tegenstrijdige signalen: je vorm leek stabiel, maar je was ziek — voor de zekerheid bouwt de week rustig op`,
  ],
  [
    `illness comeback: 2 stable days reached, stepping up to 85% cap while keeping intensity at tempo or below`,
    () =>
      `terug na ziekte: 2 stabiele dagen gehaald, de grens gaat naar 85% en de intensiteit blijft op tempo of lager`,
  ],
  [
    `illness comeback: conservative mode active \\(70% cap, no intensity above tempo\\)`,
    () =>
      `terug na ziekte: voorzichtige opbouw (grens 70%, geen intensiteit boven tempo)`,
  ],
  [
    `illness comeback: intensity above tempo removed`,
    () => `terug na ziekte: intensiteit boven tempo is eruit gehaald`,
  ],
  [`week load capped at ${N}`, (m) => `weekbelasting begrensd op ${m[1]}`],
  [
    `generation fallback: dependencies failed, so a recovery-biased safe week was materialized`,
    () =>
      `terugvaloptie: het plannen ging mis, dus er staat een veilige, rustige week`,
  ],
  // ── time and blocks ────────────────────────────────────────────────────
  [
    `${N}h available instead of ${N}h — week load lowered to ${N}`,
    (m) =>
      `${num(m[1])} u beschikbaar in plaats van ${num(m[2])} u — weekbelasting verlaagd naar ${m[3]}`,
  ],
  [
    `session limits cap this week at ${N}h against a ${N}h target`,
    (m) =>
      `de grenzen per sessie houden deze week op ${num(m[1])} u, bij een doel van ${num(m[2])} u`,
  ],
  [
    `no block on ${YMD} fits a ${N}min ${T} — race-week session dropped`,
    (m) =>
      `geen blok op ${day(m[1])} past bij ${type(m[3])} van ${m[2]} min — sessie in de wedstrijdweek vervalt`,
  ],
  [
    `no block in the week fits a ${N}min ${T} — session dropped`,
    (m) =>
      `geen blok in de week past bij ${type(m[2])} van ${m[1]} min — sessie vervalt`,
  ],
  [
    `no block fits ${N}min — ${T} shortened to ${N}min`,
    (m) => `geen blok van ${m[1]} min — ${type(m[2])} ingekort tot ${m[3]} min`,
  ],
  [
    `no block fits ${T} — replaced by ${T}, which works in ${N}min`,
    (m) =>
      `geen blok voor ${type(m[1])} — vervangen door ${type(m[2])}, dat past in ${m[3]} min`,
  ],
  [
    `no admitting slot for ${T} — stepped down to ${T}`,
    (m) =>
      `geen geschikt moment voor ${type(m[1])} — teruggezet naar ${type(m[2])}`,
  ],
  [
    `more time on ${YMD} — ${T} extended from ${N} to ${N}min`,
    (m) =>
      `meer tijd op ${day(m[1])} — ${type(m[2])} verlengd van ${m[3]} naar ${m[4]} min`,
  ],
  [
    `${YMD} is now free — ${T} ${N}min added; ${N}h planned against a ${N}h target`,
    (m) =>
      `${day(m[1])} is nu vrij — ${type(m[2])} van ${m[3]} min toegevoegd; ${num(m[4])} u gepland bij een doel van ${num(m[5])} u`,
  ],
  // ── replanning a day (replan.ts, adapt-day.ts) ─────────────────────────
  [
    `no time on ${YMD} — moved to ${YMD}, which fits it whole`,
    (m) =>
      `geen tijd op ${day(m[1])} — verplaatst naar ${day(m[2])}, waar het helemaal past`,
  ],
  [
    `${T} shortened from ${N} to ${N}min on ${YMD} — same session, less of it`,
    (m) =>
      `${type(m[1])} ingekort van ${m[2]} naar ${m[3]} min op ${day(m[4])} — dezelfde sessie, maar korter`,
  ],
  [
    `only ${N}min on ${YMD} — ${T} replaced by ${T}, which still works at that length`,
    (m) =>
      `maar ${m[1]} min op ${day(m[2])} — ${type(m[3])} vervangen door ${type(m[4])}, dat bij die lengte nog werkt`,
  ],
  [
    `no time left on ${YMD} and nowhere else in the week fits — ${T} dropped`,
    (m) =>
      `geen tijd meer op ${day(m[1])} en nergens anders in de week past het — ${type(m[2])} vervalt`,
  ],
  [
    `no time on ${YMD} — ${T} moved to ${YMD}`,
    (m) =>
      `geen tijd op ${day(m[1])} — ${type(m[2])} verplaatst naar ${day(m[3])}`,
  ],
  [
    `no time on ${YMD} — ${T} dropped`,
    (m) => `geen tijd op ${day(m[1])} — ${type(m[2])} vervalt`,
  ],
  [
    `shortened to fit available time \\(${N}min\\)`,
    (m) => `ingekort tot de beschikbare tijd (${m[1]} min)`,
  ],
  [
    `only ${N}min available — ${T} replaced by ${T}, which still works at that length`,
    (m) =>
      `maar ${m[1]} min beschikbaar — ${type(m[2])} vervangen door ${type(m[3])}, dat bij die lengte nog werkt`,
  ],
  [
    `(.+) missed on ${YMD} — moved to ${YMD}`,
    (m) =>
      `${types(m[1])} gemist op ${day(m[2])} — verplaatst naar ${day(m[3])}`,
  ],
  [
    `(.+) missed twice — dropped; remaining sessions absorb what fits \\(max \\+${N}%/day\\)`,
    (m) =>
      `${types(m[1])} twee keer gemist — vervalt; de overige sessies nemen over wat past (max +${m[2]}% per dag)`,
  ],
  [
    `(.+) missed on ${YMD} — dropped; remaining sessions absorb what fits \\(max \\+${N}%/day\\)`,
    (m) =>
      `${types(m[1])} gemist op ${day(m[2])} — vervalt; de overige sessies nemen over wat past (max +${m[3]}% per dag)`,
  ],
  // ── readiness ──────────────────────────────────────────────────────────
  [
    `readiness red — no room today even for a recovery session; ${T} moved to ${YMD}`,
    (m) =>
      `readiness rood — vandaag is er zelfs geen ruimte voor een herstelsessie; ${type(m[1])} verplaatst naar ${day(m[2])}`,
  ],
  [
    `readiness red — no room today even for a recovery session; ${T} dropped`,
    (m) =>
      `readiness rood — vandaag is er zelfs geen ruimte voor een herstelsessie; ${type(m[1])} vervalt`,
  ],
  [
    `readiness red — duration reduced ${N}%`,
    (m) => `readiness rood — duur ${m[1]}% korter`,
  ],
  [
    `readiness red — ${T} replaced by recovery`,
    (m) => `readiness rood — ${type(m[1])} vervangen door herstel`,
  ],
  [
    `readiness amber — one step down, duration ×${N}`,
    (m) => `readiness oranje — één stap lager, duur ×${num(m[1])}`,
  ],
  // ── the athlete's own choice (kept-note.ts) ────────────────────────────
  [
    `Kept ${T} \\(${N} min\\) — your choice\\. This day was left clear to freshen you for your race\\.`,
    (m) =>
      `${type(m[1])} (${m[2]} min) blijft staan — jouw keuze. Deze dag was vrijgehouden om fris aan je wedstrijd te beginnen.`,
  ],
  [
    `Kept ${T} \\(${N} min\\) — your choice\\. Today's readiness is red, so this is harder than recommended\\.`,
    (m) =>
      `${type(m[1])} (${m[2]} min) blijft staan — jouw keuze. Je readiness is vandaag rood, dus dit is zwaarder dan aangeraden.`,
  ],
  // ── service.ts ─────────────────────────────────────────────────────────
  [
    `plan changed — this week re-materialized from the new plan`,
    () => `plan gewijzigd — deze week is opnieuw opgebouwd uit het nieuwe plan`,
  ],
  [
    `availability updated: ${N}h→${N}h`,
    (m) => `beschikbaarheid aangepast: ${num(m[1])} u → ${num(m[2])} u`,
  ],
  [
    `moved by coach: ${YMD} → ${YMD}`,
    (m) => `verplaatst door de coach: ${day(m[1])} → ${day(m[2])}`,
  ],
  [
    `swapped by coach: ${YMD} ↔ ${YMD}`,
    (m) => `gewisseld door de coach: ${day(m[1])} ↔ ${day(m[2])}`,
  ],
];

const COMPILED = PATTERNS.map(
  ([source, dutch]) => [re(source), dutch] as const
);

function whole(text: string): string | null {
  for (const [pattern, dutch] of COMPILED) {
    const match = pattern.exec(text);
    if (match) return dutch(match);
  }
  return null;
}

/** True when the whole reason, or every "; " part of it, has a Dutch form. */
export function hasReasonText(text: string): boolean {
  if (whole(text) != null) return true;
  const parts = text.split("; ");
  return parts.length > 1 && parts.every((part) => whole(part) != null);
}

/** A stored planner reason in the athlete's language. */
export function reasonText(
  text: string,
  locale: Locale = DEFAULT_LOCALE
): string {
  if (locale !== "nl") return text;
  const direct = whole(text);
  if (direct != null) return direct;
  return text
    .split("; ")
    .map((part) => whole(part) ?? part)
    .join("; ");
}

// ── session descriptions ─────────────────────────────────────────────────
//
// The line under a planned session (`PlannedWorkout.description`), stored
// with the week like the reasons above. Fixed sentences from
// src/lib/training-plan.ts, the planner's own notes, and the line rendered
// from a library workout's steps (src/lib/interval/render-description.ts).
// A strength line is lifts and numbers and reads the same in both languages.

const DESCRIPTIONS: Record<string, string> = {
  "Easy long run — reduced duration for taper":
    "Rustige lange duurloop — korter vanwege de taper",
  "Long run at conversational pace": "Lange duurloop op praattempo",
  "6×800m at 5K-10K pace, 90s jog recovery":
    "6×800 m op 5-10 km-tempo, 90 s dribbelen als herstel",
  "Tempo run at half-marathon effort": "Tempoloop op halve-marathoninspanning",
  "Tempo run — sustained effort": "Tempoloop — aanhoudende inspanning",
  "Easy endurance run": "Rustige duurloop",
  "Easy recovery run": "Rustige herstelloop",
  "Easy aerobic run": "Rustige aerobe loop",
  "Reduced endurance ride": "Kortere duurrit",
  "Long endurance ride — steady aerobic effort":
    "Lange duurrit — gelijkmatige aerobe inspanning",
  "VO2max intervals: 5×4min at threshold+, 3min recovery":
    "VO2max-intervallen: 5×4 min boven de drempel, 3 min herstel",
  "Tempo ride — steady sweetspot effort": "Temporit — gelijkmatig op sweetspot",
  "Easy recovery spin": "Rustig herstelritje",
  "Aerobic endurance ride": "Aerobe duurrit",
  "Bike-to-run brick: ride at race effort then 15-20min transition run":
    "Koppeltraining fiets-loop: rit op wedstrijdinspanning, daarna 15-20 min wisselloop",
  "Easy endurance ride": "Rustige duurrit",
  "Long endurance ride": "Lange duurrit",
  "Long run at easy aerobic effort":
    "Lange duurloop op rustige aerobe inspanning",
  "Swim intervals: 10×100m at threshold, 15s rest":
    "Zwemintervallen: 10×100 m op de drempel, 15 s rust",
  "Steady swim with technique drills":
    "Gelijkmatig zwemmen met techniekoefeningen",
  "Bike intervals: 4×5min above threshold, 3min recovery":
    "Fietsintervallen: 4×5 min boven de drempel, 3 min herstel",
  "Easy aerobic ride": "Rustige aerobe rit",
  "Easy recovery session — readiness is red":
    "Rustige herstelsessie — je readiness is rood",
  "Fallback recovery session": "Herstelsessie als terugvaloptie",
};

const SPORT_NL: Record<string, string> = {
  run: "loop",
  bike: "rit",
  swim: "zwemsessie",
};

const REPEATED = `${N} × ${N} min at ([\\d–]+)% FTP(?:, ${N} min recovery)?`;
const repeatedNl = (m: string[], i: number) =>
  `${m[i]} × ${m[i + 1]} min op ${m[i + 2]}% FTP` +
  (m[i + 3] != null ? `, ${m[i + 3]} min herstel` : "");

const DESCRIPTION_PATTERNS: readonly (readonly [
  RegExp,
  (m: string[]) => string,
])[] = (
  [
    [
      `Illness comeback cap: (.*)`,
      (m) => `Begrensd na ziekte: ${descriptionNl(m[1])}`,
    ],
    [
      `Off-season density cap: (.*)`,
      (m) => `Begrensd buiten het seizoen: ${descriptionNl(m[1])}`,
    ],
    [
      `Opening week recovery: (.*)`,
      (m) => `Eerste week, herstel: ${descriptionNl(m[1])}`,
    ],
    [`Opening week: (.*)`, (m) => `Eerste week: ${descriptionNl(m[1])}`],
    [`Pre-race opener for (.+)`, (m) => `Korte activatie voor ${m[1]}`],
    [
      `${T} — added from newly available time`,
      (m) => `${type(m[1])} — toegevoegd in de vrijgekomen tijd`,
    ],
    [
      `${T} — replaces ${T}, which needs ${N}min to be worth doing`,
      (m) =>
        `${type(m[1])} — vervangt ${type(m[2])}, dat pas vanaf ${m[3]} min zin heeft`,
    ],
    [
      `Easy (recovery|aerobic) ([a-z]+)`,
      (m) =>
        `Rustige ${m[1] === "recovery" ? "herstelsessie" : "aerobe sessie"} (${SPORT_NL[m[2]] ?? m[2]})`,
    ],
    [REPEATED, (m) => repeatedNl(m, 1)],
    [
      `${N} min at ([\\d–]+)% FTP, with ${REPEATED}`,
      (m) => `${m[1]} min op ${m[2]}% FTP, met ${repeatedNl(m, 3)}`,
    ],
    [`${N} min at ([\\d–]+)% FTP`, (m) => `${m[1]} min op ${m[2]}% FTP`],
  ] as Pattern[]
).map(([source, dutch]) => [re(source), dutch] as const);

function descriptionNl(text: string): string {
  const fixed = DESCRIPTIONS[text];
  if (fixed) return fixed;
  for (const [pattern, dutch] of DESCRIPTION_PATTERNS) {
    const match = pattern.exec(text);
    if (match) return dutch(match);
  }
  return text;
}

/** True when a session description has a Dutch form. */
export function hasDescriptionText(text: string): boolean {
  return descriptionNl(text) !== text;
}

/** A stored session description in the athlete's language. */
export function descriptionText(
  text: string,
  locale: Locale = DEFAULT_LOCALE
): string {
  return locale === "nl" ? descriptionNl(text) : text;
}
