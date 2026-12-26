import { messagesFor } from "@/lib/i18n/messages";
import { formatNumber } from "@/lib/i18n/datetime";
import { getLocale } from "@/lib/i18n/server";
import { requireUser } from "@/lib/session";
import { getUsageSummary } from "@/lib/llm-usage";

export async function LlmUsageCard() {
  const locale = await getLocale();
  const user = await requireUser();
  const now = new Date();
  const thisMonth = await getUsageSummary(user.id, now);
  const prevMonth = await getUsageSummary(
    user.id,
    new Date(now.getFullYear(), now.getMonth() - 1, 15)
  );
  const total = (rows: typeof thisMonth) =>
    rows.reduce(
      (s, r) => ({ in: s.in + r.inputTokens, out: s.out + r.outputTokens }),
      { in: 0, out: 0 }
    );
  const t = total(thisMonth);
  const p = total(prevMonth);
  const m = messagesFor(locale).settings.usage;
  return (
    <section className="glass rounded-[2rem] p-6">
      <h3 className="label-micro">{m.title}</h3>
      <p className="mt-2 text-caption text-ink-muted">{m.intro}</p>
      {thisMonth.length === 0 && prevMonth.length === 0 ? (
        <p className="mt-4 text-label text-ink-muted">{m.none}</p>
      ) : (
        <div className="mt-4 space-y-3 text-label">
          <p className="text-ink-secondary">
            {m.thisMonth(
              formatNumber(t.in, locale),
              formatNumber(t.out, locale)
            )}
            {p.in + p.out > 0 && (
              <span className="text-ink-muted">
                {m.lastMonth(
                  formatNumber(p.in, locale),
                  formatNumber(p.out, locale)
                )}
              </span>
            )}
          </p>
          <div className="space-y-1">
            {thisMonth
              .sort((a, b) => b.inputTokens - a.inputTokens)
              .map((r) => (
                <div
                  key={`${r.model}-${r.purpose}`}
                  className="flex justify-between text-ink-muted"
                >
                  <span>
                    {r.model} · {r.purpose} ({r.calls}×)
                  </span>
                  <span>
                    {formatNumber(r.inputTokens, locale)} /{" "}
                    {formatNumber(r.outputTokens, locale)}
                  </span>
                </div>
              ))}
          </div>
        </div>
      )}
    </section>
  );
}
