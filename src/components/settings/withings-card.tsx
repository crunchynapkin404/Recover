"use client";

import { useMessages } from "@/lib/i18n/client";
import { useState, useTransition } from "react";
import { PendingButton } from "@/components/ui/pending-button";
import {
  withingsDisconnect,
  withingsSyncNow,
  type ActionResult,
} from "@/app/settings/withings-actions";
import {
  ConnectorCard,
  connectorPillClass,
  connectorGhostClass,
  connectorCtaClass,
  connectorBadgeClass,
  mechanismNoteId,
  connectErrorMessage,
} from "./connector-card";

interface Props {
  configured: boolean; // WITHINGS_CLIENT_ID/SECRET present server-side
  connection: {
    status: string;
    lastSyncAt: string | null;
    lastError: string | null;
  } | null;
  errorParam?: string;
}

export function WithingsCard({ configured, connection, errorParam }: Props) {
  const m = useMessages().settings.connectors;
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, startTransition] = useTransition();
  // Sync and Disconnect share one transition flag; without a name, both would
  // announce themselves while one works.
  const [busy, setBusy] = useState<string | null>(null);

  function run(action: string, fn: () => Promise<ActionResult>) {
    setBusy(action);
    startTransition(async () => {
      try {
        setResult(await fn());
      } finally {
        // finally, not a trailing call: an action that throws would otherwise
        // strand its button in the pending label for the rest of the session.
        setBusy(null);
      }
    });
  }

  const status =
    errorParam || result || connection?.lastError
      ? {
          ok: result?.ok ?? false,
          message:
            result?.message ??
            connectErrorMessage(
              m,
              errorParam,
              "Withings",
              "WITHINGS_CLIENT_ID/SECRET"
            ) ??
            m.lastError(connection?.lastError),
        }
      : null;

  return (
    <ConnectorCard
      name="Withings"
      tone="withings"
      glyph="⚖"
      subtitle={connection ? m.connected : m.withings.brings}
      // Only while it is genuinely connectable: with the client id unset
      // the action is a "Set X_CLIENT_ID" badge, and describing a redirect
      // the athlete cannot start would be worse than saying nothing.
      mechanism={!connection && configured ? "redirect" : null}
      status={status}
      actions={
        connection ? (
          <div className="flex gap-2">
            <PendingButton
              type="button"
              disabled={pending}
              pending={pending && busy === "sync"}
              onClick={() => run("sync", withingsSyncNow)}
              className={connectorPillClass}
            >
              {m.sync}
            </PendingButton>
            <PendingButton
              type="button"
              disabled={pending}
              pending={pending && busy === "disconnect"}
              onClick={() => run("disconnect", withingsDisconnect)}
              className={connectorGhostClass}
            >
              {m.disconnect}
            </PendingButton>
          </div>
        ) : configured ? (
          <a
            href="/api/connections/withings"
            aria-describedby={mechanismNoteId("Withings")}
            className={connectorCtaClass}
          >
            {m.connect}
          </a>
        ) : (
          <span className={connectorBadgeClass}>
            {m.setEnv("WITHINGS_CLIENT_ID")}
          </span>
        )
      }
    />
  );
}
