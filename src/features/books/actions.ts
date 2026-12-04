"use server";

import { GENERIC_ERROR } from "@/lib/errors";
import { getCurrentUser } from "@/lib/supabase/server";
import { bookIdSchema } from "@/lib/validation";
import type { ShelfStatus } from "./shelf";

export type SaveResult = { status: ShelfStatus } | { error: string };

/**
 * D2 Save to Want to Read (DISC-5, I-2). Insert only, never upsert: user_id comes from the column
 * default (auth.uid()) and the grant allows only (book_id, status). If a row already exists (another
 * tab, or a status set elsewhere) the unique conflict is answered by re-reading the stored status,
 * so nothing is ever overwritten.
 */
export async function saveToWantToRead(rawBookId: string): Promise<SaveResult> {
  const parsed = bookIdSchema.safeParse(rawBookId);
  if (!parsed.success) return { error: GENERIC_ERROR };
  const bookId = parsed.data;

  const { supabase, user } = await getCurrentUser();
  if (!user) return { error: "Your session has ended. Please log in again." };

  const { error } = await supabase
    .from("shelf_entries")
    .insert({ book_id: bookId, status: "want_to_read" });

  if (error && error.code !== "23505") return { error: GENERIC_ERROR };

  const { data, error: readError } = await supabase
    .from("shelf_entries")
    .select("status")
    .eq("user_id", user.id)
    .eq("book_id", bookId)
    .maybeSingle();
  if (readError || !data) return { error: GENERIC_ERROR };

  // No revalidatePath here: it would clear the browser's page cache, so Back to D1 would reload it and
  // lose the grid position (spec 05 §5). The button shows the new state itself, D2 is rendered fresh
  // on every new visit, and D1's recommendations only change when the reader presses Refresh.
  return { status: data.status };
}
