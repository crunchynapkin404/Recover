import { messagesFor } from "@/lib/i18n/messages";
import type { Locale } from "@/lib/i18n/locale";
import Link from "next/link";
import { ClipboardList } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";

/** No active training plan — the page's true "no data" state. */
export function PlanEmpty({ locale }: { locale?: Locale }) {
  const m = messagesFor(locale).train.week;
  return (
    <div className="space-y-4">
      <EmptyState icon={ClipboardList} message={m.noPlan} />
      <Link
        href="/coach"
        className="block text-center text-caption font-bold text-accent"
      >
        {m.talkToCoach}
      </Link>
    </div>
  );
}
