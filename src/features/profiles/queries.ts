import "server-only";
import { redirect } from "next/navigation";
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
