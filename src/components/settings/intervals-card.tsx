"use client";

import { useLocale, useMessages } from "@/lib/i18n/client";
import { formatDateTime, formatTime } from "@/lib/i18n/datetime";
import { useActionState, useState, useTransition } from "react";
import {
  connectIntervals,
  disconnectIntervals,
  syncNow,
  setWellnessPollInterval,
  backfillHistory,
  type ActionResult,
} from "@/app/settings/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface Props {
  connection: {
    athleteName: string;
    status: "active" | "error" | "revoked";
    lastSyncAt: string | null;
    lastError: string | null;
    /** null = app default (30). 0 = daily sync only. */
    wellnessPollIntervalMin: number | null;
    lastWellnessPollAt: string | null;
    /** A backfill job is pending or running for this user right now. */
    backfillRunning: boolean;
  } | null;
}

export function IntervalsCard({ connection }: Props) {
  const locale = useLocale();
  const all = useMessages().settings.connectors;
  const m = all.intervals;
  const [connectState, connectAction, connecting] = useActionState<
    ActionResult | null,
    FormData
  >(connectIntervals, null);
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, startTransition] = useTransition();
  // Which of the three actions is running. They share one transition flag, so
  // without this all three buttons would announce themselves while one works
  // — the per-item shape sessions-card established.
  const [busy, setBusy] = useState<string | null>(null);

  /** Runs `fn` as the named action, so only its own button says so. */
  function run(name: string, fn: () => Promise<typeof result>) {
    setBusy(name);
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

  const message = result?.message ?? connectState?.message;
  const messageOk = result?.ok ?? connectState?.ok;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <CardTitle>intervals.icu</CardTitle>
          {connection && (
            <Badge
              variant={
                connection.status === "active" ? "secondary" : "destructive"
              }
            >
              {connection.status === "active"
                ? all.connected
                : connection.status}
            </Badge>
          )}
        </div>
        <CardDescription>
          {connection ? m.connectedIntro(connection.athleteName) : m.intro}
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        {!connection && (
          <form action={connectAction} className="grid gap-3">
            <div className="grid gap-2">
              <Label htmlFor="intervals-api-key">{m.apiKey}</Label>
              <Input
                id="intervals-api-key"
                name="apiKey"
                type="password"
                placeholder={m.apiKeyPlaceholder}
                autoComplete="off"
                required
              />
            </div>
            <Button
              type="submit"
              pending={connecting}
              pendingLabel={m.validating}
            >
              {m.connect}
            </Button>
          </form>
        )}

        {connection && (
          <div className="flex flex-wrap items-center gap-3">
            <Button
              disabled={pending}
              pending={pending && busy === "sync"}
              pendingLabel={m.syncing}
              onClick={() => run("sync", syncNow)}
            >
              {m.syncNow}
            </Button>
            <Button
              variant="outline"
              disabled={pending}
              pending={pending && busy === "disconnect"}
              onClick={() => run("disconnect", disconnectIntervals)}
            >
              {all.disconnect}
            </Button>
            <Button
              variant="outline"
              disabled={pending || connection.backfillRunning}
              pending={pending && busy === "backfill"}
              onClick={() => run("backfill", backfillHistory)}
              // Explicit, because the idle label is already "Backfilling…"
              // when the SERVER has a backfill running — the default would
              // append a second ellipsis to it.
              pendingLabel={m.startingBackfill}
            >
              {connection.backfillRunning ? m.backfilling : m.backfill}
            </Button>
            <div className="flex items-center gap-2">
              <Label htmlFor="wellness-interval" className="text-label">
                {m.wellnessSync}
              </Label>
              <select
                id="wellness-interval"
                className="h-9 rounded-md border border-hairline bg-transparent px-2 text-caption"
                defaultValue={String(connection.wellnessPollIntervalMin ?? 30)}
                disabled={pending}
                onChange={(e) => {
                  const minutes = Number(e.target.value);
                  startTransition(async () =>
                    setResult(await setWellnessPollInterval(minutes))
                  );
                }}
              >
                <option value="0">{m.dailyOnly}</option>
                <option value="60">{m.every(60)}</option>
                <option value="30">{m.every(30)}</option>
                <option value="15">{m.every(15)}</option>
              </select>
            </div>
            {connection.lastWellnessPollAt && (
              <span className="text-label text-ink-muted">
                {m.wellnessChecked(
                  formatTime(connection.lastWellnessPollAt, locale)
                )}
              </span>
            )}
            {connection.lastSyncAt && (
              <span className="text-caption text-muted-foreground">
                {m.lastSync(formatDateTime(connection.lastSyncAt, locale))}
              </span>
            )}
          </div>
        )}

        {connection?.lastError && (
          <p className="text-caption text-destructive">
            {all.lastError(connection.lastError)}
          </p>
        )}
        {message && (
          <p
            role="status"
            className={`text-caption ${messageOk ? "text-muted-foreground" : "text-destructive"}`}
          >
            {message}
          </p>
        )}
      </CardContent>
      <CardFooter className="flex flex-col items-start gap-2">
        <p className="text-label text-muted-foreground">{m.keyNote}</p>
        <p className="text-label text-muted-foreground">{m.backfillNote}</p>
      </CardFooter>
    </Card>
  );
}
