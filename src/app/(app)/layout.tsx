import { MainNavLink } from "@/components/nav/MainNavLink";
import { logOut } from "@/features/auth/actions";

// Signed-in app frame. Slice version: wordmark, Home, Discover, Profile (each marked current in its section), Log out.
// The full responsive navigation (sidebar / rail / bottom bar with Home, Discover, Profile and Post)
// is deferred until those screens exist, so there are no dead-end links (approved slice plan).
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="border-border border-b">
        <nav
          aria-label="Main"
          className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-2 gap-y-1 px-4 py-3 sm:gap-4"
        >
          <span className="font-heading text-2xl font-semibold">Booked.</span>
          <div className="flex flex-wrap items-center gap-1 sm:gap-2">
            <MainNavLink href="/home">Home</MainNavLink>
            <MainNavLink href="/discover">Discover</MainNavLink>
            <MainNavLink href="/profile">Profile</MainNavLink>
            <form action={logOut}>
              <button
                type="submit"
                className="rounded-control hover:bg-surface-alt inline-flex min-h-11 items-center px-2 whitespace-nowrap sm:px-3"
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
