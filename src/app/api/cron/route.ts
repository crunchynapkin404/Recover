import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { runGuardedTick } from "@/lib/sync/scheduler";

export const dynamic = "force-dynamic";

/** Constant-time secret comparison (hash first so lengths always match). */
function secretsMatch(provided: string, expected: string): boolean {
  const a = createHash("sha256").update(provided).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}

/**
 * Runs one scheduler tick on demand. The in-process interval already ticks
 * every minute, so nothing needs this; it stays as a way to force a tick from
 * outside (an external cron, a monitor). Guarded by CRON_SECRET. Answers
 * `{ skipped: true }` when a tick is already running rather than starting a
 * second one beside it.
 */
export async function POST(req: Request) {
  const secret = process.env.CRON_SECRET;
  const provided = req.headers.get("authorization")?.replace(/^Bearer /, "");
  if (!secret || !provided || !secretsMatch(provided, secret)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  return NextResponse.json(await runGuardedTick());
}
