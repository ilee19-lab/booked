// One place that turns database and Auth errors into user-facing messages (spec 01 §5).
// Never show raw error text: it can reveal internals.

export const GENERIC_ERROR = "Something went wrong. Please try again.";
export const LOGIN_ERROR = "Email or password is incorrect";
export const USERNAME_TAKEN = "Username taken";

type PgLikeError =
  { code?: string | null; message?: string | null } | null | undefined;

export function mapDbError(error: PgLikeError): string {
  switch (error?.code) {
    case "23505":
      return "That already exists.";
    case "23514":
      return "Some details are not valid.";
    case "42501":
      return "You don't have permission to do that.";
    default:
      return GENERIC_ERROR;
  }
}

type AuthLikeError = {
  code?: string | null;
  message?: string | null;
  status?: number;
} | null;

export type SignUpErrorResult =
  | { field: "username"; message: string }
  | { field: "password"; message: string }
  | { field: "email"; message: string }
  | { field: "ageConfirmed"; message: string }
  | { field: "form"; message: string };

/**
 * Sign-up failures. The profile is created by a database trigger, so a duplicate username (race after
 * the availability check) surfaces from Auth as a database error; map it to "Username taken" (I-1).
 */
export function mapSignUpError(error: AuthLikeError): SignUpErrorResult {
  const code = error?.code ?? "";
  const message = (error?.message ?? "").toLowerCase();
  if (code === "weak_password") {
    return {
      field: "password",
      message: error?.message ?? "Choose a stronger password",
    };
  }
  if (code === "email_address_invalid" || code === "validation_failed") {
    return { field: "email", message: "Enter a valid email" };
  }
  if (code === "user_already_exists" || code === "email_exists") {
    // Do not confirm whether an email is registered beyond what Supabase already does.
    return {
      field: "form",
      message: "We couldn't create that account. Try logging in instead.",
    };
  }
  if (message.includes("13 or older")) {
    return {
      field: "ageConfirmed",
      message: "You must be 13 or older to join",
    };
  }
  if (
    code === "unexpected_failure" ||
    message.includes("database error saving new user")
  ) {
    // The only unique column the trigger writes besides the id is the username.
    return { field: "username", message: USERNAME_TAKEN };
  }
  if (
    code === "over_email_send_rate_limit" ||
    code === "over_request_rate_limit" ||
    error?.status === 429
  ) {
    return {
      field: "form",
      message: "Please slow down and try again in a moment.",
    };
  }
  return { field: "form", message: GENERIC_ERROR };
}

/** Log-in failures: one generic message, except the verification-pending case (UX G3). */
export function mapLogInError(error: AuthLikeError): string {
  if (error?.code === "email_not_confirmed") {
    return "Check your email to verify your account before logging in.";
  }
  if (error?.code === "over_request_rate_limit" || error?.status === 429) {
    return "Please slow down and try again in a moment.";
  }
  return LOGIN_ERROR;
}
