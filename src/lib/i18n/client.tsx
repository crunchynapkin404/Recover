"use client";
import { phrase } from "./phrases";

import { createContext, useContext } from "react";
import { DEFAULT_LOCALE, type Locale } from "./locale";
import { messagesFor, type Messages } from "./messages";

const LocaleContext = createContext<Locale>(DEFAULT_LOCALE);

/**
 * Hands the request's locale to client components. Mounted once, in the root
 * layout, with the value the server resolved — so a client component formats
 * a date with the same locale on the server render and after hydration,
 * instead of the server's default on one side and the browser's on the other.
 */
export function LocaleProvider({
  locale,
  children,
}: {
  locale: Locale;
  children: React.ReactNode;
}) {
  return (
    <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>
  );
}

export function useLocale(): Locale {
  return useContext(LocaleContext);
}

/** The interface text in the request's locale, for client components. */
export function useMessages(): Messages {
  return messagesFor(useContext(LocaleContext));
}

/**
 * Translates what a server action answered. Actions write English sentences
 * (`src/lib/i18n/phrases.ts` holds the Dutch); a form passes the answer
 * through this where it shows it. Anything that is not a known sentence, and
 * anything that is not a string, comes back unchanged.
 */
export function useSay(): <T extends string | null | undefined>(text: T) => T {
  const locale = useLocale();
  return <T extends string | null | undefined>(text: T): T =>
    typeof text === "string" ? (phrase(text, locale) as T) : text;
}
