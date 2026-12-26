import { DEFAULT_LOCALE, type Locale } from "../locale";
import { en, type Messages } from "./en";
import { nl } from "./nl";

const MESSAGES: Record<Locale, Messages> = { en, nl };

/** The interface text for a locale. English when none is given. */
export function messagesFor(locale: Locale = DEFAULT_LOCALE): Messages {
  return MESSAGES[locale];
}

export type { Messages };
