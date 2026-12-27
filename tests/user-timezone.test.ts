import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { isValidTimezone, serverTimezone } from "@/lib/timezone";
import { getUserTimezone, setUserTimezone } from "@/lib/user-timezone";

const hasDb = !!process.env.DATABASE_URL;
const USER = "user-timezone-test";

describe("isValidTimezone", () => {
  it("accepts IANA names and rejects the rest", () => {
    expect(isValidTimezone("Europe/Amsterdam")).toBe(true);
    expect(isValidTimezone("UTC")).toBe(true);
    expect(isValidTimezone("Mars/Olympus_Mons")).toBe(false);
    expect(isValidTimezone("")).toBe(false);
    expect(isValidTimezone(null)).toBe(false);
  });
});

describe.skipIf(!hasDb)("a stored zone per athlete", () => {
  beforeAll(async () => {
    const { db, schema } = await import("@/lib/db");
    await db.delete(schema.users).where(eq(schema.users.id, USER));
    await db
      .insert(schema.users)
      .values({ id: USER, name: "Zone", email: `${USER}@example.test` });
  });

  afterAll(async () => {
    const { db, schema } = await import("@/lib/db");
    await db.delete(schema.users).where(eq(schema.users.id, USER));
  });

  it("falls back to the server's zone when none is stored", async () => {
    expect(await getUserTimezone(USER)).toBe(serverTimezone());
  });

  it("answers the stored zone once one is set, and the server's again when cleared", async () => {
    expect(await setUserTimezone(USER, "Pacific/Auckland")).toBe(true);
    expect(await getUserTimezone(USER)).toBe("Pacific/Auckland");
    expect(await setUserTimezone(USER, null)).toBe(true);
    expect(await getUserTimezone(USER)).toBe(serverTimezone());
  });

  it("refuses a name that is not a zone and keeps what was stored", async () => {
    await setUserTimezone(USER, "Europe/Amsterdam");
    expect(await setUserTimezone(USER, "Not/AZone")).toBe(false);
    expect(await getUserTimezone(USER)).toBe("Europe/Amsterdam");
    await setUserTimezone(USER, null);
  });

  it("answers the server's zone for an athlete it cannot find", async () => {
    expect(await getUserTimezone("no-such-user")).toBe(serverTimezone());
  });
});
