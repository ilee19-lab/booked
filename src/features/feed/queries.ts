import "server-only";
import { getCurrentUser } from "@/lib/supabase/server";
import { FEED_PAGE_SIZE, type FeedCursor, type FeedPage } from "./types";

/**
 * One get_feed call per page (FEED-1, spec 07 §4). The function applies visibility under RLS and
 * leaves out rating-only reviews; the UI shows exactly what it returns and filters nothing further.
 * One extra row is requested to know whether "Load more" is needed.
 */
export async function getFeedPage(
  cursor: FeedCursor | null,
): Promise<FeedPage> {
  const { supabase, user } = await getCurrentUser();
  if (!user) return { items: [], next: null };
  const { data, error } = await supabase.rpc("get_feed", {
    p_before_created_at: cursor?.createdAt,
    p_before_id: cursor?.postId,
    p_limit: FEED_PAGE_SIZE + 1,
  });
  if (error) throw new Error("Could not load the feed");
  const rows = data ?? [];
  const page = rows.slice(0, FEED_PAGE_SIZE);
  const last = page[page.length - 1];
  return {
    items: page.map((r) => ({
      postId: r.post_id,
      postType: r.post_type,
      rating: r.rating ?? null,
      body: r.body ?? null,
      updateType: r.update_type ?? null,
      progressPercent: r.progress_percent ?? null,
      createdAt: r.created_at,
      author: {
        username: r.author_username,
        displayName: r.author_display_name,
      },
      book: { id: r.book_id, title: r.book_title, authors: r.book_authors },
    })),
    next:
      rows.length > FEED_PAGE_SIZE && last
        ? { createdAt: last.created_at, postId: last.post_id }
        : null,
  };
}
