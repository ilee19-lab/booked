import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BookCover } from "@/components/books/BookCover";
import { EmptyState, SuccessMessage } from "@/components/ui/Status";
import { SaveButton } from "@/features/books/components/SaveButton";
import { getBookDetail } from "@/features/books/queries";
import { REVIEW_PUBLISHED } from "@/features/books/reviews";
import {
  authorLine,
  ratingSummary,
  reviewDate,
  reviewRating,
} from "@/features/discovery/format";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ published?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const book = await getBookDetail((await params).id);
  return { title: book ? book.title : "Book not found" };
}

// D2 Book detail (DISC-3/4/5). Order follows UX D2: cover, title and author → rating summary →
// actions → description → reviews. Write review opens H2 (POST-2); Post update is omitted until H3
// exists (POST-3), so there are no dead ends. No page count (D10).
export default async function BookPage({ params, searchParams }: Props) {
  const book = await getBookDetail((await params).id);
  const published = (await searchParams).published === "review";
  if (!book) notFound();
  const author = authorLine(book.authors);

  return (
    <article className="flex flex-col gap-8">
      {published ? <SuccessMessage>{REVIEW_PUBLISHED}</SuccessMessage> : null}
      <header className="flex flex-col gap-6 sm:flex-row">
        <div className="w-40 shrink-0 sm:w-48">
          <BookCover
            coverId={book.coverId}
            seed={book.id}
            title={book.title}
            author={author}
            sizes="(min-width: 640px) 192px, 160px"
          />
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
          <Link
            href={`/books/${book.id}/review`}
            className="rounded-control border-border bg-surface hover:bg-surface-alt inline-flex min-h-11 items-center self-start border px-4 py-2 font-medium"
          >
            Write a review
          </Link>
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
