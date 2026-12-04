import Link from "next/link";
import { logOut } from "@/features/auth/actions";

// Signed-in app frame. Slice version: wordmark, Discover (current), Log out.
// The full responsive navigation (sidebar / rail / bottom bar with Home, Discover, Profile and Post)
// is deferred until those screens exist, so there are no dead-end links (approved slice plan).
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="border-border border-b">
        <nav
          aria-label="Main"
          className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3"
        >
          <span className="font-heading text-2xl font-semibold">Booked.</span>
          <div className="flex items-center gap-2">
            <Link
              href="/discover"
              aria-current="page"
              className="border-accent inline-flex min-h-11 items-center border-b-2 px-3 font-semibold"
            >
              Discover
            </Link>
            <form action={logOut}>
              <button
                type="submit"
                className="rounded-control hover:bg-surface-alt inline-flex min-h-11 items-center px-3"
              >
                Log out
              </button>
            </form>
          </div>
        </nav>
      </header>
      <main id="main" className="mx-auto max-w-6xl px-4 py-8">
        {children}
      </main>
    </>
  );
}
