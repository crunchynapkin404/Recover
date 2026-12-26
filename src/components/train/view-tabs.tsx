import { messagesFor } from "@/lib/i18n/messages";
import { formatMonthYear } from "@/lib/i18n/datetime";
import type { Locale } from "@/lib/i18n/locale";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import type { LogHref } from "@/lib/log-href";

function currentYm(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

/** Trailing 6 months including the current one, oldest first. */
function recentMonths(): string[] {
  const out: string[] = [];
  const d = new Date();
  d.setDate(1);
  for (let i = 5; i >= 0; i--) {
    const m = new Date(d.getFullYear(), d.getMonth() - i, 1);
    out.push(`${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, "0")}`);
  }
  return out;
}

export function ViewTabs({
  active,
  month,
  href,
  locale,
}: {
  active: "today" | "week" | "month";
  month: string;
  href: LogHref;
  locale?: Locale;
}) {
  const m = messagesFor(locale).train.history.views;
  const views = [
    ["today", m.today],
    ["week", m.week],
    ["month", m.month],
  ] as const;

  // One control for every row of choices on this screen: the period and the
  // month are the same SegmentedTabs the section tabs above and the sport
  // filter below use. They used to be three hand-rolled rows in three
  // treatments (full-width uppercase, bare text links 21px tall, uppercase
  // pills), which read as four kinds of control on one phone screen.
  return (
    <div className="mb-2 space-y-2">
      <SegmentedTabs
        active={active}
        items={views.map(([v, label]) => ({
          key: v,
          label,
          href: href({ view: v }),
        }))}
      />
      {active === "month" && (
        <SegmentedTabs
          size="pill"
          className="hide-scrollbar -mx-6 overflow-x-auto px-6 py-2"
          active={month}
          // Newest first: six pills are wider than a phone, and oldest-first
          // put the current month, the one this opens on, off-screen right.
          items={[...recentMonths()].reverse().map((ym) => ({
            key: ym,
            label: formatMonthYear(`${ym}-01`, locale),
            href: href({ view: "month", month: ym }),
          }))}
        />
      )}
    </div>
  );
}

export { currentYm };
