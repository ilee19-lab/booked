# Spec 02 · Authentication and Onboarding

| | |
|---|---|
| **Priority** | P0 |
| **Build order** | 2 (after 01) |
| **Requirement area** | AUTH |
| **Status** | Ready for approval. I-1 decided: live check via a narrow database function. **AUTH-2 needs migration M-1** (approved in principle, pending review). **AUTH-3 needs M-2** (I-6). |

## 1. Purpose and scope

Let visitors create a verified account, log in and out, and recover a password; then run onboarding steps 1 and 2 (profile setup, privacy choice). Step 3 (quiz) is spec 04. Together with 03–05 this forms the first vertical slice.

**Screens:** G1 Landing, G2 Sign up, G3 Log in and reset, O1 Profile setup, O2 Privacy choice. **Flow:** F1 (first half).

## 2. Requirements and user stories

| ID | Requirement | Source |
|---|---|---|
| REQ-AUTH-01 | Create an account with email, password, username, display name | FR-001 |
| REQ-AUTH-02 | Log in and log out | FR-002 |
| REQ-AUTH-03 | Validate registration fields with helpful errors | FR-003 |
| REQ-AUTH-04 | Guests cannot reach protected features | FR-004, D17 |
| REQ-AUTH-05 | Confirm 13 or older at registration | FR-042, D15 |
| REQ-AUTH-06 | Email verification and password reset; generic login errors; Supabase auth rate limits on | SDD §6.1 |
| REQ-AUTH-07 | Create a profile (identity at sign-up; display name, bio, avatar at O1) | FR-005, FR-006 |
| REQ-AUTH-08 | Choose public or private during onboarding, default public | FR-039, D1 |
| REQ-AUTH-09 | Avatar disclosure: profile photos are visible to everyone | D11, SDD §6.4 |
| REQ-AUTH-10 | Established authentication; no plaintext passwords | NFR-006 |

User stories: **US-001** (P0), **US-002** (P0, with spec 03), **US-014** (P0, onboarding part).

## 3. Screens and flows

As specified in UX §5 for G1, G2, G3, O1, O2 and UX §6 F1: G1 → G2 → verify email → G3 → O1 → O2 → O3 (spec 04).

## 4. Functional rules

