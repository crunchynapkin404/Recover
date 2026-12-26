# Design system

**Prescriptive: what to use.** Rewritten 2026-08-31 at the end of Phase 6.4,
the visual-polish strand — the rewrite Phase 2b.4's slice 9 promised and did
not ship, so this document spent thirteen releases opening with "Descriptive,
not prescriptive" and claiming the app had one theme.

Every rule here is enforced by a test. Where one is, the test is named; a rule
with no guard beside it is a convention, and says so.

---

## Themes

**Two, and both are real.** `:root` is light, `.dark` is dark, and
`theme-provider.tsx` defaults to `system`. `forcedTheme` was lifted in
v0.111.0.

Anything you add must work in both. `renderableThemes()` is the single source
of which themes the app can render, and `tests/contrast-guard.test.ts` reads
**every** `:root`/`.dark` block in `globals.css` — six of them — and requires
every declaration to be checked, aliased or waived **by name**.

**A token's name is what governs it**, so naming is not decoration:

| Suffix                                       | Means            | Floor                               |
| -------------------------------------------- | ---------------- | ----------------------------------- |
| `--*-ink`                                    | text colour      | 4.5:1 on every surface, both themes |
| `--surface-*`                                | an opaque ground | must be opaque                      |
| `--*-hairline`, `-divider`, `-grid`, `-axis` | non-text         | none                                |

Add a token claiming none of those and the guard fails telling you so. There
is no list to remember to update.

## Type

Seven steps. **Use the semantic names, never Tailwind's own size keys** —
`text-sm` and friends are a second scale, and two scales mean two answers to
"how big is small text".

| Token          | Size | Leading | Use for                                |
| -------------- | ---: | ------: | -------------------------------------- |
| `text-label`   | 12px |     1.5 | the floor. Nothing smaller exists.     |
| `text-caption` | 14px |     1.5 | secondary prose, card bodies           |
| `text-body`    | 16px |     1.5 | body text; `body` itself sits here     |
| `text-title`   | 20px |    1.35 | surface headings                       |
| `text-heading` | 24px |    1.25 | page `h1`                              |
| `text-figure`  | 30px |     1.1 | a number the athlete reads at a glance |
| `text-hero`    | 44px |     1.0 | the primary figure, one per surface    |

**The leading is part of the scale**, added in Phase 6.4. Before that every
step inherited Tailwind preflight's `html { line-height: 1.5 }`, which is right
for a paragraph and wrong for a 44px figure — two call sites had already
patched their own with `leading-none`. `leading-*` at a call site still wins.

**The scale is in `rem`, anchored to `html`.** Changing `body`'s font-size
does not scale it; that is why the 15px → 16px flip in Phase 6.4 moved every
surface by 1–6px rather than reflowing the app.

`--font-numeric` (Geist Mono) is for figures — scores, HR, power. Named
separately from `--font-mono` so call sites read as intent, not "code font".

Enforced by `tests/type-scale-guard.test.ts` (a 12px floor, no arbitrary
sizes) and `tests/motion-scale-guard.test.ts` (no stock Tailwind sizes, every
step has a leading). **One arbitrary size exists**, recorded by name in
`RELATIVE_TYPE_INVENTORY`: `inline-markdown.tsx`'s `text-[0.95em]`, an optical
correction for Geist Mono setting larger than Geist Sans. A second one fails
the build.

## Spacing

**Tailwind's default 0.25rem base, deliberately not redeclared.** Seven
discrete `--spacing-N` keys used to sit in `@theme` restating exactly what that
base computes; they were deleted in Phase 6.4 because they claimed a
seven-step scale the app has never run.

It runs an **eleven-step 2px grid**: half-steps (`py-1.5`, `gap-1.5`,
`px-3.5`) are legitimate, and there are ~210 of them.

**Do not lower the base** to make half-steps look integral — `--spacing`
multiplies every spacing utility, so halving it halves every padding in the
app. Asserted.

## Motion

Six durations, four easings. **Never write a literal.**

