import { describe, expect, it } from "vitest";
import { mapAppleHealth } from "./apple-health";

describe("mapAppleHealth", () => {
  it("files a late-evening UTC sample under the athlete's next day", () => {
    const payload = {
      data: {
        metrics: [
          {
            name: "resting_heart_rate",
            units: "bpm",
            data: [{ date: "2026-07-14 23:30:00 +0000", qty: 48 }],
          },
        ],
      },
    };
    expect([...mapAppleHealth(payload, "UTC").keys()]).toEqual(["2026-07-14"]);
    expect([...mapAppleHealth(payload, "Europe/Amsterdam").keys()]).toEqual([
      "2026-07-15",
    ]);
  });

  it("maps scalar metrics to the day of their timestamp", () => {
    const days = mapAppleHealth(
      {
        data: {
          metrics: [
            {
              name: "heart_rate_variability",
              units: "ms",
              data: [{ date: "2026-07-15 00:00:00 +0000", qty: 62.3 }],
            },
            {
              name: "resting_heart_rate",
              units: "bpm",
              data: [{ date: "2026-07-15 00:00:00 +0000", qty: 48 }],
            },
            {
              name: "respiratory_rate",
              units: "count/min",
              data: [{ date: "2026-07-15 00:00:00 +0000", qty: 14.4 }],
            },
          ],
        },
      },
      "UTC"
    );
    const day = days.get("2026-07-15");
    expect(day).toEqual({
      hrvSdnnMs: 62.3,
      restingHr: 48,
      respiratoryRate: 14.4,
    });
  });

  it("maps HealthKit HRV to the SDNN column, not rMSSD", () => {
    // HealthKit defines exactly one HRV quantity type, SDNN. Mapping it to
    // hrvMs put SDNN values into the rMSSD baseline they were then z-scored
    // against — four live rows on the owner account.
    const days = mapAppleHealth({
      data: {
        metrics: [
          {
            name: "heart_rate_variability",
            units: "ms",
            data: [{ date: "2026-07-25 08:00:00 +0000", qty: 107.54 }],
          },
        ],
      },
    });
    expect(days.get("2026-07-25")).toEqual({ hrvSdnnMs: 107.54 });
  });

  it("maps staged sleep to the wake date", () => {
    const days = mapAppleHealth({
      data: {
        metrics: [
          {
            name: "sleep_analysis",
            data: [
              {
                sleepStart: "2026-07-14 23:10:00 +0000",
                sleepEnd: "2026-07-15 07:05:00 +0000",
                deep: 1.5,
                rem: 1.5,
                core: 4,
                awake: 0.3,
              },
            ],
          },
        ],
      },
    });
    const day = days.get("2026-07-15")!;
    expect(day.sleepDeepSecs).toBe(5400);
    expect(day.sleepRemSecs).toBe(5400);
    expect(day.sleepLightSecs).toBe(14400);
    expect(day.sleepAwakeSecs).toBe(1080);
    expect(day.sleepSecs).toBe(5400 + 5400 + 14400);
    expect(day.bedStart).toBeInstanceOf(Date);
    expect(day.bedEnd).toBeInstanceOf(Date);
  });

  it("converts pounds to kg and fraction body-fat to percent", () => {
    const days = mapAppleHealth({
      data: {
        metrics: [
          {
            name: "body_mass",
            units: "lb",
            data: [{ date: "2026-07-15 06:00:00 +0000", qty: 154 }],
          },
          {
            name: "body_fat_percentage",
            units: "%",
            data: [{ date: "2026-07-15 06:00:00 +0000", qty: 0.18 }],
          },
        ],
      },
    });
    const day = days.get("2026-07-15")!;
    expect(day.weightKg).toBeCloseTo(69.85, 1);
    expect(day.bodyFatPct).toBeCloseTo(18, 5);
  });

  it("maps blood pressure to systolic/diastolic", () => {
    const days = mapAppleHealth({
      data: {
        metrics: [
          {
            name: "blood_pressure_systolic",
            units: "mmHg",
            data: [{ date: "2026-07-15 08:00:00 +0000", qty: 118 }],
          },
          {
            name: "blood_pressure_diastolic",
            units: "mmHg",
            data: [{ date: "2026-07-15 08:00:00 +0000", qty: 74 }],
          },
        ],
      },
    });
    const day = days.get("2026-07-15")!;
    expect(day.systolic).toBe(118);
    expect(day.diastolic).toBe(74);
  });

  it("maps vo2max, blood oxygen, wrist temperature, and body composition", () => {
    const days = mapAppleHealth({
      data: {
        metrics: [
          {
            name: "vo2_max",
            units: "ml/(kg·min)",
            data: [{ date: "2026-07-15 06:00:00 +0000", qty: 52.3 }],
          },
          {
            name: "blood_oxygen_saturation",
            units: "%",
            data: [{ date: "2026-07-15 06:00:00 +0000", qty: 0.97 }],
          },
          {
            name: "apple_sleeping_wrist_temperature",
            units: "degC",
            data: [{ date: "2026-07-15 06:00:00 +0000", qty: 34.2 }],
          },
          {
            name: "body_mass_index",
            units: "count",
            data: [{ date: "2026-07-15 06:00:00 +0000", qty: 22.9 }],
          },
          {
            name: "lean_body_mass",
            units: "kg",
            data: [{ date: "2026-07-15 06:00:00 +0000", qty: 58.4 }],
          },
          {
            name: "waist_circumference",
            units: "cm",
            data: [{ date: "2026-07-15 06:00:00 +0000", qty: 81 }],
          },
        ],
      },
    });
    const day = days.get("2026-07-15")!;
    expect(day.vo2max).toBe(52.3);
    expect(day.bloodOxygenPct).toBeCloseTo(97, 5);
    expect(day.wristTempC).toBe(34.2);
    expect(day.bmi).toBe(22.9);
    expect(day.leanMassKg).toBe(58.4);
    expect(day.waistCm).toBe(81);
  });

  it("converts wrist temperature from Fahrenheit and lean mass/waist from imperial units", () => {
    const days = mapAppleHealth({
      data: {
        metrics: [
          {
            name: "apple_sleeping_wrist_temperature",
            units: "degF",
            data: [{ date: "2026-07-15 06:00:00 +0000", qty: 93.56 }],
          },
          {
            name: "lean_body_mass",
            units: "lb",
            data: [{ date: "2026-07-15 06:00:00 +0000", qty: 128.75 }],
          },
          {
            name: "waist_circumference",
            units: "in",
            data: [{ date: "2026-07-15 06:00:00 +0000", qty: 32 }],
          },
        ],
      },
    });
    const day = days.get("2026-07-15")!;
    expect(day.wristTempC).toBeCloseTo(34.2, 1);
    expect(day.leanMassKg).toBeCloseTo(58.4, 1);
    expect(day.waistCm).toBeCloseTo(81.28, 1);
  });

  it("ignores unknown metrics and malformed payloads", () => {
    expect(mapAppleHealth({}).size).toBe(0);
    expect(mapAppleHealth({ data: { metrics: "nope" } }).size).toBe(0);
    const days = mapAppleHealth({
      data: {
        metrics: [
          {
            name: "step_count",
            units: "count",
            data: [{ date: "2026-07-15 00:00:00 +0000", qty: 8000 }],
          },
        ],
      },
    });
    expect(days.size).toBe(0);
  });
});
