import Link from "next/link";

export const metadata = { title: "Page not found" };

/**
 * The app's own 404. Without this file Next serves its built-in page: black,
 * unstyled in both themes, and with no way back but the browser's own button.
 * Deliberately outside AppShell — it renders for signed-out visitors too, and
 * the shell's nav promises destinations a signed-out visitor cannot reach.
 * "/" sends a signed-in athlete to Today and anyone else to the login page.
 */
export default function NotFound() {
  return (
    <main className="mesh-gradient flex min-h-svh items-center justify-center p-6">
      <div className="glass glass-no-hover w-full max-w-sm rounded-[2rem] p-8 text-center">
        <h1 className="mb-2 text-title font-bold tracking-tight text-ink-primary">
          Page not found
        </h1>
        <p className="mb-6 text-caption text-ink-secondary">
          This link doesn&apos;t lead anywhere in Recover. It may be old, or
          mistyped.
        </p>
        <Link
          href="/"
          className="inline-block rounded-2xl bg-accent px-6 py-3 text-caption font-bold text-accent-foreground transition-opacity hover:opacity-90"
        >
          Back to Recover
        </Link>
      </div>
    </main>
  );
}
