import { messagesFor } from "@/lib/i18n/messages";
import type { Locale } from "@/lib/i18n/locale";
import { PlusCircle } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";

/** Shown above the log form when the user has never logged a manual activity. */
export function ActivityLogEmpty({ locale }: { locale?: Locale }) {
  const m = messagesFor(locale).activity.log;
  return <EmptyState icon={PlusCircle} message={m.empty} />;
}
