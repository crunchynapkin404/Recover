"use client";

import { useMessages, useSay } from "@/lib/i18n/client";
import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { join, type JoinResult } from "./actions";

interface Props {
  code: string;
  inviteEmail: string | null;
}

export function JoinForm({ code, inviteEmail }: Props) {
  const say = useSay();
  const router = useRouter();
  const m = useMessages().auth;
  const [state, action, pending] = useActionState<JoinResult | null, FormData>(
    join,
    null
  );
  const [signingIn, setSigningIn] = useState(false);
  const credentials = useRef<{ email: string; password: string } | null>(null);

  // After the account is created, sign in with the same credentials.
  useEffect(() => {
    if (!state?.ok || !credentials.current || signingIn) return;
    setSigningIn(true);
    authClient.signIn
      .email(credentials.current)
      .then(({ error }) => {
        if (!error) {
          router.push("/");
          router.refresh();
        }
      })
      .finally(() => setSigningIn(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state?.ok]);

  return (
    <div className="glass w-full max-w-sm rounded-[2rem] p-8">
      <h1 className="mb-1 text-title font-bold tracking-tighter">
        {m.join.title}
      </h1>
      <p className="mb-6 text-caption text-ink-secondary">{m.join.intro}</p>
      <form
        action={(fd) => {
          credentials.current = {
            email: String(fd.get("email") ?? ""),
            password: String(fd.get("password") ?? ""),
          };
          action(fd);
        }}
        className="grid gap-4"
      >
        <input type="hidden" name="code" value={code} />
        <div className="grid gap-1.5">
          <label htmlFor="join-name" className="label-micro">
            {m.join.name}
          </label>
          <input
            id="join-name"
            name="name"
            required
            maxLength={80}
            autoComplete="name"
            className="login-input rounded-xl px-3 py-2.5 text-caption text-ink-primary"
          />
        </div>
        <div className="grid gap-1.5">
          <label htmlFor="join-email" className="label-micro">
            {m.join.email}
          </label>
          <input
            id="join-email"
            name="email"
            type="email"
            required
            defaultValue={inviteEmail ?? ""}
            autoComplete="email"
            className="login-input rounded-xl px-3 py-2.5 text-caption text-ink-primary"
          />
        </div>
        <div className="grid gap-1.5">
          <label htmlFor="join-password" className="label-micro">
            {m.join.password}
          </label>
          <input
            id="join-password"
            name="password"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            className="login-input rounded-xl px-3 py-2.5 text-caption text-ink-primary"
          />
        </div>
        {state && !state.ok && (
          <p role="alert" className="text-caption text-destructive-ink">
            {say(state.message)}
          </p>
        )}
        {state?.ok && (
          <p role="status" className="text-caption text-success-ink">
            {say(state.message)}
          </p>
        )}
        <button
          type="submit"
          disabled={pending || signingIn}
          className="rounded-xl bg-accent py-3 font-bold text-accent-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {pending ? m.join.creating : signingIn ? m.signingIn : m.join.join}
        </button>
      </form>
    </div>
  );
}
