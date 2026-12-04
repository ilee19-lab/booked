import type { Metadata } from "next";
import Link from "next/link";
import { BookCard } from "@/components/books/BookCard";
import { EmptyState } from "@/components/ui/Status";
import {
  authorLine,
  reviewDate,
  reviewRating,
} from "@/features/discovery/format";
import { countsLine, initials, updateLabel } from "@/features/profiles/format";
import { getMyProfilePage, type OwnPost } from "@/features/profiles/queries";

export const metadata: Metadata = { title: "My profile" };

const GRID = "grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5";

function BookRef({ book }: { book: OwnPost["book"] }) {
  // Compact book reference inside a post card (UX §4.1): one link to D2.
  return (
    <Link
      href={`/books/${book.id}`}
      className="font-semibold underline-offset-4 hover:underline"
    >
      {book.title}
      <span className="text-muted font-normal">
        {" "}
        · {authorLine(book.authors)}
      </span>
    </Link>
  );
}

// P1 My profile (PROF-1). Order follows UX P1: identity → interests → Want to Read → activity.
// Edit profile (P2) and Settings (S1) are not built yet, so they are not shown (no dead ends);
// counts are plain text (lists are P1). Avatars are not uploaded yet (AUTH-3 deferred): initials.
export default async function MyProfilePage() {
  const me = await getMyProfilePage();
  return (
    <div className="flex flex-col gap-10">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <div
          aria-hidden="true"
          className="bg-accent text-accent-contrast font-heading flex size-24 shrink-0 items-center justify-center rounded-full text-3xl font-semibold"
        >
          {initials(me.displayName)}
        </div>
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-semibold">{me.displayName}</h1>
          <p className="text-muted">@{me.username}</p>
          {me.bio ? (
            <p className="max-w-prose whitespace-pre-line">{me.bio}</p>
          ) : null}
          <p className="text-sm">
            {countsLine(me.followerCount, me.followingCount)}
          </p>
        </div>
      </header>

      <section
        aria-labelledby="interests-heading"
        className="flex flex-col gap-3"
      >
        <h2 id="interests-heading" className="text-2xl font-semibold">
          Interests
        </h2>
        {me.interests.length === 0 ? (
          <p className="text-muted">No interests yet.</p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {me.interests.map((name) => (
              <li
                key={name}
                className="rounded-control border-border bg-surface-alt border px-3 py-1 text-sm"
              >
                {name}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="want-heading" className="flex flex-col gap-4">
        <h2 id="want-heading" className="text-2xl font-semibold">
          Want to Read
        </h2>
        {me.wantToRead.length === 0 ? (
          <EmptyState title="Nothing saved yet">
            <Link href="/discover" className="text-accent underline">
              Find a book on Discover
            </Link>
          </EmptyState>
        ) : (
          <ul className={GRID}>
            {me.wantToRead.map((b) => (
              <li key={b.bookId}>
                <BookCard {...b} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section
        aria-labelledby="reviews-heading"
        className="flex flex-col gap-4"
      >
        <h2 id="reviews-heading" className="text-2xl font-semibold">
          Reviews
        </h2>
        {me.reviews.length === 0 ? (
          // Next step points to Discover: writing a review (H2) arrives with POST-2.
          <EmptyState title="No reviews yet">
            <Link href="/discover" className="text-accent underline">
              Find a book on Discover
            </Link>
          </EmptyState>
        ) : (
          <ul className="flex flex-col gap-4">
            {me.reviews.map((r) => (
              // Owner review card: no actions in P0. Rating-only reviews are listed (spec 03 §11).
              <li
                key={r.id}
                className="rounded-card border-border flex flex-col gap-2 border p-4"
              >
                <BookRef book={r.book} />
                {r.rating !== null ? (
                  <p className="font-medium">{reviewRating(r.rating)}</p>
                ) : null}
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

      <section
        aria-labelledby="updates-heading"
        className="flex flex-col gap-4"
      >
        <h2 id="updates-heading" className="text-2xl font-semibold">
          Reading updates
        </h2>
        {me.updates.length === 0 ? (
          // Posting updates (H3) arrives with POST-3.
          <EmptyState title="No reading updates yet" />
        ) : (
          <ul className="flex flex-col gap-4">
            {me.updates.map((u) => (
              // Reading-update card (UX §4.5): every update stays listed, including re-reads.
              <li
                key={u.id}
                className="rounded-card border-border flex flex-col gap-2 border p-4"
              >
                <p className="font-semibold">
                  {u.updateType
                    ? updateLabel(u.updateType, u.progressPercent)
                    : "Update"}
                </p>
                <BookRef book={u.book} />
                {u.updateType === "progress" && u.progressPercent !== null ? (
                  <div
                    role="progressbar"
                    aria-label={`Progress on ${u.book.title}`}
                    aria-valuenow={u.progressPercent}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    className="bg-surface-alt h-2 w-full max-w-sm overflow-hidden rounded-full"
                  >
                    <div
                      className="bg-accent h-full"
                      style={{ width: `${u.progressPercent}%` }}
                    />
                  </div>
                ) : null}
                {u.body ? (
                  <p className="whitespace-pre-line">{u.body}</p>
                ) : null}
                <p className="text-muted text-sm">
                  <time dateTime={u.createdAt}>{reviewDate(u.createdAt)}</time>
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
