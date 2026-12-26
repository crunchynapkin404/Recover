import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import {
  descriptionText,
  hasDescriptionText,
  hasReasonText,
  reasonText,
} from "@/lib/i18n/reasons";

/**
 * The planner stores one English sentence with every change it makes to a
 * week, and one under every planned session. `src/lib/i18n/reasons.ts` holds
 * a Dutch pattern for each template. Nothing ties the two together at the
 * type level, so this reads the planner's source, fills every `${…}` in a
 * template with a sample value, and fails when the result has no Dutch form.
 * Without it a reworded or new reason would quietly stay English on a Dutch
 * screen.
 */

const REASON_FILES = [
  "src/lib/week-plan/materialize.ts",
  "src/lib/week-plan/replan.ts",
  "src/lib/week-plan/adapt-day.ts",
  "src/lib/week-plan/service.ts",
  "src/lib/week-plan/kept-note.ts",
  "src/lib/week-plan/comeback.ts",
  "src/lib/week-plan/fill.ts",
];

const DESCRIPTION_FILES = [
  "src/lib/training-plan.ts",
  "src/lib/week-plan/adapt-day.ts",
  "src/lib/week-plan/fill.ts",
  "src/lib/week-plan/materialize.ts",
  "src/lib/week-plan/off-season.ts",
  "src/lib/week-plan/slots.ts",
  "src/lib/week-plan/start-branching.ts",
];

/** A sample value for one `${expression}` of a template. */
function sample(expression: string): string {
  const e = expression.trim();
  // A template that embeds another one is checked with one in place.
  if (/\.reason$/.test(e))
    return "illness comeback: intensity above tempo removed";
  if (/\.description$/.test(e)) return "Easy aerobic run";
  if (/date|Date/.test(e)) return "2026-12-26";
  if (/\.name\b/.test(e)) return "Amstel Gold Race";
  if (/priority/.test(e)) return "B";
  if (/sport/.test(e)) return "run";
  if (/type|label/.test(e)) return "Tempo";
  return "45";
}

/**
 * The string and template literals that follow `key` in `source`, with
 * `"a" + "b"` joined and every `${…}` filled in. A template that embeds
 * another template (`${comeback.reason}; …`) yields its own tail only.
 */
function templates(source: string, key: RegExp): string[] {
  const joined = source.replace(/([`"])\s*\+\s*\1/g, "");
  const found: string[] = [];
  for (const start of joined.matchAll(key)) {
    // The expression runs to the first line that closes the property.
    const rest = joined.slice(start.index + start[0].length);
    const end = rest.search(/,\n|\n\s*\)?;?\n|\)\n/);
    const expression = rest.slice(0, end === -1 ? 600 : end + 1);
    for (const literal of expression.matchAll(
      /`((?:[^`\\]|\\.)*)`|"((?:[^"\\]|\\.)*)"/g
    )) {
      const raw = literal[1] ?? literal[2];
      if (!/[a-z]{3,} [a-z]/i.test(raw)) continue;
      found.push(raw.replace(/\$\{([^}]*)\}/g, (_, e: string) => sample(e)));
    }
  }
  return found;
}

describe("the planner's reasons have a Dutch form", () => {
  const reasons = REASON_FILES.flatMap((file) =>
    templates(
      readFileSync(file, "utf8"),
      /\breason:|\breasons\.push\(|\(targetDate\) =>/g
    ).map((text) => [file, text] as const)
  );

  it("finds the templates it is meant to guard", () => {
    expect(reasons.length).toBeGreaterThan(45);
  });

  it.each(reasons)("%s: %s", (_file, text) => {
    expect(hasReasonText(text)).toBe(true);
  });

  it("translates a joined week-load reason part by part", () => {
    expect(
      reasonText(
        "readiness was amber or worse on 4 of the last 7 days — reduced 15%; ramp guard: week-over-week change clamped to ±20% of last week's actual load",
        "nl"
      )
    ).toBe(
      "readiness was op 4 van de laatste 7 dagen oranje of slechter — 15% minder; opbouwgrens: het verschil met vorige week is beperkt tot ±20% van wat je toen deed"
    );
  });

  it("writes dates and session types the Dutch way", () => {
    expect(
      reasonText("no time on 2026-12-26 — Tempo moved to 2026-12-28", "nl")
    ).toBe("geen tijd op 26 dec — Tempo verplaatst naar 28 dec");
    expect(
      reasonText(
        "Long + Strength missed on 2026-12-26 — moved to 2026-12-27",
        "nl"
      )
    ).toBe("Lang + Kracht gemist op 26 dec — verplaatst naar 27 dec");
  });

  it("leaves English alone, and an unknown reason as it was stored", () => {
    const text = "no time on 2026-12-26 — Tempo dropped";
    expect(reasonText(text, "en")).toBe(text);
    expect(reasonText("something the planner never wrote", "nl")).toBe(
      "something the planner never wrote"
    );
  });
});

describe("session descriptions have a Dutch form", () => {
  const descriptions = DESCRIPTION_FILES.flatMap((file) =>
    templates(readFileSync(file, "utf8"), /\bdescription:/g).map(
      (text) => [file, text] as const
    )
  );

  it("finds the descriptions it is meant to guard", () => {
    expect(descriptions.length).toBeGreaterThan(25);
  });

  it.each(descriptions)("%s: %s", (_file, text) => {
    expect(hasDescriptionText(text)).toBe(true);
  });

  it("translates the line rendered from a library workout", () => {
    expect(
      descriptionText("5 × 4 min at 105–110% FTP, 3 min recovery", "nl")
    ).toBe("5 × 4 min op 105–110% FTP, 3 min herstel");
    expect(
      descriptionText("180 min at 60–70% FTP, with 5 × 1 min at 110% FTP", "nl")
    ).toBe("180 min op 60–70% FTP, met 5 × 1 min op 110% FTP");
  });

  it("translates a prefixed description through to its base", () => {
    expect(descriptionText("Opening week: Easy aerobic run", "nl")).toBe(
      "Eerste week: Rustige aerobe loop"
    );
  });
});
