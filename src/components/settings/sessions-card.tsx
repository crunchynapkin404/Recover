"use client";

import { useLocale } from "@/lib/i18n/client";
import { formatDateTimeFull } from "@/lib/i18n/datetime";
import { useState, useTransition } from "react";
import {
  revokeSession,
  signOutOtherSessions,
} from "@/app/settings/session-actions";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export interface SessionRow {
  id: string;
  device: string;
  ipAddress: string | null;
  createdAt: string;
  updatedAt: string;
  isCurrent: boolean;
}

interface Props {
  sessions: SessionRow[];
}

export function SessionsCard({ sessions }: Props) {
  const locale = useLocale();
  const formatWhen = (iso: string) => formatDateTimeFull(iso, locale);
  const [pending, startTransition] = useTransition();
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [result, setResult] = useState<string | null>(null);

  const otherCount = sessions.filter((s) => !s.isCurrent).length;

  function handleRevoke(id: string) {
    setPendingId(id);
    startTransition(async () => {
      const res = await revokeSession(id);
      setResult(res.message);
      setPendingId(null);
    });
  }

  function handleSignOutOthers() {
    setPendingId("__others__");
    startTransition(async () => {
      const res = await signOutOtherSessions();
      setResult(res.message);
      setPendingId(null);
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Active Sessions</CardTitle>
        <CardDescription>
          Devices currently signed in to your account. If you don&apos;t
          recognize one, revoke it.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        <div className="grid gap-2">
          {sessions.map((s) => (
            <div
              key={s.id}
              className="flex items-center justify-between rounded-md border px-3 py-2"
            >
              <div className="flex flex-col gap-1">
                <span className="flex items-center gap-2 text-caption font-medium">
                  {s.device}
                  {s.isCurrent && (
                    <Badge variant="secondary">This device</Badge>
                  )}
                </span>
                <span className="text-muted-foreground text-label">
                  {s.ipAddress ? `${s.ipAddress} · ` : ""}
                  Last active {formatWhen(s.updatedAt)} · Signed in{" "}
                  {formatWhen(s.createdAt)}
                </span>
              </div>
              {!s.isCurrent && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleRevoke(s.id)}
                  disabled={pending}
                  pending={pending && pendingId === s.id}
                  pendingLabel="Revoking…"
                  className="text-destructive shrink-0"
                >
                  Revoke
                </Button>
              )}
            </div>
          ))}
          {sessions.length === 0 && (
            <p className="text-muted-foreground text-caption">
              No active sessions found.
            </p>
          )}
        </div>

        {otherCount > 0 && (
          <div className="border-t pt-3">
            <Button
              variant="outline"
              size="sm"
              onClick={handleSignOutOthers}
              disabled={pending}
              pending={pending && pendingId === "__others__"}
              pendingLabel="Signing out…"
              className="text-destructive"
            >
              {`Sign out everywhere else (${otherCount})`}
            </Button>
            <p className="text-muted-foreground mt-1 text-label">
              Ends every session except this one — this device stays signed in.
            </p>
          </div>
        )}

        {result && (
          <p className="text-muted-foreground text-caption">{result}</p>
        )}
      </CardContent>
    </Card>
  );
}
