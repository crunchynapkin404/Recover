import { cookies } from "next/headers";
import { LOCALE_COOKIE, toLocale, type Locale } from "./locale";
import { messagesFor, type Messages } from "./messages";

/**
 * The locale for this request, for server components and server actions.
 *
 * Read from the athlete's own choice only. The browser's Accept-Language is
 * deliberately NOT consulted yet: until the interface's text is translated,
 * following it would give a Dutch browser Dutch dates inside English
 * sentences. Once there is a language setting to make the choice visible,
 * Accept-Language can become the default for an athlete who has not chosen.
 */
export async function getLocale(): Promise<Locale> {
  const store = await cookies();
  return toLocale(store.get(LOCALE_COOKIE)?.value);
}

/** The interface text for this request. */
export async function getMessages(): Promise<Messages> {
  return messagesFor(await getLocale());
}
