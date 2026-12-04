import type { Metadata } from "next";
import { PlaceholderCover } from "@/components/books/PlaceholderCover";
import { EmptyState } from "@/components/ui/Status";
import { RefreshButton } from "@/features/discovery/components/RefreshButton";
import {
  authorLine,
  becauseYouLike,
  ratingSummary,
} from "@/features/discovery/format";
import { getRecommendations } from "@/features/discovery/queries";

export const metadata: Metadata = { title: "Discover" };

// D1 Discover (DISC-1). Cards are not links yet: D2 (DISC-3) is outside this slice, and the
// spec forbids dead ends. Catalog browse (DISC-2) is also deferred.
export default async function DiscoverPage() {
  const recs = await getRecommendations();
  return (
    <div className="flex flex-col gap-6">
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
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {recs.map((r) => {
              const because = becauseYouLike(r.tagNames);
              return (
                <li key={r.bookId} className="flex flex-col gap-2">
                  <PlaceholderCover
                    seed={r.bookId}
                    title={r.title}
                    author={authorLine(r.authors)}
                  />
                  <h3 className="font-heading leading-snug font-semibold">
                    {r.title}
                  </h3>
                  <p className="text-muted text-sm">{authorLine(r.authors)}</p>
                  <p className="text-muted text-sm">
                    {ratingSummary({
                      rating_count: r.ratingCount,
                      rating_average: r.ratingAverage,
                    })}
                  </p>
                  {because ? <p className="text-sm">{because}</p> : null}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
