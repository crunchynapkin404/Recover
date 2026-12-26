/**
 * Runs once per server boot (Next.js instrumentation hook):
 * first-boot owner seeding + the in-process sync scheduler tick.
 */

const TICK_MS = 60_000;

declare global {
  var __recoverSchedulerStarted: boolean | undefined;
}

export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  const { assertAuthSecret } = await import("@/lib/env-validation");
  assertAuthSecret();

  const { ensureOwnerSeeded } = await import("@/lib/bootstrap");
  try {
    await ensureOwnerSeeded();
  } catch (err) {
    console.error("owner seeding failed:", err);
  }

  // In-process scheduler. globalThis guard survives dev hot reloads.
  // setInterval fires on the minute whether or not the last tick returned;
  // runGuardedTick is what keeps two from running at once.
  if (!globalThis.__recoverSchedulerStarted) {
    globalThis.__recoverSchedulerStarted = true;
    const { runGuardedTick } = await import("@/lib/sync/scheduler");
    const tick = async () => {
      try {
        await runGuardedTick();
      } catch (err) {
        console.error("scheduler tick failed:", err);
      }
    };
    setInterval(tick, TICK_MS).unref();
    void tick();
  }
}
