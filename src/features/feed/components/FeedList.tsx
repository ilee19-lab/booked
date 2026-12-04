"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { ErrorBanner } from "@/components/ui/Status";
import { loadMoreFeed } from "@/features/feed/actions";
import { FeedCard } from "@/features/feed/components/FeedCard";
import type { FeedCursor, FeedItem } from "@/features/feed/types";

/**
 * H1 list with "Load more" (UX §4.8): 20 per page, keyset cursor, no duplicates. Newly loaded posts
 * are announced, and focus moves to the first new post so keyboard users continue from there.
 */
export function FeedList({
  initialItems,
  initialNext,
  myUsername,
}: {
  initialItems: FeedItem[];
  initialNext: FeedCursor | null;
  myUsername: string;
}) {
  const [items, setItems] = useState(initialItems);
  const [next, setNext] = useState(initialNext);
  const [error, setError] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const [pending, startTransition] = useTransition();

  function loadMore() {
    if (!next) return;
    startTransition(async () => {
      const result = await loadMoreFeed(next);
      if ("error" in result) {
        setError(result.error);
        return;
      }
      setError(null);
      const seen = new Set(items.map((i) => i.postId));
      const fresh = result.items.filter((i) => !seen.has(i.postId));
      setItems((prev) => [...prev, ...fresh]);
      setNext(result.next);
      setAnnouncement(
        fresh.length === 1
          ? "1 more post loaded"
          : `${fresh.length} more posts loaded`,
      );
      if (fresh[0]) {
        requestAnimationFrame(() =>
          document
            .getElementById(`post-${fresh[0].postId}`)
            ?.closest("li")
            ?.focus(),
        );
      }
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <ul className="flex flex-col gap-4">
        {items.map((item) => (
          <li key={item.postId} tabIndex={-1} className="outline-offset-4">
            <FeedCard item={item} isOwn={item.author.username === myUsername} />
          </li>
        ))}
      </ul>
      <p role="status" className="sr-only">
        {announcement}
      </p>
      {error ? (
        <ErrorBanner
          action={
            <Button variant="secondary" onClick={loadMore}>
              Try again
            </Button>
          }
        >
          {error}
        </ErrorBanner>
      ) : null}
      {next ? (
        <Button
          variant="secondary"
          busy={pending}
          busyLabel="Loading…"
          onClick={loadMore}
          className="self-center"
        >
          Load more
        </Button>
      ) : null}
    </div>
  );
}