- **[Approved]** Sign-up calls Supabase Auth with metadata keys exactly `username`, `display_name`, `age_confirmed` (`"true"`). The `handle_new_user` trigger creates the profile and rejects sign-up when `age_confirmed` is not true. Other keys are ignored.
- **[Approved]** Username: 3–30 characters, `^[a-z0-9_]{3,30}$`, unique (case-insensitive, `citext`). Set at sign-up only (decision #11).
- **[Approved]** Display name 1–50; bio 0–300; avatar JPEG, PNG, or WebP ≤ 2 MB, stored at `avatars/{user id}/…`.
- **[Approved]** Login errors are one generic message. An unverified email shows the verification-pending message.
- **[Approved]** G1 shows static curated examples only; it makes no data request (D17).
- **[Approved]** O2: Public is preselected and visible; the required copy in UX O2 is shown verbatim in meaning.
- **Onboarding progress:** O1 and O2 save immediately (owner update on `profiles`). Completion is `onboarding_completed_at`, which only `submit_quiz()` sets. A user who leaves mid-onboarding resumes at O1 (pre-filled) on next login.
- **[Approved, I-1]** Live username availability before submit, through `public.is_username_available(p_username)` (migration M-1). It returns a boolean only and is the only guest-callable function. The client trims the input once in its zod schema, then sends that same value to the check and to sign-up (the database does no trimming, so both agree). It calls the check after the field passes format validation, debounced, and shows checking / available / taken. No service-role use.
- The check is advisory. If sign-up still fails on the unique constraint (a race), the submit error maps to "Username taken" and the field is re-checked.
- **[Technical default I-10]** Avatar re-encoded in the browser before upload to drop location metadata.
- **[Wireframing #14]** Password hint text matches the Supabase Auth configuration. No invented rules.

## 5. Interactions and validation

| Field | Client (zod) | Server / database | Message |
|---|---|---|---|
| Email | Required, email format | Supabase Auth | "Enter a valid email" |
| Password | Required; configured minimum only | Supabase Auth | Configured rule |
| Username | Required, pattern, lowercase-only notice | Unique + CHECK | "Use 3–30 lowercase letters, numbers, or underscores" / "Username taken" |
| Display name | 1–50 | CHECK | Counter + "Enter a display name" |
| 13+ | Must be checked | Trigger | "You must be 13 or older to join" |
| Avatar | Type and size on selection | Storage policy | "Use a JPEG, PNG, or WebP image up to 2 MB" |
| Bio | ≤ 300 | CHECK | Counter |

Buttons disable while submitting; inputs are kept after failure.

## 6. Tables and approved functions

`auth.users` (Supabase), `profiles` (insert by trigger; owner update of `display_name`, `bio`, `avatar_path`, `visibility`), Storage bucket `avatars`. Trigger `handle_new_user`, `set_updated_at`.

## 7. Auth, authorization, RLS

- **[Approved, I-6]** O1 and O2 save through the single allowlisted profile-update action (spec 03): O1 may send `display_name`, `bio`, `avatar_path`; O2 may send `visibility`. `username` is never accepted. Database enforcement by M-2.
- `is_username_available` is executable by `anon`; no other function or table is (D17 plus the I-1 exception).
- Storage writes only under the caller's own folder; reads public.
- Server Actions call `getUser()` first; reject if null.

## 8. States

Per UX §7 rows G1, G2, G3, O1, O2: submitting, verification pending, generic credential error, reset email sent, password updated, uploading, saving, file errors.

## 9. Accessibility and responsive

Single-column centered forms at every width. Errors linked to fields; success and pending states announced. The radio-card privacy options are a real radio group with visible labels. The step header announces "Step N of 3".

## 10. Dependencies

Spec 01. M-1 applied for AUTH-2; M-2 applied for AUTH-3. Supabase Auth email templates and the site URL configured.

## 11. Acceptance criteria

- **Given** a visitor on G2 with valid fields and 13+ checked, **when** they submit, **then** an account and profile exist and the verification-pending state is shown.
- **Given** 13+ unchecked, **when** they submit, **then** submission is blocked with the inline error, and a direct API call without `age_confirmed` creates no account.
- **Given** a username with uppercase or a symbol, **when** they leave the field, **then** the format error appears and submission is blocked.
- **Given** a username already in use (any case), **when** the user finishes typing it, **then** the field shows "Username taken" before submit, and the guest's request returns only a boolean.
- **Given** two visitors submit the same free username at once, **when** the second submit fails, **then** it shows "Username taken" and no account is created.
- **Given** wrong credentials or an unknown email, **when** they log in, **then** the same generic error appears.
- **Given** a verified user who has not finished onboarding, **when** they log in, **then** they land on O1 with saved values pre-filled.
- **Given** O1, **when** the user picks a 3 MB file or a GIF, **then** the file error appears and nothing uploads.
- **Given** O1 with an avatar, **when** it uploads, **then** the stored file has no location metadata and the public-visibility notice was shown next to the control.
- **Given** O2, **when** it first renders, **then** Public is selected and the required consequence copy is visible; choosing Private and continuing saves `visibility = private`.
- **Given** a signed-in user, **when** they log out, **then** the session cookie is cleared and they land on G1.
- **Given** the password-reset flow, **when** a user requests reset for any email, **then** the same "Email sent" message appears whether or not the email exists.

## 12. Tests

- **Automated:** unit tests for zod schemas and error mapping; component test for the username field states; pgTAP covers the trigger (13+ rejection, username CHECK) and **T32** (availability function); Playwright for sign-up → verify (local Inbucket) → login → O1 → O2; an axe scan of G1–G3, O1, O2.
- **Manual:** keyboard-only sign-up; screen reader on errors; avatar metadata check on a phone photo; mobile keyboard does not cover Continue.

## 13. Exclusions

Social login, magic links, MFA, username changes, profile interests editing (I-8), the quiz (spec 04), any custom password rules.