| Token                            |  Value | Use for                                |
| -------------------------------- | -----: | -------------------------------------- |
| `--transition-duration-feedback` |  120ms | colour and opacity under the finger    |
| `--transition-duration-motion`   |  200ms | small transforms, pops, chips          |
| `--transition-duration-panel`    |  320ms | sheets, panel heights, entrances       |
| `--transition-duration-reveal`   | 1200ms | one-shot data draws: rings, sparklines |
| `--transition-duration-loop`     |     3s | ambient breathe / pulse                |
| `--transition-duration-drift`    |     8s | the shimmer rotation                   |

| Token             | Curve                               |
| ----------------- | ----------------------------------- |
| `--ease-standard` | `cubic-bezier(0.4, 0, 0.2, 1)`      |
| `--ease-settle`   | `cubic-bezier(0.21, 1.02, 0.49, 1)` |
| `--ease-draw`     | `cubic-bezier(0.65, 0, 0.35, 1)`    |
| `--ease-spring`   | `cubic-bezier(0.34, 1.56, 0.64, 1)` |

**Two traps, both learned the hard way and both asserted:**

- **The namespace is `--transition-duration-*`, not `--duration-*`.** Tailwind
  builds the `duration-<name>` utility from the former only; the latter is a
  plain custom property that produces no utility, so the class is inert while
  looking correct. The guard compiles `globals.css` and checks the rule is
  emitted, because a token's existence says nothing about a utility's.
- **Never take a name Tailwind already defines.** `--ease-in`, `--ease-out`,
  `--ease-in-out` and `--ease-linear` are its own keys: declaring one repoints
  every existing call site rather than adding a token. Hence `--ease-settle`.

**`transition-all` is banned.** List the properties that actually change.
Tailwind v4 uses standalone `translate` and `scale` properties, so
`transition-transform` does not cover them.

**Reduced motion** collapses durations to 1ms rather than `none`: `none`
_cancels_, so an animation never reaches its final frame and `transitionend`
never fires.

Enforced by `tests/motion-scale-guard.test.ts`, all three counted families at
zero.

## Radius

`--radius: 1rem`, with six derived steps `sm` → `4xl`. Use the steps.

## Primitives — `src/components/ui/`

Fifteen. The ones that carry a rule rather than a shape:

| Primitive                                   | Owns                               |
| ------------------------------------------- | ---------------------------------- |
| `pending-button`                            | the pending vocabulary — see below |
| `loading-screen`                            | the loading vocabulary — see below |
| `skeleton`                                  | decorative, always `aria-hidden`   |
| `confidence-chip`, `unavailable`            | the uncertainty vocabulary         |
| `button`, `badge`, `card`, `input`, `label` | shape, on the scales above         |

## Rows of choices, field labels, tap targets

- **One control for a row of choices.** `SegmentedTabs` is the only tab or
  filter row: `size="tab"` for a named section or period, `size="pill"` for a
  tighter filter (months, sports). Sentence case, never uppercase. A row that
  can outgrow a phone scrolls sideways (`hide-scrollbar -mx-6 overflow-x-auto
px-6 py-2`) rather than wrapping. A filter that is a labelled `nav` but does
  not change the page passes `current="true"`.
- **Field labels use `field-label`**: sentence case at the label size.
  `.label-micro` (uppercase, wide tracking) is for section headings only; on a
  field in a two- or three-column form it wraps to several lines.
- **44px to tap.** A link or button smaller than 44px carries `tap-target`,
  which grows the hit area without changing the look. A `select` cannot carry
  a pseudo-element, so it is 44px tall for real (`h-11`), and so are the
  buttons that sit in a row with one. Inline links in running text are exempt.

## Desktop

Phone first. From `lg` the sidebar replaces the tab bar and the page is one
reading column (`lg:max-w-3xl`). A page with more to show passes `wide` to
`AppShell` and lays out in columns from `xl` (Train, Body; Today has its own
grid). Columns are added with `xl:grid` around content that stays in phone
order in the DOM, so nothing is rendered twice and the phone layout cannot
drift. Content with nothing to put beside it keeps `xl:max-w-3xl`.

## Charts

