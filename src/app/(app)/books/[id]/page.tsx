import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PlaceholderCover } from "@/components/books/PlaceholderCover";
import { EmptyState } from "@/components/ui/Status";
import { SaveButton } from "@/features/books/components/SaveButton";
import { getBookDetail } from "@/features/books/queries";
import {
  authorLine,
  ratingSummary,
  reviewDate,
  reviewRating,
} from "@/features/discovery/format";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const book = await getBookDetail((await params).id);
  return { title: book ? book.title : "Book not found" };
}

// D2 Book detail (DISC-3/4/5). Order follows UX D2: cover, title and author → rating summary →
// actions → description → reviews. Write review / Post update are omitted until H2 / H3 exist
// (POST-2/3), so there are no dead ends (owner decision, DISC-2–5 plan). No page count (D10).
export default async function BookPage({ params }: Props) {
  const book = await getBookDetail((await params).id);
  if (!book) notFound();
  const author = authorLine(book.authors);

  return (
    <article className="flex flex-col gap-8">
      <header className="flex flex-col gap-6 sm:flex-row">
        <div className="w-40 shrink-0 sm:w-48">
          <PlaceholderCover seed={book.id} title={book.title} author={author} />
        </div>
        <div className="flex flex-col gap-3">
          <h1 className="text-3xl font-semibold">{book.title}</h1>
          <p className="text-lg">{author}</p>
          {book.firstPublishedYear ? (
            <p className="text-muted">
              First published {book.firstPublishedYear}
            </p>
          ) : null}
          <p className="font-medium">
            {ratingSummary({
              rating_count: book.ratingCount,
              rating_average: book.ratingAverage,
            })}
          </p>
          <SaveButton bookId={book.id} initialStatus={book.shelfStatus} />
        </div>
      </header>

      {book.description ? (
        <section
          aria-labelledby="about-heading"
          className="flex flex-col gap-2"
        >
          <h2 id="about-heading" className="text-2xl font-semibold">
            About this book
          </h2>
          <p className="max-w-prose whitespace-pre-line">{book.description}</p>
        </section>
      ) : null}

      <section
        aria-labelledby="reviews-heading"
        className="flex flex-col gap-4"
      >
        <h2 id="reviews-heading" className="text-2xl font-semibold">
          Reviews
        </h2>
        {book.reviews.length === 0 ? (
          <EmptyState title="No reviews yet" />
        ) : (
          <ul className="flex flex-col gap-4">
            {book.reviews.map((r) => (
              // Review card (UX §4.4) on D2: no book reference. Reader names are not links until P3
              // exists (PROF-2). Rating-only reviews are listed without text ([Open #8] default).
              <li
                key={r.id}
                className="rounded-card border-border flex flex-col gap-2 border p-4"
              >
                <p>
                  <span className="font-semibold">{r.author.displayName}</span>{" "}
                  <span className="text-muted">@{r.author.username}</span>
                </p>
                <p className="font-medium">{reviewRating(r.rating)}</p>
                {r.body ? (
                  <p className="whitespace-pre-line">{r.body}</p>
                ) : null}
                <p className="text-muted text-sm">
                  <time dateTime={r.createdAt}>{reviewDate(r.createdAt)}</time>
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </article>
  );
}
