"use client";

import { useLocale, useMessages, useSay } from "@/lib/i18n/client";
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
  const say = useSay();
  const locale = useLocale();
  const m = useMessages().settings.sessions;
  const formatWhen = (iso: string) => formatDateTimeFull(iso, locale);
  const [pending, startTransition] = useTransition();
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [result, setResult] = useState<string | null>(null);

  const otherCount = sessions.filter((s) => !s.isCurrent).length;

  function handleRevoke(id: string) {
    setPendingId(id);
    startTransition(async () => {
      const res = await revokeSession(id);
      setResult(say(res.message));
      setPendingId(null);
    });
  }

  function handleSignOutOthers() {
    setPendingId("__others__");
    startTransition(async () => {
      const res = await signOutOtherSessions();
      setResult(say(res.message));
      setPendingId(null);
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{m.title}</CardTitle>
        <CardDescription>{m.intro}</CardDescription>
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
                    <Badge variant="secondary">{m.thisDevice}</Badge>
                  )}
                </span>
                <span className="text-muted-foreground text-label">
                  {s.ipAddress ? `${s.ipAddress} · ` : ""}
                  {m.activity(formatWhen(s.updatedAt), formatWhen(s.createdAt))}
                </span>
              </div>
              {!s.isCurrent && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleRevoke(s.id)}
                  disabled={pending}
                  pending={pending && pendingId === s.id}
                  pendingLabel={m.revoking}
                  className="text-destructive shrink-0"
                >
                  {m.revoke}
                </Button>
              )}
            </div>
          ))}
          {sessions.length === 0 && (
            <p className="text-muted-foreground text-caption">{m.none}</p>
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
              pendingLabel={m.signingOut}
              className="text-destructive"
            >
              {m.signOutOthers(otherCount)}
            </Button>
            <p className="text-muted-foreground mt-1 text-label">
              {m.signOutOthersNote}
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
