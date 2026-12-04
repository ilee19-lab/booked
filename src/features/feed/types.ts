// H1 feed item (FEED-1), as returned by get_feed and shown in a card.
export type FeedItem = {
  postId: string;
  postType: "review" | "reading_update";
  rating: number | null;
  body: string | null;
  updateType: "started" | "progress" | "finished" | null;
  progressPercent: number | null;
  createdAt: string;
  author: { username: string; displayName: string };
  book: { id: string; title: string; authors: string[] };
};

export type FeedPage = { items: FeedItem[]; next: FeedCursor | null };

/** Keyset cursor: the last item's created_at and post id (spec 07 §4). */
export type FeedCursor = { createdAt: string; postId: string };

export const FEED_PAGE_SIZE = 20;
