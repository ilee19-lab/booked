import { describe, expect, it } from "vitest";
import {
  BIO_MAX,
  DISPLAY_NAME_MAX,
  fieldErrors,
  messages,
  profileUpdateSchema,
  quizSubmissionSchema,
  signUpSchema,
  usernameSchema,
} from "@/lib/validation";

const validSignUp = {
  email: "reader@example.test",
  password: "secret-pass",
  username: "reader_one",
  displayName: "Reader One",
  ageConfirmed: true,
};

describe("usernameSchema (mirrors profiles.username CHECK)", () => {
  it.each(["abc", "reader_one", "a".repeat(30), "user_123"])(
    "accepts %s",
    (v) => {
      expect(usernameSchema.safeParse(v).success).toBe(true);
    },
  );

  it("trims once, so the checked value is the value sent to sign-up (I-1)", () => {
    expect(usernameSchema.parse("  reader_one ")).toBe("reader_one");
  });

  it("rejects uppercase with a clear message", () => {
    const r = usernameSchema.safeParse("Reader_One");
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]?.message).toBe(messages.usernameUppercase);
  });

  it.each(["ab", "a".repeat(31), "read-er", "read er", "réader", "reader!"])(
    "rejects %s",
    (v) => {
      expect(usernameSchema.safeParse(v).success).toBe(false);
    },
  );
});

describe("signUpSchema", () => {
  it("accepts valid input", () => {
    expect(signUpSchema.safeParse(validSignUp).success).toBe(true);
  });

  it("requires the 13+ confirmation", () => {
    const r = signUpSchema.safeParse({ ...validSignUp, ageConfirmed: false });
    expect(r.success).toBe(false);
    expect(fieldErrors(r.error!).ageConfirmed).toBe(messages.age);
  });

  it("limits the display name to 1–50 characters", () => {
    expect(
      signUpSchema.safeParse({ ...validSignUp, displayName: "  " }).success,
    ).toBe(false);
    expect(
      signUpSchema.safeParse({
        ...validSignUp,
        displayName: "x".repeat(DISPLAY_NAME_MAX + 1),
      }).success,
    ).toBe(false);
  });

  it("rejects a malformed email", () => {
    const r = signUpSchema.safeParse({ ...validSignUp, email: "not-an-email" });
    expect(fieldErrors(r.error!).email).toBe(messages.email);
  });

  it("invents no password rule beyond 'not empty' (UX #14)", () => {
    expect(
      signUpSchema.safeParse({ ...validSignUp, password: "a" }).success,
    ).toBe(true);
    expect(
      signUpSchema.safeParse({ ...validSignUp, password: "" }).success,
    ).toBe(false);
  });
});

describe("profileUpdateSchema (allowlist, decision I-6)", () => {
  it("accepts only the four allowed fields", () => {
    expect(
      profileUpdateSchema.safeParse({ display_name: "Ann", bio: "Hi" }).success,
    ).toBe(true);
    expect(
      profileUpdateSchema.safeParse({ visibility: "private" }).success,
    ).toBe(true);
  });

  it("rejects username, even alongside allowed fields", () => {
    expect(
      profileUpdateSchema.safeParse({ username: "new_name" }).success,
    ).toBe(false);
    expect(
      profileUpdateSchema.safeParse({
        display_name: "Ann",
        username: "new_name",
      }).success,
    ).toBe(false);
  });

  it("rejects any other unknown key", () => {
    expect(
      profileUpdateSchema.safeParse({ onboarding_completed_at: "2026-01-01" })
        .success,
    ).toBe(false);
  });

  it("stores an empty bio as null and enforces the 300-character limit", () => {
    expect(profileUpdateSchema.parse({ bio: "   " })).toEqual({ bio: null });
    expect(
      profileUpdateSchema.safeParse({ bio: "x".repeat(BIO_MAX + 1) }).success,
    ).toBe(false);
  });

  it("rejects an empty update and unknown visibility values", () => {
    expect(profileUpdateSchema.safeParse({}).success).toBe(false);
    expect(
      profileUpdateSchema.safeParse({ visibility: "friends" }).success,
    ).toBe(false);
  });
});

describe("quizSubmissionSchema", () => {
  it("accepts a set of positive option ids", () => {
    expect(quizSubmissionSchema.safeParse([1, 5, 9]).success).toBe(true);
  });
  it("rejects duplicates, non-integers and more than 100 ids", () => {
    expect(quizSubmissionSchema.safeParse([1, 1]).success).toBe(false);
    expect(quizSubmissionSchema.safeParse([1.5]).success).toBe(false);
    expect(
      quizSubmissionSchema.safeParse(
        Array.from({ length: 101 }, (_, i) => i + 1),
      ).success,
    ).toBe(false);
  });
});
