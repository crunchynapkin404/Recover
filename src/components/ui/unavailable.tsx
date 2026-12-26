import { messagesFor } from "@/lib/i18n/messages";
import { phrase } from "@/lib/i18n/phrases";
import type { Locale } from "@/lib/i18n/locale";
import Link from "next/link";
import { CircleDashed } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import type { Unavailable as UnavailableState } from "@/lib/uncertainty";

/**
 * The sentence for a figure that cannot be shown. English unless a locale is
 * given: the coach and the MCP tools call this too, and they stay English.
 */
export function unavailableMessage(
  state: UnavailableState,
  locale?: Locale
): string {
  const m = messagesFor(locale).unavailable;
  switch (state.kind) {
    case "calibrating":
      return m.calibrating(state.have, state.need, m.units[state.unit]);
    case "missing_input":
      return m.needs(phrase(state.needs, locale));
    case "not_applicable":
      return phrase(state.why, locale);
  }
}

/** Inline by default; pass `full` for a full-panel empty-state treatment. */
export function Unavailable({
  state,
  full = false,
  locale,
}: {
  state: UnavailableState;
  full?: boolean;
  locale?: Locale;
}) {
  const text = unavailableMessage(state, locale);
  const fix = state.kind === "missing_input" ? state.fix : undefined;

  if (full) {
    // `full` used to render the message ALONE and silently drop `state.fix`,
    // so a caller could hand the component a fix and watch it disappear. All
    // three first-run screens (Train, Body, Coach) worked around it by
    // hand-rendering the link as a sibling — which meant the label and the
    // href each existed twice per site, in the state object and again in the
    // markup, free to drift apart. Rendering it here is the honest fix; the
    // three workarounds are gone.
    //
    // The action sits BELOW the panel rather than inside it, matching
    // PlanEmpty — the house pattern for an empty state that offers one. The
    // filled treatment (rather than PlanEmpty's text link) is deliberate:
    // on a first-run screen this is the only thing to do.
    if (!fix) return <EmptyState icon={CircleDashed} message={text} />;
    return (
      <div className="space-y-4">
        <EmptyState icon={CircleDashed} message={text} />
        <Link
          href={fix.href}
          className="inline-flex items-center justify-center gap-2 rounded-2xl bg-accent px-6 py-3 font-bold text-accent-foreground transition-colors hover:bg-accent/90"
        >
          {phrase(fix.label, locale)}
        </Link>
      </div>
    );
  }

  return (
    <span data-slot="unavailable" className="text-ink-secondary">
      {text}
      {fix && (
        <>
          {" "}
          <Link href={fix.href} className="underline">
            {phrase(fix.label, locale)}
          </Link>
        </>
      )}
    </span>
  );
}
