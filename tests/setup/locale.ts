import { vi } from "vitest";

/**
 * `getLocale()` reads the locale cookie through `next/headers`, which only
 * exists inside a request. The page and server-component suites render those
 * components directly, with no request around them, so every one of them
 * would die on "`cookies` was called outside a request scope" before reaching
 * the thing it tests.
 *
 * This gives them English, the default a request without the cookie gets too.
 * A suite that wants Dutch passes `locale` to the function or component under
 * test (they all take it), or overrides this mock in its own file. The cookie
 * parsing itself is plain code in `src/lib/i18n/locale.ts` and is tested
 * there, unmocked.
 */
vi.mock("@/lib/i18n/server", async () => {
  const { messagesFor } = await import("@/lib/i18n/messages");
  return {
    getLocale: async () => "en" as const,
    getMessages: async () => messagesFor("en"),
  };
});
