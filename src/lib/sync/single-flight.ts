/**
 * Runs one thing at a time, by name, across every copy of this module.
 *
 * The scheduler tick was started by a bare `setInterval`, which fires on the
 * minute whether or not the previous tick has returned. The advisory lock in
 * `runSchedulerTick` only covers CLAIMING jobs — it is released when that
 * transaction commits — so everything after it (processing, the morning-brief
 * backstop, the week rollover, the activity poll) could run twice at once as
 * soon as one tick took longer than a minute, which a tick that makes LLM
 * calls easily does. Several of those passes check-then-write, and day
 * adaptation is documented as not idempotent.
 *
 * The state lives on `globalThis` because Next bundles the instrumentation
 * hook and a route handler separately: a module-level variable would be two
 * variables, and /api/cron would not see the interval's tick.
 *
 * `staleAfterMs` is the escape hatch. A run that never settles (a provider
 * fetch with no timeout) would otherwise block every later tick for the life
 * of the process — strictly worse than the overlap this prevents. Past that
 * age a new run is allowed and the old one is reported.
 *
 * In-process only, on purpose: Recover runs as a single container. Two
 * instances would need a database lock held for the whole tick.
 */
type Flights = Map<string, { startedAt: number }>;

declare global {
  var __recoverSingleFlights: Flights | undefined;
}

function flights(): Flights {
  return (globalThis.__recoverSingleFlights ??= new Map());
}

export type SingleFlightResult<T> =
  { ran: true; value: T } | { ran: false; runningForMs: number };

export async function singleFlight<T>(
  name: string,
  fn: () => Promise<T>,
  opts: {
    staleAfterMs: number;
    now?: () => number;
    onStale?: (runningForMs: number) => void;
  }
): Promise<SingleFlightResult<T>> {
  const now = opts.now ?? Date.now;
  const map = flights();
  const current = map.get(name);
  if (current) {
    const runningForMs = now() - current.startedAt;
    if (runningForMs < opts.staleAfterMs) {
      return { ran: false, runningForMs };
    }
    opts.onStale?.(runningForMs);
  }

  const mine = { startedAt: now() };
  map.set(name, mine);
  try {
    return { ran: true, value: await fn() };
  } finally {
    // Only clear our own entry: a stale run that finally settles must not
    // release the slot of the run that replaced it.
    if (map.get(name) === mine) map.delete(name);
  }
}
