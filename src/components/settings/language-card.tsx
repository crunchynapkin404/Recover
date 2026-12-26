"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setLocale } from "@/app/settings/locale-actions";
import { useLocale, useMessages } from "@/lib/i18n/client";
import { LOCALES, type Locale } from "@/lib/i18n/locale";
import { PendingButton } from "@/components/ui/pending-button";

/**
 * The language choice. Two options, so two buttons side by side rather than
 * a menu: both are visible, and each is named in its own language so it can
 * be found by someone who cannot read the current one.
 */
export function LanguageCard() {
  const locale = useLocale();
  const m = useMessages();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  // Which button was pressed, so only that one says it is working.
  const [target, setTarget] = useState<Locale | null>(null);

  return (
    <section className="glass rounded-[2rem] p-6">
      <h3 className="label-micro">{m.language.title}</h3>
      <p className="mt-2 text-caption text-ink-muted">
        {m.language.description}
      </p>
      <div
        role="group"
        aria-label={m.language.choose}
        className="mt-4 flex gap-2"
      >
        {LOCALES.map((l) => {
          const current = l === locale;
          return (
            <PendingButton
              key={l}
              type="button"
              lang={l}
              aria-pressed={current}
              pending={pending && target === l}
              disabled={pending}
              onClick={() => {
                if (current) return;
                setTarget(l);
                startTransition(async () => {
                  await setLocale(l);
                  router.refresh();
                });
              }}
              className={`min-h-11 flex-1 rounded-full px-4 text-caption font-bold transition-colors disabled:opacity-60 ${
                current
                  ? "bg-accent text-accent-foreground"
                  : "bg-surface-raised text-ink-secondary hover:text-ink-primary"
              }`}
            >
              {m.language[l]}
            </PendingButton>
          );
        })}
      </div>
    </section>
  );
}
