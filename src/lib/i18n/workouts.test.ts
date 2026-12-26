import { describe, expect, it } from "vitest";
import { LIBRARY } from "@/lib/interval/library";
import {
  hasWorkoutName,
  hasWorkoutWhy,
  workoutName,
  workoutWhy,
} from "./workouts";

describe("workout library in Dutch", () => {
  it("has Dutch for every part of every library name", () => {
    expect(
      LIBRARY.map((w) => w.name).filter((n) => !hasWorkoutName(n))
    ).toEqual([]);
  });

  it("has Dutch for every library reason", () => {
    expect(LIBRARY.map((w) => w.why).filter((w) => !hasWorkoutWhy(w))).toEqual(
      []
    );
  });

  it("translates a name part by part and keeps its figures", () => {
    expect(workoutName("Threshold Ladder 5-8-10-8-5", "nl")).toBe(
      "Drempelladder 5-8-10-8-5"
    );
    expect(workoutName("Long Ride with Tempo, Extended Long", "nl")).toBe(
      "Lange rit met tempo, extra lang"
    );
    expect(workoutName("VO₂max 30/30", "nl")).toBe("VO₂max 30/30");
  });

  it("leaves English alone and falls back on unknown text", () => {
    expect(workoutName("Threshold 4×8", "en")).toBe("Threshold 4×8");
    expect(workoutName("Something New", "nl")).toBe("Something New");
    expect(workoutWhy("Steady aerobic riding.", "en")).toBe(
      "Steady aerobic riding."
    );
    expect(workoutWhy("Steady aerobic riding.", "nl")).toBe(
      "Gelijkmatig aeroob rijden."
    );
    expect(workoutWhy("A new reason.", "nl")).toBe("A new reason.");
  });
});
