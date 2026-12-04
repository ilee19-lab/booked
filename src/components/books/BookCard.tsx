import Link from "next/link";
import { PlaceholderCover } from "@/components/books/PlaceholderCover";
import { authorLine, ratingSummary } from "@/features/discovery/format";

// Book card (UX §4.1), grid and recommendation variants. The whole card is one link to D2 with a
// single focus target; no secondary actions in P0. The cover is decorative (title is in the text).

export function BookCard({
  bookId,
  title,
  authors,
  ratingCount,
  ratingAverage,
  because,
  headingLevel = 3,
}: {
  bookId: string;
  title: string;
  authors: string[];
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
      <PlaceholderCover seed={bookId} title={title} author={author} />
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
