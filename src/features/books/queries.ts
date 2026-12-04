import "server-only";
import { cache } from "react";
import { ratingStats } from "@/features/discovery/queries";
import { getCurrentUser } from "@/lib/supabase/server";
import { bookIdSchema } from "@/lib/validation";
import type { ShelfStatus } from "./shelf";

export type ReviewItem = {
  id: string;
  rating: number;
  body: string | null;
  createdAt: string;
  author: { username: string; displayName: string };
};

export type BookDetail = {
  id: string;
  title: string;
  authors: string[];
  coverId: number | null;
  firstPublishedYear: number | null;
  description: string | null;
  ratingCount: number | null;
  ratingAverage: number | null;
  shelfStatus: ShelfStatus | null;
  reviews: ReviewItem[];
};

/** Reviews shown on D2. Older ones wait for paging (not in the P0 spec). */
export const REVIEW_LIMIT = 50;

/**
 * D2 book detail (DISC-3/4/5). Returns null when the id is not a uuid or no such book exists.
 * Everything is read as the signed-in reader, so RLS decides which reviews come back: a private
 * reviewer's review is simply absent for non-followers (D4), while their rating still counts in
 * book_rating_stats (D4a). Never widen this query to find hidden rows.
 * Cached per request, so the page and its metadata share one read.
 */
export const getBookDetail = cache(async function getBookDetail(
  rawId: string,
): Promise<BookDetail | null> {
  const parsed = bookIdSchema.safeParse(rawId);
  if (!parsed.success) return null;
  const id = parsed.data;

  const { supabase, user } = await getCurrentUser();
  if (!user) return null;

  const [bookRes, shelfRes, reviewsRes, stats] = await Promise.all([
    supabase
      .from("books")
      .select("id, title, authors, cover_id, first_published_year, description")
      .eq("id", id)
      .maybeSingle(),
    supabase
      .from("shelf_entries")
      .select("status")
      .eq("user_id", user.id)
      .eq("book_id", id)
      .maybeSingle(),
    supabase
      .from("posts")
      .select(
        "id, rating, body, created_at, author:profiles!posts_author_id_fkey!inner(username, display_name)",
      )
      .eq("book_id", id)
      .eq("post_type", "review")
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(REVIEW_LIMIT),
    ratingStats(supabase, [id]),
  ]);
  if (bookRes.error || shelfRes.error || reviewsRes.error)
    throw new Error("Could not load this book");
  const book = bookRes.data;
  if (!book) return null;

  const s = stats.get(id);
  return {
    id: book.id,
    title: book.title,
    authors: book.authors,
    coverId: book.cover_id,
    firstPublishedYear: book.first_published_year,
    description: book.description,
    ratingCount: s?.rating_count ?? null,
    ratingAverage: s?.rating_average ?? null,
    shelfStatus: shelfRes.data?.status ?? null,
    reviews: (reviewsRes.data ?? []).flatMap((r) =>
      r.rating === null
        ? [] // a review always has a rating (DB check); skip defensively
        : [
            {
              id: r.id,
              rating: r.rating,
              body: r.body,
              createdAt: r.created_at,
              author: {
                username: r.author.username,
                displayName: r.author.display_name,
              },
            },
          ],
    ),
  };
});

export type ReviewTarget = {
  book: { id: string; title: string; authors: string[] };
  existing: { rating: number; body: string | null; createdAt: string } | null;
};

/** H2: the book plus the reader's own review of it, if any (one review per book, D3a). */
export async function getReviewTarget(
  rawId: string,
): Promise<ReviewTarget | null> {
  const parsed = bookIdSchema.safeParse(rawId);
  if (!parsed.success) return null;
  const id = parsed.data;
  const { supabase, user } = await getCurrentUser();
  if (!user) return null;

  const [bookRes, ownRes] = await Promise.all([
    supabase
      .from("books")
      .select("id, title, authors")
      .eq("id", id)
      .maybeSingle(),
    supabase
      .from("posts")
      .select("rating, body, created_at")
      .eq("author_id", user.id)
      .eq("book_id", id)
      .eq("post_type", "review")
      .maybeSingle(),
  ]);
  if (bookRes.error || ownRes.error)
    throw new Error("Could not load this book");
  if (!bookRes.data) return null;
  const own = ownRes.data;
  return {
    book: bookRes.data,
    existing:
      own && own.rating !== null
        ? { rating: own.rating, body: own.body, createdAt: own.created_at }
        : null,
  };
}
