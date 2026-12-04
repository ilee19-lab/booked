import { describe, expect, it } from "vitest";
import {
  GENERIC_ERROR,
  LOGIN_ERROR,
  USERNAME_TAKEN,
  mapDbError,
  mapLogInError,
  mapSignUpError,
} from "@/lib/errors";

describe("mapDbError (spec 01 §5 codes)", () => {
  it("maps 23505, 23514 and 42501, and hides anything else", () => {
    expect(mapDbError({ code: "23505" })).toMatch(/already exists/);
    expect(mapDbError({ code: "23514" })).toMatch(/not valid/);
    expect(mapDbError({ code: "42501" })).toMatch(/permission/);
    expect(mapDbError({ code: "XX000", message: "internal detail" })).toBe(
      GENERIC_ERROR,
    );
    expect(mapDbError(null)).toBe(GENERIC_ERROR);
  });
});

describe("mapLogInError (generic errors, UX G3)", () => {
  it("returns the same message for a wrong password and an unknown email", () => {
    expect(
      mapLogInError({
        code: "invalid_credentials",
        message: "Invalid login credentials",
      }),
    ).toBe(LOGIN_ERROR);
    expect(mapLogInError({ code: "user_not_found" })).toBe(LOGIN_ERROR);
  });
  it("shows the verification-pending message for unconfirmed email", () => {
    expect(mapLogInError({ code: "email_not_confirmed" })).toMatch(/verify/);
  });
});

describe("mapSignUpError", () => {
  it("maps a database failure from the profile trigger to 'Username taken' (race after the check)", () => {
    expect(
      mapSignUpError({
        code: "unexpected_failure",
        message: "Database error saving new user",
      }),
    ).toEqual({ field: "username", message: USERNAME_TAKEN });
  });
  it("maps weak passwords to the password field using Supabase's own rule text", () => {
    expect(
      mapSignUpError({
        code: "weak_password",
        message: "Password should be at least 6 characters.",
      }),
    ).toEqual({
      field: "password",
      message: "Password should be at least 6 characters.",
    });
  });
  it("never echoes unknown error text", () => {
    expect(
      mapSignUpError({ code: "something_new", message: "stack trace" }),
    ).toEqual({
      field: "form",
      message: GENERIC_ERROR,
    });
  });
  it("maps rate limiting to a slow-down message", () => {
    expect(mapSignUpError({ status: 429 }).message).toMatch(/slow down/);
  });
});
