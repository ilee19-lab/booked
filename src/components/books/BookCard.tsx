import Link from "next/link";
import { BookCover } from "@/components/books/BookCover";
import { authorLine, ratingSummary } from "@/features/discovery/format";

// Book card (UX §4.1), grid and recommendation variants. The whole card is one link to D2 with a
// single focus target; no secondary actions in P0. The cover is decorative (title is in the text);
// it is the Open Library cover when the book has one, else the placeholder (D10, migration 13).

export function BookCard({
  bookId,
  title,
  authors,
  coverId,
  ratingCount,
  ratingAverage,
  because,
  headingLevel = 3,
}: {
  bookId: string;
  title: string;
  authors: string[];
  coverId: number | null;
  ratingCount: number | null;
  ratingAverage: number | null;
  /** Recommendation variant only: "Because you like …" (always shown when present, ruling B). */
  because?: string | null;
  headingLevel?: 2 | 3;
}) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  const author = authorLine(authors);
  return (
    <Link
      href={`/books/${bookId}`}
      className="rounded-control group flex h-full flex-col gap-2"
    >
      <BookCover
        coverId={coverId}
        seed={bookId}
        title={title}
        author={author}
        sizes="(min-width: 1024px) 200px, (min-width: 640px) 30vw, 45vw"
      />
      <Heading className="font-heading leading-snug font-semibold group-hover:underline">
        {title}
      </Heading>
      <p className="text-muted text-sm">{author}</p>
      <p className="text-muted text-sm">
        {ratingSummary({
          rating_count: ratingCount,
          rating_average: ratingAverage,
        })}
      </p>
      {because ? <p className="text-text text-sm">{because}</p> : null}
    </Link>
  );
}
