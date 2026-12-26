import type { Locale } from "@/lib/i18n/locale";
import { messagesFor } from "@/lib/i18n/messages";
import { CloudOff, LineChart } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";

/**
 * The stream-chart section's "no data" branch. `reason` distinguishes a
 * true absence of stream data from a transient fetch failure — the summary
 * stats above are still accurate in the latter case, so the copy says so.
 */
export function StreamDataEmpty({
  reason,
  locale,
}: {
  reason?: "unavailable" | "fetch_failed";
  locale?: Locale;
}) {
  const m = messagesFor(locale).activity;
  if (reason === "fetch_failed") {
    return <EmptyState icon={CloudOff} message={m.streamsFailed} />;
  }
  return <EmptyState icon={LineChart} message={m.noStreams} />;
}
