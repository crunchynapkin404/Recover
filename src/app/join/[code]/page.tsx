import { getMessages } from "@/lib/i18n/server";
import { findValidInvite } from "@/lib/invites";
import { JoinForm } from "./join-form";

export const metadata = { title: "Join" };

export default async function JoinPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const { invite, reason } = await findValidInvite(code);

  if (!invite) {
    const messages = (await getMessages()).auth.invite;
    return (
      <main className="mesh-gradient flex min-h-svh items-center justify-center p-6">
        <div className="glass w-full max-w-sm rounded-[2rem] p-8 text-center">
          <h1 className="mb-2 text-title font-bold tracking-tighter">
            Recover
          </h1>
          <p className="text-caption text-ink-secondary">{messages[reason!]}</p>
        </div>
      </main>
    );
  }

  return (
    <main className="mesh-gradient flex min-h-svh items-center justify-center p-6">
      <JoinForm code={code} inviteEmail={invite.email} />
    </main>
  );
}
