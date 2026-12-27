"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/session";
import { setUserTimezone } from "@/lib/user-timezone";

/**
 * Stores the athlete's timezone, or clears it with an empty value (back to
 * the server's zone). A name that is not a zone is ignored: the only way to
 * send one is to bypass the menu.
 */
export async function setTimezone(value: string): Promise<void> {
  const user = await requireUser();
  const stored = await setUserTimezone(user.id, value === "" ? null : value);
  if (!stored) return;
  // "Today" is on every page, so every page is stale.
  revalidatePath("/", "layout");
}
