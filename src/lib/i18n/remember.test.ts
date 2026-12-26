import { describe, expect, it, vi } from "vitest";

const { where, set, update } = vi.hoisted(() => {
  const where = vi.fn().mockResolvedValue(undefined);
  const set = vi.fn(() => ({ where }));
  const update = vi.fn(() => ({ set }));
  return { where, set, update };
});

vi.mock("@/lib/db", async () => {
  const schema =
    await vi.importActual<typeof import("@/lib/db/schema")>("@/lib/db/schema");
  return { db: { update }, schema };
});

import { rememberLocale } from "./remember";

describe("rememberLocale", () => {
  it("writes the interface language to the coach settings row", async () => {
    await rememberLocale("user_1", "nl");
    expect(update).toHaveBeenCalledTimes(1);
    expect(set).toHaveBeenCalledWith({ uiLocale: "nl" });
    expect(where).toHaveBeenCalledTimes(1);
  });
});
