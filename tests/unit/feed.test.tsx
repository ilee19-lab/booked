import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FeedCard } from "@/features/feed/components/FeedCard";
import type { FeedItem } from "@/features/feed/types";
import { feedCursorSchema } from "@/lib/validation";

// FEED-1 H1 cards and Load more cursor (spec 07 §4, UX §4.4–4.5).
const base: FeedItem = {
  postId: "00000000-0000-4000-8000-0000000000f1",
  postType: "review",
  rating: 4,
  body: "Loved the ending.",
  updateType: null,
  progressPercent: null,
  createdAt: "2026-12-05T10:00:00Z",
  author: { username: "reader_a", displayName: "Reader A" },
  book: {
    id: "00000000-0000-4000-8000-000000000001",
    title: "Dune",
    authors: ["Frank Herbert"],
  },
};

describe("FeedCard", () => {
  it("shows identity, rating as text, book link, text and date in an article", () => {
    render(<FeedCard item={base} isOwn={false} />);
    const article = screen.getByRole("article", { name: /Reader A/ });
    expect(article).toHaveTextContent("@reader_a");
    expect(article).toHaveTextContent("Rated 4 out of 5");
    expect(screen.getByRole("link", { name: /Dune/ })).toHaveAttribute(
      "href",
      "/books/00000000-0000-4000-8000-000000000001",
    );
    expect(article).toHaveTextContent("Loved the ending.");
    expect(article.querySelector("time")).toHaveAttribute(
      "datetime",
      base.createdAt,
    );
    // Other readers' names are not links until P3 exists.
    expect(screen.queryByRole("link", { name: "Reader A" })).toBeNull();
  });

  it("links the reader's own name to P1", () => {
    render(<FeedCard item={base} isOwn />);
    expect(screen.getByRole("link", { name: "Reader A" })).toHaveAttribute(
      "href",
      "/profile",
    );
  });

  it("shows a progress update with its percentage as text and a progress bar", () => {
    render(
      <FeedCard
        item={{
          ...base,
          postType: "reading_update",
          rating: null,
          updateType: "progress",
          progressPercent: 40,
          body: null,
        }}
        isOwn={false}
      />,
    );
    expect(screen.getByText("Progress · 40%")).toBeInTheDocument();
    expect(screen.getByRole("progressbar")).toHaveAttribute(
      "aria-valuenow",
      "40",
    );
  });
});

describe("feedCursorSchema", () => {
  it("accepts get_feed timestamps and rejects anything else", () => {
    const postId = base.postId;
    expect(
      feedCursorSchema.safeParse({
        createdAt: "2026-12-05T10:00:00.123456+00:00",
        postId,
      }).success,
    ).toBe(true);
    expect(
      feedCursorSchema.safeParse({ createdAt: "yesterday", postId }).success,
    ).toBe(false);
    expect(
      feedCursorSchema.safeParse({ createdAt: base.createdAt, postId: "x" })
        .success,
    ).toBe(false);
  });
});
