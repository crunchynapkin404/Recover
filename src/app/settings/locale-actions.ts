"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/session";
import { LOCALE_COOKIE, isLocale } from "@/lib/i18n/locale";

const ONE_YEAR_SECS = 60 * 60 * 24 * 365;

/**
 * Stores the athlete's language choice.
 *
 * In a cookie, not in the database, for now: it is read on every request by
 * the root layout before anything else, and a cookie needs no query there.
 * The cost is that the choice is per browser, and that work done without a
 * request (the coach's scheduled writing, push notifications) cannot see it.
 * A stored preference belongs with the time-zone preference, which is the
 * same kind of per-athlete setting and is being added separately.
 */
export async function setLocale(value: string): Promise<void> {
  await requireUser();
  if (!isLocale(value)) return;
  const store = await cookies();
  store.set(LOCALE_COOKIE, value, {
    path: "/",
    maxAge: ONE_YEAR_SECS,
    sameSite: "lax",
    httpOnly: true,
    // No `secure`: a self-hosted instance is often reached over plain http
    // on a home network, where a secure cookie would silently never be set.
    // A language preference is not a secret.
  });
  // Every page shows text and dates, so every page is stale.
  revalidatePath("/", "layout");
}
