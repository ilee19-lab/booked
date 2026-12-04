import { z } from "zod";

// Shared zod schemas. Limits mirror the database CHECK constraints (migration 3, UX §2.3),
// so the browser and the server reject the same input the database would.

export const USERNAME_PATTERN = /^[a-z0-9_]{3,30}$/;
export const DISPLAY_NAME_MAX = 50;
export const BIO_MAX = 300;

export const messages = {
  email: "Enter a valid email",
  password: "Enter a password",
  username: "Use 3–30 lowercase letters, numbers, or underscores",
  usernameUppercase: "Usernames use lowercase letters only",
  displayName: "Enter a display name",
  displayNameLong: `Use ${DISPLAY_NAME_MAX} characters or fewer`,
  bioLong: `Use ${BIO_MAX} characters or fewer`,
  age: "You must be 13 or older to join",
} as const;

/** The client trims once; the trimmed value goes to both the availability check and sign-up (I-1). */
export const usernameSchema = z
  .string()
  .trim()
  .refine((v) => v === v.toLowerCase(), messages.usernameUppercase)
  .refine((v) => USERNAME_PATTERN.test(v), messages.username);

export const displayNameSchema = z
  .string()
  .trim()
  .min(1, messages.displayName)
  .max(DISPLAY_NAME_MAX, messages.displayNameLong);

export const bioSchema = z.string().max(BIO_MAX, messages.bioLong);

/** Password: no invented rules (UX #14). Supabase Auth applies its configured minimum. */
export const passwordSchema = z.string().min(1, messages.password);

export const signUpSchema = z.object({
  email: z.string().trim().pipe(z.email(messages.email)),
  password: passwordSchema,
  username: usernameSchema,
  displayName: displayNameSchema,
  ageConfirmed: z.literal(true, { error: messages.age }),
});
export type SignUpInput = z.infer<typeof signUpSchema>;

export const logInSchema = z.object({
  email: z.string().trim().pipe(z.email(messages.email)),
  password: passwordSchema,
});

/**
 * The only shape accepted by updateProfile (decision I-6). `.strict()` rejects unknown keys,
 * so `username` (or anything else) can never be sent. All fields optional: O1 sends name and bio,
 * O2 sends visibility. avatar_path is allowed by the decision; the uploader comes after the slice.
 */
export const profileUpdateSchema = z
  .object({
    display_name: displayNameSchema.optional(),
    bio: bioSchema
      .transform((v) => (v.trim() === "" ? null : v))
      .nullable()
      .optional(),
    avatar_path: z.string().max(512).nullable().optional(),
    visibility: z.enum(["public", "private"]).optional(),
  })
  .strict()
  .refine((v) => Object.keys(v).length > 0, "Nothing to update");
export type ProfileUpdate = z.infer<typeof profileUpdateSchema>;

/** Quiz submission: a set of option ids (submit_quiz validates the rest). */
export const quizSubmissionSchema = z
  .array(z.number().int().positive())
  .max(100)
  .refine((ids) => new Set(ids).size === ids.length, "Duplicate answers");

/** A book id from a URL or form (D2 route, Save to Want to Read). */
export const bookIdSchema = z.uuid();

/**
 * Catalog browse position (DISC-2, I-3): the (title, id) of the book at a page edge, so paging is
 * keyset based (title A–Z, ties broken by id). Lives in the URL, so Back restores the page.
 */
export const BROWSE_TITLE_MAX = 1000;
export const browseCursorSchema = z.tuple([
  z.string().min(1).max(BROWSE_TITLE_MAX),
  bookIdSchema,
]);
export type BrowseCursor = z.infer<typeof browseCursorSchema>;

/** First error message per field, for showing inline errors. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    out[key] ??= issue.message;
  }
  return out;
}
