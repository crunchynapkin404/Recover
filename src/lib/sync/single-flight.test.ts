import { beforeEach, describe, expect, it, vi } from "vitest";
import { singleFlight } from "./single-flight";

function deferred<T>() {
  let resolve!: (v: T) => void;
  let reject!: (e: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

const OPTS = { staleAfterMs: 1000 };

describe("singleFlight", () => {
  beforeEach(() => {
    globalThis.__recoverSingleFlights = undefined;
  });

  it("runs and returns the value when nothing is in flight", async () => {
    expect(await singleFlight("a", async () => 7, OPTS)).toEqual({
      ran: true,
      value: 7,
    });
  });

  it("refuses a second run while the first is in flight", async () => {
    const gate = deferred<string>();
    const second = vi.fn(async () => "second");

    const first = singleFlight("a", () => gate.promise, OPTS);
    const refused = await singleFlight("a", second, OPTS);

    expect(refused.ran).toBe(false);
    expect(second).not.toHaveBeenCalled();

    gate.resolve("first");
    expect(await first).toEqual({ ran: true, value: "first" });
    // The slot is free again once the first settles.
    expect((await singleFlight("a", second, OPTS)).ran).toBe(true);
  });

  it("keeps names independent", async () => {
    const gate = deferred<void>();
    const first = singleFlight("a", () => gate.promise, OPTS);
    expect((await singleFlight("b", async () => 1, OPTS)).ran).toBe(true);
    gate.resolve();
    await first;
  });

  it("frees the slot when the run throws", async () => {
    await expect(
      singleFlight(
        "a",
        async () => {
          throw new Error("boom");
        },
        OPTS
      )
    ).rejects.toThrow("boom");
    expect((await singleFlight("a", async () => 1, OPTS)).ran).toBe(true);
  });

  it("lets a new run through once the old one is stale, and says so", async () => {
    let t = 0;
    const now = () => t;
    const onStale = vi.fn();
    const hung = deferred<string>();

    const first = singleFlight("a", () => hung.promise, { ...OPTS, now });

    t = 999;
    expect(
      (await singleFlight("a", async () => 1, { ...OPTS, now, onStale })).ran
    ).toBe(false);
    expect(onStale).not.toHaveBeenCalled();

    t = 1000;
    const gate = deferred<string>();
    const replacement = singleFlight("a", () => gate.promise, {
      ...OPTS,
      now,
      onStale,
    });
    expect(onStale).toHaveBeenCalledWith(1000);

    // The hung run settling late must not free the replacement's slot.
    hung.resolve("late");
    await first;
    t = 1500;
    expect((await singleFlight("a", async () => 1, { ...OPTS, now })).ran).toBe(
      false
    );

    gate.resolve("done");
    expect(await replacement).toEqual({ ran: true, value: "done" });
  });

  it("shares state through globalThis, not the module", async () => {
    const gate = deferred<void>();
    const first = singleFlight("a", () => gate.promise, OPTS);
    expect(globalThis.__recoverSingleFlights?.has("a")).toBe(true);
    gate.resolve();
    await first;
    expect(globalThis.__recoverSingleFlights?.has("a")).toBe(false);
  });
});
