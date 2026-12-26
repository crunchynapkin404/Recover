"use client";

import { useMessages } from "@/lib/i18n/client";

/**
 * First in the tab order, visible only on focus. Every page's main region
 * carries id="main-content" — AppShell's own, and the two `noChrome` pages
 * (Today, Coach) on the one they render.
 *
 * A client component only so it can read the athlete's language; AppShell
 * itself stays a plain synchronous component.
 */
export function SkipLink() {
  const m = useMessages();
  return (
    <a
      href="#main-content"
      className="sr-only rounded-full bg-accent px-4 py-2 text-caption font-bold text-accent-foreground focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70]"
    >
      {m.nav.skipToContent}
    </a>
  );
}
