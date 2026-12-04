import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Notice } from "@/components/ui/Status";
import { ReviewForm } from "@/features/books/components/ReviewForm";
import { getReviewTarget } from "@/features/books/queries";
import { ALREADY_REVIEWED } from "@/features/books/reviews";
import {
  authorLine,
  reviewDate,
  reviewRating,
} from "@/features/discovery/format";

type Props = { params: Promise<{ id: string }> };

export const metadata: Metadata = { title: "Write a review" };

// H2 Write review (POST-2), opened from D2 with the book preselected. The Post action and its book
// picker (POST-1, I-15) are deferred, so this is the only entry point for now (owner, 4 Dec 2026).
export default async function WriteReviewPage({ params }: Props) {
  const target = await getReviewTarget((await params).id);
  if (!target) notFound();
  const { book, existing } = target;

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-6">
      <Link
        href={`/books/${book.id}`}
        className="text-accent self-start underline"
      >
        ← Back to {book.title}
      </Link>
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-semibold">Write a review</h1>
        <p>
          <span className="font-semibold">{book.title}</span>{" "}
          <span className="text-muted">· {authorLine(book.authors)}</span>
        </p>
      </div>
      {existing ? (
        // Existing-review state: read-only (suggested default of [Open · Visual review #9]).
        // Editing is P1 (FR-026).
        <Notice title={ALREADY_REVIEWED}>
          <p className="font-medium">{reviewRating(existing.rating)}</p>
          {existing.body ? (
            <p className="mt-1 whitespace-pre-line">{existing.body}</p>
          ) : null}
          <p className="text-muted mt-1">
            <time dateTime={existing.createdAt}>
              {reviewDate(existing.createdAt)}
            </time>
          </p>
        </Notice>
      ) : (
        <ReviewForm bookId={book.id} />
      )}
    </div>
  );
}
