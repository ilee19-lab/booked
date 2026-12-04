# Proposed SDD v1.5 Amendments for Migrations 10 and 11

Status: **proposed, not applied.** The SDD is owner-controlled; these edits keep it consistent with the approved migrations M-1 (I-1) and M-2 (I-6). No other rule changes.

| SDD section | Current text (summary) | Proposed change |
|---|---|---|
| §2 decision register | — | Add I-1, I-2, I-6, I-8, I-9, I-14, I-15 (owner, 3 Dec 2026) with links to `docs/decisions/OPEN-DECISIONS.md`. |
| §5.3 Functions | 12 SQL functions | Add `public.is_username_available(text)` (DEFINER, boolean only, anon + authenticated). Count becomes **13 SQL functions**; DEFINER count becomes **15** (12 SQL + 3 trigger). |
| §6.1 Authentication | "Username availability is checked before the account is created" | Add: "through `is_username_available()`, the only function guests may execute (exception to D17, I-1). Username enumeration risk accepted until P1 rate limiting (ruling F)." |
| §6.2 / D17 | Guests cannot read or write any table | Add the single function exception; table access unchanged. |
| §6.3 Policies by table, profiles Update | "column grant on username, display_name, bio, avatar_path, visibility only" | "column grant on display_name, bio, avatar_path, visibility only. The username is set at sign-up by `handle_new_user` and cannot be changed by clients (decision #11, I-6, migration 11)." |
| §6.5 / §9.4 tests | T1–T30 (T31 planned) | Add **T32** (username availability) and **T33** (username immutability), files `supabase/tests/032_*.test.sql`, `033_*.test.sql`. |
| §12.4 / R5 | profiles writable columns include username | Note superseded for `username` by I-6 / migration 11. |
| §8.1 Guardrails | No new trigger functions without updating the SDD | Note: migration 10 adds one SQL function (not a trigger), recorded here. |
| §5.3 Functions (F-1) | `get_profile_card`, `get_follow_list` compare usernames with `=` | Note migration 12: comparisons use `OPERATOR(extensions.=)` / `OPERATOR(extensions.>)` so lookups are case-insensitive and indexed under `search_path = ''`. Add hardening rule to §9.4: name citext operators explicitly in functions with an empty search_path. Add **T34**. |
| §3 PRD amendments | FR-006 includes interests | Note I-8: FR-006 interest editing is delivered with FR-013 (P1). |
