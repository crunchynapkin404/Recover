// tests/date-notation-guard.test.ts
//
// Every date, time and number the interface shows is formatted in
// src/lib/i18n/datetime.ts, which takes the athlete's locale. Before that
// file existed there were 21 hand-written `toLocale…String("en-US", …)` calls
// across pages and components, in several notations (12-hour and 24-hour
// clocks, raw ISO dates), none of which could follow a language setting.
//
// This keeps the count at zero: a new call formatted in place is a date that
// stays English when the app is switched to Dutch.
import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = join(__dirname, "..");
const SRC = join(ROOT, "src");

/** The one place that is allowed to talk to Intl. */
const FORMATTER_DIR = join(SRC, "lib", "i18n");

const IN_PLACE =
  /\.toLocale(?:Date|Time)?String\(|new Intl\.(?:DateTimeFormat|NumberFormat)\(/;

/**
 * `toLocaleDateString("en-CA")` is not display: it is the idiom for a LOCAL
 * `YYYY-MM-DD` value (an `<input type="date">` value, a form field). It never
 * reaches the athlete's eyes as text, so it is not notation.
 *
 * `new Intl.DateTimeFormat("en-CA", …)` is the same idiom with a time zone:
 * src/lib/timezone.ts uses it to work out WHICH calendar day an instant falls
 * on in a zone. Its output is a `YYYY-MM-DD` key, never text on screen.
 */
const ISO_VALUE_IDIOM =
  /\.toLocaleDateString\("en-CA"\)|new Intl\.DateTimeFormat\("en-CA"/;

function sources(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      if (path !== FORMATTER_DIR) out.push(...sources(path));
    } else if (/\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name)) {
      out.push(path);
    }
  }
  return out;
}

describe("date and number notation lives in one place", () => {
  it("formats nothing in place outside src/lib/i18n", () => {
    const offenders: string[] = [];
    for (const file of sources(SRC)) {
      readFileSync(file, "utf8")
        .split("\n")
        .forEach((line, i) => {
          if (/^\s*(\/\/|\*|\/\*)/.test(line)) return;
          if (IN_PLACE.test(line) && !ISO_VALUE_IDIOM.test(line)) {
            offenders.push(`${relative(ROOT, file)}:${i + 1}`);
          }
        });
    }
    expect(offenders).toEqual([]);
  });

  it("still finds the files it is meant to scan", () => {
    const files = sources(SRC).map((f) => relative(ROOT, f));
    expect(files).toContain("src/app/page.tsx");
    expect(files.length).toBeGreaterThan(200);
    expect(files.some((f) => f.startsWith("src/lib/i18n/"))).toBe(false);
  });
});
