import Link from "next/link";
import {
  authorLine,
  reviewDate,
  reviewRating,
} from "@/features/discovery/format";
import { updateLabel } from "@/features/profiles/format";
import type { FeedItem } from "@/features/feed/types";

/**
 * Review card (UX §4.4) and reading-update card (§4.5) for H1. Hierarchy: reader identity →
 * activity (rating or update type) → book → text → time. The book opens D2; the reader's own name
 * opens P1 (other readers' profiles, P3, are not built yet, so their names are plain text).
 * Full text is shown: truncation is [Open · Wireframing #7]. Likes and comments are P1.
 */
export function FeedCard({ item, isOwn }: { item: FeedItem; isOwn: boolean }) {
  const headingId = `post-${item.postId}`;
  const name = isOwn ? (
    <Link href="/profile" className="underline-offset-4 hover:underline">
      {item.author.displayName}
    </Link>
  ) : (
    item.author.displayName
  );
  return (
    <article
      aria-labelledby={headingId}
      className="rounded-card border-border flex flex-col gap-2 border p-4"
    >
      <h2 id={headingId} className="text-base">
        <span className="font-semibold">{name}</span>{" "}
        <span className="text-muted font-normal">@{item.author.username}</span>
      </h2>
      <p className="font-medium">
        {item.postType === "review" && item.rating !== null
          ? reviewRating(item.rating)
          : item.updateType
            ? updateLabel(item.updateType, item.progressPercent)
            : "Update"}
      </p>
      <Link
        href={`/books/${item.book.id}`}
        className="font-semibold underline-offset-4 hover:underline"
      >
        {item.book.title}
        <span className="text-muted font-normal">
          {" "}
          · {authorLine(item.book.authors)}
        </span>
      </Link>
      {item.updateType === "progress" && item.progressPercent !== null ? (
        <div
          role="progressbar"
          aria-label={`Progress on ${item.book.title}`}
          aria-valuenow={item.progressPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          className="bg-surface-alt h-2 w-full max-w-sm overflow-hidden rounded-full"
        >
          <div
            className="bg-accent h-full"
            style={{ width: `${item.progressPercent}%` }}
          />
        </div>
      ) : null}
      {item.body ? <p className="whitespace-pre-line">{item.body}</p> : null}
      <p className="text-muted text-sm">
        <time dateTime={item.createdAt}>{reviewDate(item.createdAt)}</time>
      </p>
    </article>
  );
}
