import { afterAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { hashToken } from "@/lib/mcp/token-auth";
import { POST } from "@/app/api/connections/apple-health/ingest/route";

function reqWithBody(body: string, headers: Record<string, string> = {}) {
  return new Request("http://localhost/api/connections/apple-health/ingest", {
    method: "POST",
    headers: { "x-recover-token": "no-such-token", ...headers },
    body,
  });
}

// requires Postgres; skips without DATABASE_URL.
const hasDb =
  !!process.env.DATABASE_URL && process.env.DATABASE_DRIVER === "pg";

const USER = "test-apple-ingest-hardening-user";
const TOKEN = "test-apple-ingest-hardening-token";

describe("apple ingest hardening", () => {
  afterAll(async () => {
    if (!hasDb) return;
    const { db, schema } = await import("@/lib/db");
    await db.delete(schema.users).where(eq(schema.users.id, USER));
  });

  // The cap needs a caller the route will read a body for, so this seeds a
  // real ingest token: since 2026-12-26 the token is resolved BEFORE the body
  // is read (an unknown token gets 401 and no buffering — pinned in
  // tests/audit-v0122-fixes.test.ts).
  it.skipIf(!hasDb)(
    "rejects an oversized body even when content-length lies",
    async () => {
      const { db, schema } = await import("@/lib/db");
      await db
        .insert(schema.users)
        .values({
          id: USER,
          name: "Apple Ingest Hardening Test",
          email: "apple-ingest-hardening@example.invalid",
        })
        .onConflictDoNothing();
      await db
        .insert(schema.connections)
        .values({
          userId: USER,
          provider: "apple_health",
          // Never decrypted on this path; the route only matches the hash.
          encryptedAccessToken: "unused",
          externalAthleteId: hashToken(TOKEN),
        })
        .onConflictDoNothing();

      // 51 MB body, but claim it's tiny.
      const big = "x".repeat(51 * 1024 * 1024);
      const res = await POST(
        reqWithBody(big, { "content-length": "10", "x-recover-token": TOKEN })
      );
      expect(res.status).toBe(413);
    }
  );

  // Small body + bad token reaches the token DB lookup before failing.
  it.skipIf(!hasDb)("sets no-referrer and no-store on responses", async () => {
    const res = await POST(reqWithBody("{}"));
    expect(res.headers.get("Referrer-Policy")).toBe("no-referrer");
    expect(res.headers.get("Cache-Control")).toBe("no-store");
  });
});
