import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "@/lib/database.types";
import { areaOf, redirectFor } from "@/lib/routing";
import { supabaseEnv } from "@/lib/supabase/env";

// Next.js 16 "proxy" (formerly middleware.ts; owner decision 4 Dec 2026).
// Refreshes the Supabase session cookie and applies the redirect rules in src/lib/routing.ts.
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const { url, key } = supabaseEnv();

  const supabase = createServerClient<Database>(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet)
          request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
      },
    },
  });

  // getUser() verifies the token with Supabase Auth (never the unverified session read on the server).
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let onboardingComplete = false;
  const { pathname } = request.nextUrl;
  if (user && areaOf(pathname) !== "public") {
    const { data } = await supabase
      .from("profiles")
      .select("onboarding_completed_at")
      .eq("id", user.id)
      .maybeSingle();
    onboardingComplete = Boolean(data?.onboarding_completed_at);
  }

  const target = redirectFor(pathname, {
    signedIn: Boolean(user),
    onboardingComplete,
  });
  if (target && target !== pathname) {
    const redirect = NextResponse.redirect(new URL(target, request.url));
    // Keep any refreshed session cookies on the redirect.
    for (const cookie of response.cookies.getAll())
      redirect.cookies.set(cookie);
    return redirect;
  }
  return response;
}

export const config = {
  // Skip static files and images so they load without an auth round trip.
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
