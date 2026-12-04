-- Booked. v1.5 | Migration 10: username availability check (owner decision I-1, approved with conditions 2026-12-03)
-- Purpose: let the sign-up form (G2) check whether a username is free before the account is created
-- (SDD §6.1), without giving guests access to any table and without using the service-role key.
--
-- SECURITY NOTES
-- * Exception to D17 ("guests get no app data"): this is the ONLY object anon may execute. It returns a single
--   boolean and nothing else: no id, name, avatar, visibility, or error text that depends on stored data.
-- * Accepted residual risk: anyone can learn whether a given username is registered (username enumeration).
--   This is inherent to any availability check. It applies to every account, including private and blocked
--   ones, because usernames are unique across all accounts. Mitigation is app-level rate limiting in P1
--   (ruling F, decision I-4); until then the risk is accepted by the owner (I-1).
-- * SECURITY DEFINER is required because anon has no SELECT on public.profiles. The body is one EXISTS
--   test on the unique username index, so the elevated rights cannot be used to read anything else.
--   It follows the existing DEFINER hardening (SDD §9.4): empty search_path, fully qualified names,
--   bounded input, no dynamic SQL.
--
-- INPUT RULES: identical to what sign-up accepts (revised after review, 2026-12-03).
-- * private.handle_new_user() inserts the metadata username unchanged (no trimming, no lowercasing), and the
--   profiles CHECK requires username ~ '^[a-z0-9_]{3,30}$'. This function applies exactly the same test to
--   exactly the same string, so "available" (true) is only returned for a value sign-up would accept.
-- * No normalization happens in the database. The sign-up form normalizes once (trim) in its zod schema and
--   sends the same normalized value to this function and to sign-up.
-- * Invalid input of any kind (null, too long, whitespace, uppercase, other characters, wildcards) returns
--   false. The function never raises, so an error message cannot leak anything.
--
-- COMPARISON: with search_path = '' the bare "=" between two citext values resolves to pg_catalog's
-- text = text (case-sensitive, and it cannot use the citext unique index). The citext operator is therefore
-- named explicitly: OPERATOR(extensions.=). This matches the unique constraint's case-insensitive semantics
-- and uses its index.
--
-- RACES: this check is advisory. The unique constraint on profiles.username stays the final authority:
-- if two people submit the same free name at once, the second sign-up fails with unique_violation (23505).

create function public.is_username_available(p_username text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  -- Bound the input before any other work.
  if p_username is null or pg_catalog.length(p_username) > 64 then
    return false;
  end if;

  -- Same rule as the profiles.username CHECK constraint, on the unmodified input (as sign-up stores it).
  if p_username !~ '^[a-z0-9_]{3,30}$' then
    return false;
  end if;

  -- Exact, case-insensitive equality on the unique column, using the citext operator explicitly.
  -- No pattern matching.
  return not exists (
    select 1
    from public.profiles p
    where p.username operator(extensions.=) p_username::extensions.citext
  );
end;
$$;

comment on function public.is_username_available(text) is
  'Sign-up username check (I-1). Returns only a boolean. The only function anon may execute (documented exception to D17). '
  'Username enumeration risk accepted until P1 rate limiting (ruling F).';

-- Least privilege: no one may execute it by default; then exactly the two client roles that need it.
revoke all on function public.is_username_available(text) from public;
revoke all on function public.is_username_available(text) from anon, authenticated;
grant execute on function public.is_username_available(text) to anon, authenticated;
