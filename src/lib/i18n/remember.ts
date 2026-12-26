import { and, eq, sql } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import type { Locale } from "./locale";

/**
 * Keeps a copy of the interface language where the coach can read it.
 *
 * The interface takes its language from a cookie, or from the browser when
 * there is none, and neither exists when the coach writes on a schedule.
 * With the coach's language on "auto", this copy is what the morning brief
 * and the reviews are written in.
 *
 * One UPDATE that matches nothing when the stored value is already right,
 * so calling it on a page render costs a single indexed lookup and writes
 * only when the athlete's language actually changed. An athlete without
 * coach settings has no row, and no coach to tell.
 */
export async function rememberLocale(
  userId: string,
  locale: Locale
): Promise<void> {
  await db
    .update(schema.llmSettings)
    .set({ uiLocale: locale })
    .where(
      and(
        eq(schema.llmSettings.userId, userId),
        sql`${schema.llmSettings.uiLocale} IS DISTINCT FROM ${locale}`
      )
    );
}
