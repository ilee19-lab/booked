-- Booked. v1.5 | Migration 11: usernames cannot be changed by clients (owner decision I-6 / UX decision #11, approved 2026-12-03)
-- Purpose: migration 8 granted authenticated UPDATE on profiles.username, so a signed-in user could change their
-- own username with a direct Data API call even though the app never offers it. This migration removes that path
-- in the database, so the app's allowlisted update action is not the only line of defense.
--
-- WHAT CHANGES
-- * Before: authenticated may UPDATE (username, display_name, bio, avatar_path, visibility).
-- * After:  authenticated may UPDATE (display_name, bio, avatar_path, visibility). Nothing else changes.
--
-- WHAT IS PRESERVED
-- * Sign-up: private.handle_new_user() (SECURITY DEFINER, runs as the migration owner) inserts the username.
--   It does not depend on any client grant, so sign-up is unaffected.
-- * The owner-only RLS policy profiles_update_own is unchanged; it still limits updates to the caller's own row.
-- * The service role (server-only, catalog import) keeps its platform defaults; it is not used for profiles.
--
-- BYPASS REVIEW (see docs/security/SECURITY.md §5)
-- * No client-callable function updates profiles.username (only submit_quiz() updates profiles, and only
--   onboarding_completed_at). No trigger copies a username from anywhere after sign-up.
-- * auth.updateUser({ data: { username } }) changes auth metadata only; handle_new_user runs on INSERT, not UPDATE,
--   so profiles.username does not change. The app must never read the username from auth metadata.

-- Migration 8 granted COLUMN-level UPDATE (username, display_name, bio, avatar_path, visibility); it never granted
-- table-level UPDATE. Both revokes below are kept on purpose:
-- 1. Table-level revoke: removes any table-level UPDATE (none today) and, in PostgreSQL 16, also clears the
--    column-level UPDATE entries (verified locally from pg_attribute.attacl).
-- 2. Explicit column-level revoke of username: states the intent directly and does not depend on (1)'s
--    cascading behavior, so the username grant is removed even if (1) ever changes.
revoke update on table public.profiles from public, anon, authenticated;
revoke update (username) on public.profiles from public, anon, authenticated;

-- Re-grant only the approved editable fields (FR-006 name, bio, image; FR-039 visibility).
grant update (display_name, bio, avatar_path, visibility) on public.profiles to authenticated;
