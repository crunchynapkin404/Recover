"use client";

import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { useMessages } from "@/lib/i18n/client";

export function SignOutButton() {
  const router = useRouter();
  const m = useMessages();
  return (
    <Button
      variant="ghost"
      size="sm"
      className="tap-target"
      onClick={async () => {
        await authClient.signOut();
        router.push("/login");
        router.refresh();
      }}
    >
      {m.nav.signOut}
    </Button>
  );
}
