// Route protection rules (spec 01 §4, REQ-FND-04). Pure functions so they can be unit tested;
// src/proxy.ts applies them on every request.

/** Where a signed-in user with finished onboarding lands: H1 Home feed (UX G3). */
export const APP_HOME = "/home";
/** Where the quiz ends: D1 recommendations (F1: O3 → D1). */
export const DISCOVER = "/discover";
export const ONBOARDING_START = "/onboarding/profile";
export const LOGIN = "/login";

const GUEST_ONLY = ["/login", "/signup"];
const ONBOARDING_PREFIX = "/onboarding";
const APP_PREFIXES = ["/home", "/discover", "/books", "/profile"];

export type Area = "guest-only" | "public" | "onboarding" | "app";

function matches(pathname: string, prefix: string) {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

export function areaOf(pathname: string): Area {
  if (GUEST_ONLY.some((p) => matches(pathname, p))) return "guest-only";
  if (matches(pathname, ONBOARDING_PREFIX)) return "onboarding";
  if (APP_PREFIXES.some((p) => matches(pathname, p))) return "app";
  return "public"; // landing page and anything else: no redirect
}

/**
 * Returns the path to redirect to, or null to let the request through.
 * - No user → (app) and (onboarding) routes go to G3 (log in).
 * - Onboarding not finished → (app) routes go to the onboarding start (O1, resumes pre-filled).
 * - Onboarding finished → (onboarding) routes go to the app home.
 * - Signed-in users do not see the log-in or sign-up forms.
 */
export function redirectFor(
  pathname: string,
  session: { signedIn: boolean; onboardingComplete: boolean },
): string | null {
  const area = areaOf(pathname);
  if (!session.signedIn) {
    return area === "app" || area === "onboarding" ? LOGIN : null;
  }
  if (area === "guest-only") {
    return session.onboardingComplete ? APP_HOME : ONBOARDING_START;
  }
  if (area === "app" && !session.onboardingComplete) return ONBOARDING_START;
  if (area === "onboarding" && session.onboardingComplete) return APP_HOME;
  return null;
}
