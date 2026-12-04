"use server";

import { revalidatePath } from "next/cache";
import { GENERIC_ERROR } from "@/lib/errors";
import { getCurrentUser } from "@/lib/supabase/server";

/** D1 Refresh: recompute the reader's recommendations, then re-read them (spec 05 §4). */
export async function refreshRecommendations(): Promise<{ error?: string }> {
  const { supabase, user } = await getCurrentUser();
  if (!user) return { error: "Your session has ended. Please log in again." };
  const { error } = await supabase.rpc("refresh_recommendations");
  if (error) return { error: GENERIC_ERROR };
  revalidatePath("/discover");
  return {};
}
