"use client";

import { useMessages } from "@/lib/i18n/client";
import type { Messages } from "@/lib/i18n/messages";
import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { RefreshCw } from "lucide-react";
import { toast } from "sonner";

/** How often to check for a background/webhook-triggered sync while the
 *  dashboard is open. Cheap read, no rate limiting needed server-side. */
const STATUS_POLL_MS = 45_000;

type SyncMessages = Messages["today"]["sync"];

/** Age of the last sync, as minutes plus the unit it should be said in. */
function age(
  iso: string | null
):
  | { unit: "never" | "now"; n?: undefined }
  | { unit: "mins" | "hours" | "days"; n: number } {
  if (!iso) return { unit: "never" };
  const mins = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000));
  if (mins < 1) return { unit: "now" };
  if (mins < 60) return { unit: "mins", n: mins };
  const h = Math.round(mins / 60);
  return h < 24
    ? { unit: "hours", n: h }
    : { unit: "days", n: Math.round(h / 24) };
}

function relative(iso: string | null, m: SyncMessages): string {
  const a = age(iso);
  if (a.n == null) return a.unit === "never" ? m.never : m.justNow;
  if (a.unit === "mins") return m.minsAgo(a.n);
  return a.unit === "hours" ? m.hoursAgo(a.n) : m.daysAgo(a.n);
}

function subscribeNever() {
  return () => {};
}

// True only once hydrated on the client. Relative time reads differently at
// SSR vs. hydration instants, so the server/first-client snapshot (false)
// renders a stable placeholder and only the real client snapshot (true)
// computes it — no setState-in-effect, no hydration mismatch.
function useHasMounted(): boolean {
  return useSyncExternalStore(
    subscribeNever,
    () => true,
    () => false
  );
}

/** Compact "12M" / "NOW" / "NEVER" form for the header micro-label variant. */
function relativeCompact(iso: string | null, m: SyncMessages): string {
  const a = age(iso);
  if (a.n == null) return a.unit === "never" ? m.neverCompact : m.now;
  if (a.unit === "mins") return m.minsCompact(a.n);
  return a.unit === "hours" ? m.hoursCompact(a.n) : m.daysCompact(a.n);
}

export function SyncChip({
  lastSyncAt,
  variant = "chip",
  datePrefix,
}: {
  lastSyncAt: string | null;
  /** "chip" (default) is the bordered pill; "microLabel" is the Today header. */
  variant?: "chip" | "microLabel";
  /** e.g. "Tue Jul 22" — prefixed before "· SYNCED …" in the microLabel. */
  datePrefix?: string;
}) {
  const router = useRouter();
  const m = useMessages().today.sync;
  const [busy, setBusy] = useState(false);
  const [last, setLast] = useState(lastSyncAt);
  const mounted = useHasMounted();

  // Picks up a sync that happened in the background — the Strava webhook or
  // the scheduler tick — without the user clicking anything or reloading.
  useEffect(() => {
    const id = setInterval(async () => {
      try {
        const res = await fetch("/api/sync/status");
        if (!res.ok) return;
        const data = (await res.json()) as { lastSyncAt: string | null };
        if (data.lastSyncAt && data.lastSyncAt !== last) {
          setLast(data.lastSyncAt);
          router.refresh();
        }
      } catch {
        // Silent — the next poll retries.
      }
    }, STATUS_POLL_MS);
    return () => clearInterval(id);
  }, [last, router]);

  async function syncNow() {
    if (busy) return;
    setBusy(true);
    try {
      const res = await fetch("/api/sync/now", { method: "POST" });
      if (res.status === 429) {
        toast.info(m.requested);
      } else if (!res.ok) {
        toast.error(m.failed);
      } else {
        const data = (await res.json()) as { lastSyncAt: string | null };
        setLast(data.lastSyncAt);
        router.refresh();
      }
    } catch {
      toast.error(m.failed);
    } finally {
      setBusy(false);
    }
  }

  // The name starts with the status the button shows and ends with what it
  // does (WCAG 2.5.3, Label in Name): a speech user can say what they see,
  // and a screen reader still hears that it syncs.
  if (variant === "microLabel") {
    const text = `${datePrefix ? `${datePrefix} · ` : ""}${
      busy
        ? m.syncing.toUpperCase()
        : m.syncedShort(mounted ? relativeCompact(last, m) : "…").toUpperCase()
    }`;
    return (
      <button
        onClick={syncNow}
        disabled={busy}
        aria-label={`${text}, ${m.syncNow}`}
        className="text-left text-label font-bold uppercase tracking-[0.14em] text-ink-muted transition-colors hover:text-ink-secondary"
      >
        {text}
      </button>
    );
  }

  const status = busy ? m.syncing : m.synced(mounted ? relative(last, m) : "…");

  return (
    <button
      onClick={syncNow}
      disabled={busy}
      aria-label={`${status}, ${m.syncNow}`}
      className="flex items-center gap-2 rounded-full border border-hairline px-3 py-1.5 text-label font-bold uppercase tracking-widest text-ink-muted transition-colors hover:text-ink-secondary"
    >
      <RefreshCw className={`size-3 ${busy ? "animate-spin" : ""}`} />
      <span>{status}</span>
    </button>
  );
}
