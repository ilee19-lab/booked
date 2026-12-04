import { readFileSync } from "node:fs";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";

// Test readers created through the normal public API, exactly as the app does it: sign up, verify
// through the emailed link (local Mailpit), sign in, then act as that reader under RLS.
// Only the local publishable key from .env.local is used; no service key (owner decision 5).

const MAILPIT = "http://127.0.0.1:54324";
export const PASSWORD = "Booked-e2e-pass-1";

function localEnv() {
  const env: Record<string, string> = {};
  for (const line of readFileSync(".env.local", "utf8").split(/\r?\n/)) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*"?([^"]*)"?\s*$/.exec(line);
    if (m) env[m[1]] = m[2];
  }
  const url = env.NEXT_PUBLIC_SUPABASE_URL;
  const key = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key)
    throw new Error(".env.local is missing the local Supabase values");
  if (!/^http:\/\/(127\.0\.0\.1|localhost):/.test(url))
    throw new Error("e2e readers are created on the local stack only");
  return { url, key };
}

export function uniqueName(prefix: string) {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

/** Reads the confirmation link from the local Mailpit inbox. */
export async function verificationLink(email: string): Promise<string> {
  for (let attempt = 0; attempt < 20; attempt++) {
    const search = await fetch(
      `${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:"${email}"`)}`,
    ).then((r) => r.json());
    const id = search.messages?.[0]?.ID;
    if (id) {
      const message = await fetch(`${MAILPIT}/api/v1/message/${id}`).then((r) =>
        r.json(),
      );
      const match = /href="([^"]*\/auth\/v1\/verify[^"]*)"/.exec(
        message.HTML ?? "",
      );
      if (match) return match[1].replaceAll("&amp;", "&");
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`No verification email for ${email}`);
}

export type Reader = {
  id: string;
  email: string;
  username: string;
  client: SupabaseClient<Database>;
};

/** Sign up, verify by following the emailed link, then sign in. Two Auth sign-in/sign-up calls. */
export async function createReader(prefix: string): Promise<Reader> {
  const { url, key } = localEnv();
  const client = createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const username = uniqueName(prefix);
  const email = `${username}@example.test`;
  const { error: signUpError } = await client.auth.signUp({
    email,
    password: PASSWORD,
    options: {
      emailRedirectTo: "http://localhost:3100/login?verified=1",
      data: {
        username,
        display_name: `Reader ${prefix}`,
        age_confirmed: "true",
      },
    },
  });
  if (signUpError) throw signUpError;
  // Opening the link is what verifies the address; where it redirects to does not matter here.
  await fetch(await verificationLink(email), { redirect: "manual" });
  const { data, error } = await client.auth.signInWithPassword({
    email,
    password: PASSWORD,
  });
  if (error || !data.user) throw error ?? new Error("sign-in failed");
  return { id: data.user.id, email, username, client };
}

/** Finishes onboarding the way O3 does: submit_quiz with one genre answer. */
export async function completeOnboarding(reader: Reader) {
  const { data: questions, error } = await reader.client
    .from("quiz_questions")
    .select("id, min_selections, quiz_options(id)")
    .eq("is_active", true)
    .order("group_no")
    .order("position");
  if (error || !questions) throw error ?? new Error("no quiz");
  // One option for every question that requires an answer (the genre question).
  const answers = questions
    .filter((q) => (q.min_selections ?? 0) > 0)
    .map((q) => q.quiz_options[0].id);
  const { error: submitError } = await reader.client.rpc("submit_quiz", {
    p_option_ids: answers,
  });
  if (submitError) throw submitError;
}

export async function bookIdByTitle(reader: Reader, title: string) {
  const { data, error } = await reader.client
    .from("books")
    .select("id")
    .eq("title", title)
    .single();
  if (error || !data) throw error ?? new Error(`no book ${title}`);
  return data.id;
}
