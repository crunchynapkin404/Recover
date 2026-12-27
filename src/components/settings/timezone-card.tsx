"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setTimezone } from "@/app/settings/timezone-actions";
import { useMessages } from "@/lib/i18n/client";
import { PendingButton } from "@/components/ui/pending-button";

/**
 * The athlete's timezone: which calendar day "today" is, and on whose clock
 * the morning sync and brief run.
 *
 * The first choice follows the server, which is what everyone had before a
 * zone could be stored. The second is the zone of the device in hand, offered
 * by name so that picking it needs no search through the list.
 */
export function TimezoneCard({
  stored,
  serverZone,
  zones,
}: {
  /** The zone on the athlete's row, or null when none is stored. */
  stored: string | null;
  serverZone: string;
  /** Every zone the server can compute with, so the list cannot offer one
   *  the action would refuse. */
  zones: string[];
}) {
  const m = useMessages();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [value, setValue] = useState(stored ?? "");
  // Known only in the browser; empty on the server and on first paint.
  const [deviceZone, setDeviceZone] = useState<string | null>(null);
  useEffect(() => {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the browser's zone does not exist during server render
    if (zones.includes(zone)) setDeviceZone(zone);
  }, [zones]);

  const offerDevice =
    deviceZone != null && deviceZone !== value && deviceZone !== serverZone;

  function save(next: string) {
    setValue(next);
    startTransition(async () => {
      await setTimezone(next);
      router.refresh();
    });
  }

  return (
    <section className="glass rounded-[2rem] p-6">
      <h3 className="label-micro">{m.timezone.title}</h3>
      <p className="mt-2 text-caption text-ink-muted">
        {m.timezone.description}
      </p>
      <label htmlFor="timezone" className="field-label mt-4 block">
        {m.timezone.choose}
      </label>
      <select
        id="timezone"
        name="timezone"
        value={value}
        disabled={pending}
        onChange={(e) => save(e.target.value)}
        className="border-input bg-background mt-2 flex h-11 w-full rounded-md border px-3 text-caption disabled:opacity-60"
      >
        <option value="">{m.timezone.server(serverZone)}</option>
        {zones.map((z) => (
          <option key={z} value={z}>
            {z.replaceAll("_", " ")}
          </option>
        ))}
      </select>
      {offerDevice && (
        <PendingButton
          type="button"
          pending={pending}
          disabled={pending}
          onClick={() => save(deviceZone)}
          className="mt-3 min-h-11 rounded-full bg-surface-raised px-4 text-caption font-bold text-ink-secondary transition-colors hover:text-ink-primary disabled:opacity-60"
        >
          {m.timezone.useDevice(deviceZone.replaceAll("_", " "))}
        </PendingButton>
      )}
    </section>
  );
}
