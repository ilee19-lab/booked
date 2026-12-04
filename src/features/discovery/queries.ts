import "server-only";
import type { BrowseCursor } from "@/lib/validation";
import { getCurrentUser } from "@/lib/supabase/server";
import { type BrowseRequest, encodeCursor } from "./cursor";

export type RecommendationCard = {
  bookId: string;
  title: string;
  authors: string[];
  coverId: number | null;
  tagNames: string[];
  ratingCount: number | null;
  ratingAverage: number | null;
};

/**
 * D1 recommendations (DISC-1): the reader's own rows (RLS: owner only), score desc then book_id,
 * up to whatever the function produced (I-14, never padded). Tag ids resolve to names; ratings come
 * from book_rating_stats in one batched call.
 */
export async function getRecommendations(): Promise<RecommendationCard[]> {
  const { supabase, user } = await getCurrentUser();
  if (!user) return [];

  const { data: recs, error } = await supabase
    .from("recommendations")
    .select("book_id, score, matched_tag_ids, books(title, authors, cover_id)")
    .eq("user_id", user.id)
    .order("score", { ascending: false })
    .order("book_id")
    .limit(10);
  if (error) throw new Error("Could not load recommendations");
  if (!recs || recs.length === 0) return [];

  const tagIds = [...new Set(recs.flatMap((r) => r.matched_tag_ids))];
  const bookIds = recs.map((r) => r.book_id);
  const [tagsRes, statsRes] = await Promise.all([
    tagIds.length
      ? supabase.from("tags").select("id, name").in("id", tagIds)
      : Promise.resolve({ data: [], error: null }),
    supabase.rpc("book_rating_stats", { p_book_ids: bookIds }),
  ]);
  if (tagsRes.error || statsRes.error)
    throw new Error("Could not load recommendations");

  const tagName = new Map((tagsRes.data ?? []).map((t) => [t.id, t.name]));
  const stats = new Map((statsRes.data ?? []).map((s) => [s.book_id, s]));

  return recs.flatMap((r) => {
    if (!r.books) return [];
    const s = stats.get(r.book_id);
    return [
      {
        bookId: r.book_id,
        title: r.books.title,
        authors: r.books.authors,
        coverId: r.books.cover_id,
        tagNames: r.matched_tag_ids
          .map((id) => tagName.get(id))
          .filter((n): n is string => !!n),
        ratingCount: s?.rating_count ?? null,
        ratingAverage: s?.rating_average ?? null,
      },
    ];
  });
}

/** A book as the grid card shows it (UX §4.1). Ratings are null below 3 ratings (D4a). */
export type CatalogCard = {
  bookId: string;
  title: string;
  authors: string[];
  coverId: number | null;
  ratingCount: number | null;
  ratingAverage: number | null;
};

export type CatalogPage = {
  books: CatalogCard[];
  /** Cursor for the Next link, or null on the last page. */
  next: string | null;
  /** Cursor for the Previous link, or null on the first page. */
  prev: string | null;
};

export const BROWSE_PAGE_SIZE = 24;

type BookRow = {
  id: string;
  title: string;
  authors: string[];
  cover_id: number | null;
};
type Supabase = Awaited<ReturnType<typeof getCurrentUser>>["supabase"];

/**
 * Rows strictly after (or before) the cursor in (title, id) order. Two simple filters instead of one
 * hand-built `or=(…)` string, so titles with commas or quotes need no escaping: same-title rows past
 * the id, plus rows past the title. Each returns up to `limit`; the caller merges and trims.
 */
async function keysetSlice(
  supabase: Supabase,
  direction: "after" | "before",
  [title, id]: BrowseCursor,
  limit: number,
): Promise<BookRow[]> {
  const asc = direction === "after";
  const sameTitle = supabase
    .from("books")
    .select("id, title, authors, cover_id")
    .eq("title", title)
    [asc ? "gt" : "lt"]("id", id)
    .order("id", { ascending: asc })
    .limit(limit);
  const pastTitle = supabase
    .from("books")
    .select("id, title, authors, cover_id")
    [asc ? "gt" : "lt"]("title", title)
    .order("title", { ascending: asc })
    .order("id", { ascending: asc })
    .limit(limit);
  const [a, b] = await Promise.all([sameTitle, pastTitle]);
  if (a.error || b.error) throw new Error("Could not load books");
  // Same-title rows always come first in either direction.
  return [...(a.data ?? []), ...(b.data ?? [])].slice(0, limit);
}

async function firstPage(supabase: Supabase, limit: number) {
  const { data, error } = await supabase
    .from("books")
    .select("id, title, authors, cover_id")
    .order("title")
    .order("id")
    .limit(limit);
  if (error) throw new Error("Could not load books");
  return data ?? [];
}

const edge = (b: BookRow): BrowseCursor => [b.title, b.id];

/**
 * D1 catalog browse (DISC-2, REQ-DISC-01): all books, title A–Z with id as the tiebreak (I-3),
 * keyset paging of 24. One extra row is read to know whether another page exists. A cursor that
 * leads nowhere (hand-edited, or the catalog changed) falls back to the first page.
 */
export async function getCatalogPage(req: BrowseRequest): Promise<CatalogPage> {
  const { supabase, user } = await getCurrentUser();
  if (!user) return { books: [], next: null, prev: null };
  const n = BROWSE_PAGE_SIZE;

  let rows: BookRow[];
  let hasNext: boolean;
  let hasPrev: boolean;
  if (req.direction === "first") {
    rows = await firstPage(supabase, n + 1);
    hasNext = rows.length > n;
    hasPrev = false;
    rows = rows.slice(0, n);
  } else {
    const slice = await keysetSlice(supabase, req.direction, req.cursor, n + 1);
    if (slice.length === 0) return getCatalogPage({ direction: "first" });
    const more = slice.length > n;
    const page = slice.slice(0, n);
    if (req.direction === "after") {
      rows = page;
      hasNext = more;
      hasPrev = true;
    } else {
      rows = page.reverse();
      hasNext = true;
      hasPrev = more;
    }
  }

  const stats = await ratingStats(
    supabase,
    rows.map((r) => r.id),
  );
  return {
    books: rows.map((r) => ({
      bookId: r.id,
      title: r.title,
      authors: r.authors,
      coverId: r.cover_id,
      ratingCount: stats.get(r.id)?.rating_count ?? null,
      ratingAverage: stats.get(r.id)?.rating_average ?? null,
    })),
    next:
      hasNext && rows.length ? encodeCursor(edge(rows[rows.length - 1])) : null,
    prev: hasPrev && rows.length ? encodeCursor(edge(rows[0])) : null,
  };
}

/** book_rating_stats in batches of at most 100 ids (spec 05 §4). */
export async function ratingStats(supabase: Supabase, bookIds: string[]) {
  const out = new Map<
    string,
    { rating_count: number | null; rating_average: number | null }
  >();
  for (let i = 0; i < bookIds.length; i += 100) {
    const { data, error } = await supabase.rpc("book_rating_stats", {
      p_book_ids: bookIds.slice(i, i + 100),
    });
    if (error) throw new Error("Could not load ratings");
    for (const s of data ?? []) out.set(s.book_id, s);
  }
  return out;
}
