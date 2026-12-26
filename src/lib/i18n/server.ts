import { cookies, headers } from "next/headers";
import {
  LOCALE_COOKIE,
  isLocale,
  localeFromAcceptLanguage,
  type Locale,
} from "./locale";
import { messagesFor, type Messages } from "./messages";

/**
 * The locale for this request, for server components and server actions.
 *
 * The athlete's own choice (Settings → App → Language, kept in a cookie)
 * always wins. Without one, the browser's Accept-Language decides, so a
 * Dutch browser gets Dutch from the first visit, including the sign-in page
 * where there is no setting to reach yet. Following the browser waited
 * until every screen was translated: before that it would have put Dutch
 * dates inside English sentences.
 */
export async function getLocale(): Promise<Locale> {
  const store = await cookies();
  const chosen = store.get(LOCALE_COOKIE)?.value;
  if (isLocale(chosen)) return chosen;
  return localeFromAcceptLanguage((await headers()).get("accept-language"));
}

/** The interface text for this request. */
export async function getMessages(): Promise<Messages> {
  return messagesFor(await getLocale());
}
