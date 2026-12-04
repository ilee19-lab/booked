import "server-only";
import { redirect } from "next/navigation";
import { ratingStats } from "@/features/discovery/queries";
import { LOGIN } from "@/lib/routing";
import { getCurrentUser } from "@/lib/supabase/server";

/** The signed-in reader's own profile row (RLS: owners can always read their own row). */
export async function getOwnProfile() {
  const { supabase, user } = await getCurrentUser();
  if (!user) redirect(LOGIN);
  const { data, error } = await supabase
    .from("profiles")
    .select(
      "id, username, display_name, bio, visibility, onboarding_completed_at",
    )
    .eq("id", user.id)
    .single();
  if (error || !data) throw new Error("Could not load your profile");
  return data;
}

export type ShelfBook = {
  bookId: string;
  title: string;
  authors: string[];
  coverId: number | null;
  ratingCount: number | null;
  ratingAverage: number | null;
};

export type OwnPost = {
  id: string;
  createdAt: string;
  book: { id: string; title: string; authors: string[] };
  rating: number | null;
  body: string | null;
  updateType: "started" | "progress" | "finished" | null;
  progressPercent: number | null;
};

export type MyProfilePage = {
  username: string;
  displayName: string;
  bio: string | null;
  followerCount: number;
  followingCount: number;
  interests: string[];
  wantToRead: ShelfBook[];
  reviews: OwnPost[];
  updates: OwnPost[];
};

/** Rows shown per section; full history views and paging come later (not in the P0 spec). */
export const PROFILE_SECTION_LIMIT = 50;

/**
 * P1 My profile (PROF-1): header, quiz interests (read-only, I-8), Want to Read (D18), the reader's
 * reviews and reading updates. Every read is the reader's own RLS-filtered query; counts come from
 * get_profile_card, the approved function for profile cards.
 */
export async function getMyProfilePage(): Promise<MyProfilePage> {
  const profile = await getOwnProfile();
  const { supabase } = await getCurrentUser();

  const postsOf = (type: "review" | "reading_update") =>
    supabase
      .from("posts")
      .select(
        "id, rating, body, update_type, progress_percent, created_at, books(id, title, authors)",
      )
      .eq("author_id", profile.id)
      .eq("post_type", type)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(PROFILE_SECTION_LIMIT);

  const [cardRes, prefsRes, shelfRes, reviewsRes, updatesRes] =
    await Promise.all([
      supabase.rpc("get_profile_card", { p_username: profile.username }),
      supabase
        .from("user_preferences")
        .select("tags(name)")
        .eq("user_id", profile.id),
      supabase
        .from("shelf_entries")
        .select("book_id, added_at, books(id, title, authors, cover_id)")
        .eq("user_id", profile.id)
        .eq("status", "want_to_read")
        .order("added_at", { ascending: false })
        .order("book_id")
        .limit(PROFILE_SECTION_LIMIT),
      postsOf("review"),
      postsOf("reading_update"),
    ]);
  if (
    cardRes.error ||
    prefsRes.error ||
    shelfRes.error ||
    reviewsRes.error ||
    updatesRes.error
  )
    throw new Error("Could not load your profile");

  const card = cardRes.data?.[0];
  const shelf = (shelfRes.data ?? []).flatMap((s) =>
    s.books ? [s.books] : [],
  );
  const stats = await ratingStats(
    supabase,
    shelf.map((b) => b.id),
  );
  const toPosts = (rows: typeof reviewsRes.data): OwnPost[] =>
    (rows ?? []).flatMap((p) =>
      p.books
        ? [
            {
              id: p.id,
              createdAt: p.created_at,
              book: p.books,
              rating: p.rating,
              body: p.body,
              updateType: p.update_type,
              progressPercent: p.progress_percent,
            },
          ]
        : [],
    );

  return {
    username: profile.username,
    displayName: profile.display_name,
    bio: profile.bio,
    followerCount: card?.follower_count ?? 0,
    followingCount: card?.following_count ?? 0,
    interests: (prefsRes.data ?? [])
      .flatMap((p) => (p.tags ? [p.tags.name] : []))
      .sort((a, b) => a.localeCompare(b)),
    wantToRead: shelf.map((b) => ({
      bookId: b.id,
      title: b.title,
      authors: b.authors,
      coverId: b.cover_id,
      ratingCount: stats.get(b.id)?.rating_count ?? null,
      ratingAverage: stats.get(b.id)?.rating_average ?? null,
    })),
    reviews: toPosts(reviewsRes.data),
    updates: toPosts(updatesRes.data),
  };
}
