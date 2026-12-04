import Link from "next/link";

// Guest area (UX §1.1): minimal header with wordmark, Log in, Sign up. No app navigation.
export default function GuestLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <header className="border-border border-b">
        <nav
          aria-label="Main"
          className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3"
        >
          <Link href="/" className="font-heading text-2xl font-semibold">
            Booked.
          </Link>
          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className="rounded-control hover:bg-surface-alt inline-flex min-h-11 items-center px-3"
            >
              Log in
            </Link>
            <Link
              href="/signup"
              className="rounded-control bg-accent text-accent-contrast hover:bg-accent-hover inline-flex min-h-11 items-center px-4 font-medium"
            >
              Sign up
            </Link>
          </div>
        </nav>
      </header>
      <main id="main" className="mx-auto max-w-5xl px-4 py-8">
        {children}
      </main>
    </>
  );
}
