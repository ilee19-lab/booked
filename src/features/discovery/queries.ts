import "server-only";
import { getCurrentUser } from "@/lib/supabase/server";

export type RecommendationCard = {
  bookId: string;
  title: string;
  authors: string[];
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
    .select("book_id, score, matched_tag_ids, books(title, authors)")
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
        tagNames: r.matched_tag_ids
          .map((id) => tagName.get(id))
          .filter((n): n is string => !!n),
        ratingCount: s?.rating_count ?? null,
        ratingAverage: s?.rating_average ?? null,
      },
    ];
  });
}
