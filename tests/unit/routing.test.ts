import { describe, expect, it } from "vitest";
import { APP_HOME, LOGIN, ONBOARDING_START, redirectFor } from "@/lib/routing";

const guest = { signedIn: false, onboardingComplete: false };
const newUser = { signedIn: true, onboardingComplete: false };
const done = { signedIn: true, onboardingComplete: true };

// Spec 01 §4 / §11: the three redirect rules, plus guest-only pages.
describe("redirectFor", () => {
  it("sends guests from app and onboarding routes to log in", () => {
    expect(redirectFor("/discover", guest)).toBe(LOGIN);
    expect(redirectFor("/onboarding/quiz", guest)).toBe(LOGIN);
  });

  it("lets guests see the landing, log-in and sign-up pages", () => {
    expect(redirectFor("/", guest)).toBeNull();
    expect(redirectFor("/login", guest)).toBeNull();
    expect(redirectFor("/signup", guest)).toBeNull();
  });

  it("sends users who have not finished onboarding from app routes to onboarding", () => {
    expect(redirectFor("/discover", newUser)).toBe(ONBOARDING_START);
    expect(redirectFor("/onboarding/privacy", newUser)).toBeNull();
  });

  it("sends users who finished onboarding away from onboarding routes", () => {
    expect(redirectFor("/onboarding/profile", done)).toBe(APP_HOME);
    expect(redirectFor("/discover", done)).toBeNull();
  });

  it("keeps signed-in users off the log-in and sign-up forms", () => {
    expect(redirectFor("/login", newUser)).toBe(ONBOARDING_START);
    expect(redirectFor("/signup", done)).toBe(APP_HOME);
  });

  it("does not treat look-alike paths as protected", () => {
    expect(redirectFor("/discovery-guide", guest)).toBeNull();
  });
});
