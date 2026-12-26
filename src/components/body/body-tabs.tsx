import { messagesFor } from "@/lib/i18n/messages";
import type { Locale } from "@/lib/i18n/locale";
import { BODY_TABS, type BodyTab } from "@/lib/log-href";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";

/**
 * Body's segmented control. Its treatment used to be kept identical to
 * TrainTabs by hand — "two sibling surfaces whose tab rows looked alike by
 * accident and drifted apart by accident too", as this comment previously
 * put it. Both now render `SegmentedTabs`, so the likeness is structural.
 *
 * What stays here is Body's vocabulary and href builder: every segment
 * carries the rest of the filter state with it (see buildBodyHref).
 */
export function BodyTabs({
  active,
  href,
  locale,
}: {
  active: BodyTab;
  href: (over: { tab?: BodyTab }) => string;
  locale?: Locale;
}) {
  const m = messagesFor(locale).body;
  return (
    <SegmentedTabs
      navLabel={m.sections}
      className="flex-wrap"
      active={active}
      items={BODY_TABS.map((t) => ({
        key: t,
        label: m.tabs[t],
        href: href({ tab: t }),
      }))}
    />
  );
}
