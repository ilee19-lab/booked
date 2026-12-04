import type { Metadata } from "next";
import Link from "next/link";
import { BookCard } from "@/components/books/BookCard";
import { EmptyState } from "@/components/ui/Status";
import { RefreshButton } from "@/features/discovery/components/RefreshButton";
import { browseRequest } from "@/features/discovery/cursor";
import { becauseYouLike } from "@/features/discovery/format";
import {
  getCatalogPage,
  getRecommendations,
} from "@/features/discovery/queries";

export const metadata: Metadata = { title: "Discover" };

const GRID = "grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5";
const PAGE_LINK =
  "rounded-control border-border hover:bg-surface-alt inline-flex min-h-11 items-center border px-4 font-medium";

// D1 Discover: recommendations (DISC-1) then catalog browse (DISC-2). Every card opens D2.
// The browse position lives in the URL (?after= / ?before=), so Back from D2 returns to the same page,
// and the browser restores the scroll position.
export default async function DiscoverPage({
  searchParams,
}: {
  searchParams: Promise<{
    after?: string | string[];
    before?: string | string[];
  }>;
}) {
  const [recs, catalog] = await Promise.all([
    getRecommendations(),
    searchParams.then((p) => getCatalogPage(browseRequest(p))),
  ]);
  return (
    <div className="flex flex-col gap-10">
      <h1 className="text-3xl font-semibold">Discover</h1>
      <section aria-labelledby="recs-heading" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <h2 id="recs-heading" className="text-2xl font-semibold">
            Recommended for you
          </h2>
          <RefreshButton />
        </div>
        {recs.length === 0 ? (
          // Provisional copy: UX D1 empty-state wording is [Open · Wireframing #10].
          <EmptyState title="No matches yet">
            None of our books match your reading preferences right now. Check
            back after more books are added.
          </EmptyState>
        ) : (
          <ul className={GRID}>
            {recs.map((r) => (
              <li key={r.bookId}>
                <BookCard
                  bookId={r.bookId}
                  title={r.title}
                  authors={r.authors}
                  coverId={r.coverId}
                  ratingCount={r.ratingCount}
                  ratingAverage={r.ratingAverage}
                  because={becauseYouLike(r.tagNames)}
                />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section
        id="browse"
        aria-labelledby="browse-heading"
        className="flex scroll-mt-4 flex-col gap-4"
      >
        <h2 id="browse-heading" className="text-2xl font-semibold">
          Browse
        </h2>
        {catalog.books.length === 0 ? (
          <EmptyState title="No books yet" />
        ) : (
          <>
            <ul className={GRID}>
              {catalog.books.map((b) => (
                <li key={b.bookId}>
                  <BookCard {...b} />
                </li>
              ))}
            </ul>
            {catalog.prev || catalog.next ? (
              <nav
                aria-label="Browse pages"
                className="flex flex-wrap justify-between gap-3"
              >
                {catalog.prev ? (
                  <Link
                    href={`/discover?before=${catalog.prev}#browse`}
                    className={PAGE_LINK}
                  >
                    Previous page
                  </Link>
                ) : (
                  <span />
                )}
                {catalog.next ? (
                  <Link
                    href={`/discover?after=${catalog.next}#browse`}
                    className={PAGE_LINK}
                  >
                    Next page
                  </Link>
                ) : null}
              </nav>
            ) : null}
          </>
        )}
      </section>
    </div>
  );
}
