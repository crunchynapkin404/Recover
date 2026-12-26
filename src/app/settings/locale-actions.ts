"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/session";
import { LOCALE_COOKIE, isLocale } from "@/lib/i18n/locale";
import { rememberLocale } from "@/lib/i18n/remember";

const ONE_YEAR_SECS = 60 * 60 * 24 * 365;

/**
 * Stores the athlete's language choice.
 *
 * In a cookie, not in the database, for now: it is read on every request by
 * the root layout before anything else, and a cookie needs no query there.
 * The cost is that the choice is per browser. Work done without a request
 * (the coach's scheduled writing) reads the copy `rememberLocale` keeps.
 */
export async function setLocale(value: string): Promise<void> {
  const user = await requireUser();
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
  // A copy for the coach, which also writes when there is no request.
  await rememberLocale(user.id, value);
  // Every page shows text and dates, so every page is stale.
  revalidatePath("/", "layout");
}
