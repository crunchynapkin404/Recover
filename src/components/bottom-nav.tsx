"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_ITEMS, isNavActive } from "@/lib/nav-items";
import { useMessages } from "@/lib/i18n/client";

export function BottomNav() {
  const pathname = usePathname();
  const m = useMessages();

  return (
    <nav className="glass-no-hover fixed bottom-8 left-1/2 z-50 flex w-[calc(100%-48px)] max-w-sm -translate-x-1/2 items-center justify-between rounded-[2.5rem] border border-hairline bg-surface-base px-2.5 py-3 shadow-2xl backdrop-blur-2xl lg:hidden">
      {NAV_ITEMS.map(({ href, key, icon: Icon }) => {
        const label = m.nav[key];
        const active = isNavActive(href, pathname);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`relative flex flex-col items-center gap-1 px-1 transition-[color,scale] active:scale-90 ${
              active
                ? "text-ink-primary"
                : "text-ink-muted hover:text-ink-primary"
            }`}
          >
            <Icon className="size-6" strokeWidth={1.5} />
            {/* Padding is this tight for Dutch: "Vandaag Training Coach
                Lichaam Instellingen" is 62px wider than the English row and
                has to fit a 360pt phone at the 12px floor. */}
            {/* No uppercase/tracking here: the 12px floor (text-label) made
                that combination overflow the nav at 320-375pt (review C3).
                The design reference (v0.99-train.html:1020-1023) specifies
                this size with neither transform applied. */}
            <span className="text-label font-bold">{label}</span>
            {active && <span className="nav-active-dot" />}
          </Link>
        );
      })}
    </nav>
  );
}