Charts stay hand-rolled, server-rendered SVG. `ChartReadout`
(`src/components/ui/chart-readout.tsx`) wraps one to give it what a stretched
SVG cannot draw: a scale in a gutter at the right, the two ends of the x axis
underneath, and the value at the point under the mouse or the last tap. Pass
it strings that are already formatted, so locale and unit stay on the server.
A chart is taller from `lg` up (`h-[90px] lg:h-40`). Never set `touch-action`
on a chart: it takes pinch-zoom away.

## The three vocabularies

Each exists so a state is expressed one way rather than N.

**Pending — work in flight.** `<PendingButton>` renders a plain `<button>` and
passes `className` through, because only 4 of the 26 components running a
transition use the `Button` primitive. `<Button pending>` shares the same
`pendingSemantics`. While pending a control is `disabled`, carries
`aria-busy`, and says so in its label; a string label gets a free ellipsis and
richer children must supply `pendingLabel`, so silence is unreachable by
omission.

**Not every `disabled={pending}` is this.** A Cancel beside a saving Save is
disabled _because_ work is in flight but is not doing the work — it stays a
plain button. `standard-week.tsx` is recorded in `NO_WORKING_BUTTON` for
exactly that reason.

**Loading — a route that waits.** Every `loading.tsx` wraps its skeletons in
`<LoadingScreen>`, which renders `role="status"` + `aria-live="polite"` and a
visually-hidden label. **`src/app/loading.tsx` passes no label**: it is the
root segment's boundary and stands in for every route, so naming a surface
there announces the wrong one.

Ten of the twelve routes have one. The two without are `/login` (a client
component, nothing to wait for) and `/wellness` (a redirect that never paints).

**Uncertainty — a number's confidence.** A number's owner returns
`Figure<T>`: `{ available: true, value, confidence, why? }`, rendered by
`<ConfidenceChip>` below `"high"`; or `{ available: false, ... }` in one of
three kinds — `calibrating`, `missing_input`, `not_supported` — rendered by
`<Unavailable>`. `src/lib/uncertainty.ts`, guarded by
`tests/uncertainty-dialects-guard.test.ts`.

## Dates, times and numbers

One file decides how they are written: `src/lib/i18n/datetime.ts`. Every
function takes the locale last (`"en"` or `"nl"`, English by default).

| Use                | English       | Dutch         |
| ------------------ | ------------- | ------------- |
| `formatDay`        | Dec 26        | 26 dec        |
| `formatDate`       | Dec 26, 2026  | 26 dec 2026   |
| `formatWeekdayDay` | Sat, Dec 26   | za 26 dec     |
| `formatMonthYear`  | December 2026 | december 2026 |
| `formatTime`       | 13:18         | 13:18         |
| `formatDateTime`   | Dec 26, 13:18 | 26 dec 13:18  |
| `formatDayRange`   | Dec 21–27     | 21–27 dec     |
| `formatNumber`     | 1,640         | 1.640         |

- **The clock is 24-hour in both languages.** One notation, no AM/PM.
- **No raw ISO dates in the interface.** `2026-12-26` is a storage format.
- **Where the locale comes from.** A server component calls
  `await getLocale()` (`src/lib/i18n/server.ts`); a client component calls
  `useLocale()` (`src/lib/i18n/client.tsx`); a plain presentational component
  takes a `locale` prop.
- **Not covered:** the admin screens keep UTC timestamps on purpose, and
  `toLocaleDateString("en-CA")` stays where it builds a `YYYY-MM-DD` form
  value rather than text.

## Interface text in two languages

English and Dutch. The text lives in `src/lib/i18n/messages/en.ts` and
`nl.ts`; `en.ts` defines the shape, so a key missing from `nl.ts` is a type
error.

- **How a component gets its text.** Server component:
  `const m = await getMessages()`. Client component: `const m = useMessages()`.
  Plain presentational component: a `locale` prop and `messagesFor(locale)`.
  All three default to English.
- **A message with a number or a name in it is a function**, so each language
  owns its word order and plural. Do not glue fragments together in JSX.
