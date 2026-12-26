import { describe, expect, it } from "vitest";
import { dayEntryOf } from "./daily-log";

const blank = {
  energy1_10: null,
  soreness1_10: null,
  stress1_10: null,
  mood: null,
  tags: null,
  dayFlags: null,
  notes: null,
};

describe("dayEntryOf", () => {
  it("is null for no row and for a row that only holds synced vitals", () => {
    expect(dayEntryOf(null)).toBeNull();
    expect(dayEntryOf(blank)).toBeNull();
    expect(dayEntryOf({ ...blank, dayFlags: [], notes: "" })).toBeNull();
  });

  it("is an entry once the athlete logged anything", () => {
    expect(dayEntryOf({ ...blank, energy1_10: 7 })?.energy).toBe(7);
    expect(dayEntryOf({ ...blank, mood: "happy" })?.mood).toBe("happy");
    expect(dayEntryOf({ ...blank, notes: "legs heavy" })?.notes).toBe(
      "legs heavy"
    );
  });

  it("keeps an explicitly saved empty tag list as an entry", () => {
    expect(dayEntryOf({ ...blank, tags: [] })?.tags).toEqual([]);
  });
});
