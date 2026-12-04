"use server";

import { mapDbError } from "@/lib/errors";
import { getCurrentUser } from "@/lib/supabase/server";
import { fieldErrors, profileUpdateSchema } from "@/lib/validation";

export type ProfileActionState = {
  ok?: boolean;
  errors?: Record<string, string>;
};

/**
 * The single allowlisted profile write (decision I-6, spec 03 §4). The strict schema accepts only
 * display_name, bio, avatar_path and visibility; `username` can never be sent. The database also
 * refuses username updates (migration 11), and RLS limits the update to the caller's own row.
 */
export async function updateProfile(
  input: unknown,
): Promise<ProfileActionState> {
  const parsed = profileUpdateSchema.safeParse(input);
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };

  const { supabase, user } = await getCurrentUser();
  if (!user)
    return { errors: { form: "Your session has ended. Please log in again." } };

  const { error } = await supabase
    .from("profiles")
    .update(parsed.data)
    .eq("id", user.id);
  if (error) return { errors: { form: mapDbError(error) } };
  return { ok: true };
}