- **Dutch is informal ("je") and short.** A label has to fit where the English
  one did; the bottom tab bar at 360pt is the tightest place.
- **What is not in the dictionaries:** text the coach writes, and names that
  come from data (a workout's name, a race).
- **Which language a request gets.** The athlete's choice is the
  `recover_locale` cookie, set from Settings → App → Language, and it always
  wins. Without it, `getLocale()` follows the browser's `Accept-Language`
  (`localeFromAcceptLanguage` in `src/lib/i18n/locale.ts`): the first
  supported language by q-value, English when none is named. The capture
  scripts and the server-component tests run in English.
- **What is translated:** every athlete-facing screen. Stored values (mood,
  behaviour tags, day flags, sport names, debrief feel) keep their English
  text in the database; `log.tags`, `log.moods`, `log.dayFlags`,
  `activity.sports` and `activity.debrief.feels` map them for display, and an
  unknown value shows as stored.
- **Short phrases from the engine** ("Needs your FTP", why a figure does not
  apply, a fix link's label) are English in the engine, because the coach and
  the MCP tools read the same values. The interface translates them when it
  shows them: `unavailableMessage(state, locale)` and `<Unavailable locale>`
  look the phrase up in `src/lib/i18n/phrases.ts`. An unknown phrase is shown
  as written. `tests/phrases-guard.test.ts` fails when a phrase in the source
  has no Dutch line.
- **Still English:** the admin screens, and sentences the engine or the coach
  stores or builds with numbers in them (the reasons under "What changed &
  why", the verdict line, fuelling notes, save results). Those need codes
  instead of sentences and are a change of their own.

The planner's own sentences are translated where they are shown, and the
engine keeps writing English for the coach and MCP clients: the week's verdict
(`train.verdict`), the fuelling line, plan-review warnings and refusals
(`phrases.ts`), and the workout library's names and reasons
(`src/lib/i18n/workouts.ts`, translated part by part). Each has a test that
fails when a sentence has no Dutch.

The coach's own language follows the interface when its setting is
"Automatic": `rememberLocale` keeps a copy of the interface language in
`llm_settings.ui_locale` (set on a language choice and on Today), the scheduled
writing (morning brief, reviews, debriefs) uses it outright, and a chat still
answers in the language the athlete writes in and only falls back on it.

The sentences the planner STORES with a week are translated the same way, by
`src/lib/i18n/reasons.ts`: the reason on every change ("What changed & why",
the line under today's session) and the description under a planned session.
One pattern per template in `src/lib/week-plan/`, with dates and session types
rewritten the Dutch way; rows written before the app had a second language are
covered too. `tests/reasons-guard.test.ts` reads the planner's source and
fails when a template has no pattern, so a new or reworded reason needs its
Dutch line in the same change.

## The guards, and what each is for

Fifteen. The design-system ones:

| Guard                  | Holds                                               |
| ---------------------- | --------------------------------------------------- |
| `contrast-guard`       | every token in every theme block, by name           |
| `type-scale-guard`     | the 12px floor, no arbitrary sizes, no ad-hoc ink   |
| `motion-scale-guard`   | motion, spacing, stock type sizes, loading, pending |
| `glass-contrast-guard` | text over translucent surfaces                      |
| `theme-color-guard`    | the browser chrome colour per theme                 |
| `viewport-zoom-guard`  | pinch-zoom is never disabled                        |
| `date-notation-guard`  | dates and numbers are formatted in one place        |

**A guard you can trip by writing prose is a guard people work around.** Four
scans in `motion-scale-guard` strip comments before matching, each after being
tripped by documentation that merely _named_ what it hunts for.
`viewport-zoom-guard` still matches bare words and has not been fixed.

## Conventions with no guard

Say so honestly, so nobody mistakes them for enforced:

- **Typographic rhythm beyond the scale** — where a heading sits relative to
  its content is judged in review against captures.
- **Density per role** — card padding still ranges `p-3` … `p-8`. The scale
  permits it; nothing checks it.
- **Which scale step a given piece of text deserves.** The floor is enforced;
  the choice is editorial.
