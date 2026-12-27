/**
 * The athlete's stored timezone. Server-only: it reads the database, so it is
 * kept out of `src/lib/timezone.ts`, which the browser bundle also uses.
 */
import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { isValidTimezone, serverTimezone } from "@/lib/timezone";

// A request asks for the same athlete's zone many times and the scheduler asks
// every tick, so the stored value is remembered briefly. `setUserTimezone`
// clears its own entry; another process sees a change within the TTL.
const ZONE_TTL_MS = 60_000;
const zoneCache = new Map<string, { zone: string | null; at: number }>();

/**
 * The zone to use for this athlete: the one stored on their user row
 * (`users.timezone`), or the server's when none is stored or the stored name
 * is not a zone this runtime knows. Never throws: a failed lookup answers the
 * server's zone, which is what every caller did before zones were stored.
 */
export async function getUserTimezone(userId: string): Promise<string> {
  const hit = zoneCache.get(userId);
  if (hit && Date.now() - hit.at < ZONE_TTL_MS) {
    return hit.zone ?? serverTimezone();
  }
  let zone: string | null = null;
  try {
    const row = await db.query.users.findFirst({
      where: eq(schema.users.id, userId),
      columns: { timezone: true },
    });
    zone = isValidTimezone(row?.timezone) ? row.timezone : null;
  } catch {
    return serverTimezone();
  }
  zoneCache.set(userId, { zone, at: Date.now() });
  return zone ?? serverTimezone();
}

/**
 * Store the athlete's zone, or clear it with null (back to the server's).
 * Answers false, and stores nothing, for a name that is not a zone.
 */
export async function setUserTimezone(
  userId: string,
  timeZone: string | null
): Promise<boolean> {
  if (timeZone !== null && !isValidTimezone(timeZone)) return false;
  await db
    .update(schema.users)
    .set({ timezone: timeZone, updatedAt: new Date() })
    .where(eq(schema.users.id, userId));
  zoneCache.delete(userId);
  return true;
}
