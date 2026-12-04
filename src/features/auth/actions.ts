"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { mapLogInError, mapSignUpError } from "@/lib/errors";
import { APP_HOME, ONBOARDING_START } from "@/lib/routing";
import { createClient } from "@/lib/supabase/server";
import { fieldErrors, logInSchema, signUpSchema } from "@/lib/validation";

export type FormState = {
  ok?: boolean;
  errors?: Record<string, string>;
};

async function siteOrigin() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto =
    h.get("x-forwarded-proto") ??
    (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

/** G2 sign-up (AUTH-2). Metadata keys are exactly username, display_name, age_confirmed (spec 02 §4). */
export async function signUp(input: unknown): Promise<FormState> {
  const parsed = signUpSchema.safeParse(input);
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };
  const { email, password, username, displayName } = parsed.data;

  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      // After the email link verifies the account, the reader logs in (F1: verify → G3).
      emailRedirectTo: `${await siteOrigin()}/login?verified=1`,
      data: { username, display_name: displayName, age_confirmed: "true" },
    },
  });
  if (error) {
    const mapped = mapSignUpError(error);
    return { errors: { [mapped.field]: mapped.message } };
  }
  // With email confirmation on, no session exists yet; make sure none lingers.
  await supabase.auth.signOut();
  return { ok: true };
}

/** G3 log in (AUTH-1). One generic error; onboarding status decides where the reader lands. */
export async function logIn(input: unknown): Promise<FormState> {
  const parsed = logInSchema.safeParse(input);
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error || !data.user) return { errors: { form: mapLogInError(error) } };

  const { data: profile } = await supabase
    .from("profiles")
    .select("onboarding_completed_at")
    .eq("id", data.user.id)
    .maybeSingle();
  redirect(profile?.onboarding_completed_at ? APP_HOME : ONBOARDING_START);
}

/** Log out (AUTH-1): clears the session cookie and returns to G1. */
export async function logOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
