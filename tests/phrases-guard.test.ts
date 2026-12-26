import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { hasPhrase, phrase, phraseSentences } from "@/lib/i18n/phrases";
import { PACING_SENTENCES } from "@/lib/race/pacing";
import { DEMAND_SENTENCES } from "@/lib/race/demand";
import {
  AUTO_TAG_DOUBLE,
  AUTO_TAG_HARD,
  AUTO_TAG_LATE,
  AUTO_TAG_MORNING,
  AUTO_TAG_REST,
} from "@/lib/insights/auto-tags";
import { REFUSAL_TEXT, WARNING_TEXT } from "@/lib/plan-preview";

/**
 * The engine tells the interface what a figure is missing in short English
 * phrases, and `src/lib/i18n/phrases.ts` holds the Dutch for each. Nothing
 * ties the two together at the type level — a phrase is just a string — so
 * this reads the source and fails when a phrase has no Dutch line. Without
 * it, a reworded phrase would quietly fall back to English inside a Dutch
 * screen.
 */

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    if (!/\.tsx?$/.test(name) || /\.test\.tsx?$/.test(name)) return [];
    if (path.includes(join("lib", "i18n"))) return [];
    return [path];
  });
}

/** String literals passed where the engine names a need, a reason or a fix. */
function enginePhrases(): Map<string, string> {
  const found = new Map<string, string>();
  const patterns = [
    /missingInput\(\s*"((?:[^"\\]|\\.)*)"/g,
    /notApplicable\(\s*"((?:[^"\\]|\\.)*)"/g,
    /\bneeds:\s*"((?:[^"\\]|\\.)*)"/g,
    /\bneeds\s*\?\?\s*"((?:[^"\\]|\\.)*)"/g,
  ];
  for (const file of sourceFiles("src")) {
    const source = readFileSync(file, "utf8");
    for (const pattern of patterns) {
      for (const match of source.matchAll(pattern)) {
        found.set(match[1].replace(/\\(.)/g, "$1"), file);
      }
    }
  }
  return found;
}

describe("engine phrases", () => {
  it("finds the phrases it is meant to guard", () => {
    // A regex that silently matches nothing would make the next test pass
    // for the wrong reason.
    const phrases = enginePhrases();
    expect(phrases.size).toBeGreaterThan(15);
    expect(phrases.has("your FTP")).toBe(true);
    expect(phrases.has("training-load history")).toBe(true);
  });

  it("has Dutch for every need and reason written as a literal", () => {
    const missing = [...enginePhrases()]
      .filter(([text]) => !hasPhrase(text))
      .map(([text, file]) => `${file}: ${text}`);
    expect(missing).toEqual([]);
  });

  it("has Dutch for the phrases held in named constants", () => {
    // These are built with string concatenation, which the scan above cannot
    // follow, so they are read from the modules that own them.
    const pacing = readFileSync("src/lib/race/pacing.ts", "utf8");
    const result = readFileSync("src/lib/race/pacing-result.ts", "utf8");
    const constant = (source: string, name: string): string => {
      const block = source.match(
        new RegExp(`const ${name}\\s*=\\s*([\\s\\S]*?);\\n`)
      );
      if (!block) throw new Error(`${name} not found`);
      return [...block[1].matchAll(/"((?:[^"\\]|\\.)*)"/g)]
        .map((m) => m[1])
        .join("");
    };
    for (const text of [
      constant(pacing, "TRIATHLON_WHY"),
      constant(pacing, "MULTI_DAY_WHY"),
      constant(result, "STRAVA_WHY"),
      constant(result, "NO_RESULT_NEEDS"),
    ]) {
      expect(hasPhrase(text), text).toBe(true);
    }
  });

  it("leaves English alone and falls back to it for an unknown phrase", () => {
    expect(phrase("your FTP")).toBe("your FTP");
    expect(phrase("your FTP", "en")).toBe("your FTP");
    expect(phrase("your FTP", "nl")).toBe("je FTP");
    expect(phrase("something nobody translated", "nl")).toBe(
      "something nobody translated"
    );
  });

  it("translates a comma-separated list item by item", () => {
    expect(phrase("HRV, Birth year, Body fat", "nl")).toBe(
      "HRV, geboortejaar, vetpercentage"
    );
  });

  it("has Dutch for every plan-review warning and refusal", () => {
    const missing = [
      ...Object.values(WARNING_TEXT),
      ...Object.values(REFUSAL_TEXT),
    ].filter((text) => !hasPhrase(text));
    expect(missing).toEqual([]);
  });

  it("has Dutch for every fixed sentence a server action answers with", () => {
    const missing: string[] = [];
    for (const file of sourceFiles(join("src", "app"))) {
      if (!file.endsWith("actions.ts")) continue;
      const source = readFileSync(file, "utf8");
      for (const match of source.matchAll(
        /\bmessage:\s*"((?:[^"\\]|\\.)*)"/g
      )) {
        const text = match[1].replace(/\\(.)/g, "$1");
        if (!hasPhrase(text)) missing.push(`${file}: ${text}`);
      }
    }
    expect(missing).toEqual([]);
  });

  it("has Dutch for every sentence a race figure explains itself with", () => {
    const missing = [...PACING_SENTENCES, ...DEMAND_SENTENCES].filter(
      (text) => !hasPhrase(text)
    );
    expect(missing).toEqual([]);
  });

  it("translates an explanation sentence by sentence", () => {
    const text = `${PACING_SENTENCES[5]} ${PACING_SENTENCES[0]}`;
    const dutch = phraseSentences(text, PACING_SENTENCES, "nl");
    expect(dutch).toContain("duurmodel van Riegel");
    expect(dutch).toContain("Geschat uit recente trainingen, niet gemeten.");
    expect(phraseSentences(text, PACING_SENTENCES, "en")).toBe(text);
  });

  it("has Dutch for the day-shape tags and the tags the app derives", () => {
    for (const text of [
      "rest day",
      "double day",
      "hard day",
      "late session",
      "sleep debt",
      "Morning",
      "Midday",
      "Evening",
      ...[
        AUTO_TAG_HARD,
        AUTO_TAG_DOUBLE,
        AUTO_TAG_REST,
        AUTO_TAG_MORNING,
        AUTO_TAG_LATE,
      ].map((tag) => tag.replace(/^\S+ /, "")),
    ]) {
      expect(hasPhrase(text), text).toBe(true);
    }
  });

  it("translates the answers that carry a figure", () => {
    expect(phrase("Saved 2026-12-26. Readiness recomputed.", "nl")).toBe(
      "2026-12-26 opgeslagen. Readiness is opnieuw berekend."
    );
    expect(phrase("Imported 3 of 5 activities.", "nl")).toBe(
      "3 van 5 activiteiten geïmporteerd."
    );
    expect(phrase("Saved 2026-12-26. Readiness recomputed.", "en")).toBe(
      "Saved 2026-12-26. Readiness recomputed."
    );
  });
});
