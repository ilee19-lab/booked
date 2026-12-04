-- Booked. v1.5 | Migration 13: Open Library identity and cover fields on books (D10, narrowed; owner decision 2026-12-04)
-- Purpose: show real covers for the verified seed books. SDD v1.5 §9.1 / §5.5 list four Open Library fields on
-- books, all gated by D10. The owner narrowed D10 to the 32 manually checked seed books ("option A") and approved
-- three of the fields; page_count_median stays out (nothing uses it yet). Future catalog imports remain conditional
-- on the full D10 test and the T30 merge rehearsal.
--
-- CHANGE (additive only):
--   ol_work_id        text     Open Library work key, e.g. '/works/OL27482W' (SDD §9.1). Identity of the book;
--                              unique when present. Null for books without a verified match.
--   cover_id          integer  Open Library cover ID (search field cover_i). The image URL is built when the page
--                              renders (Covers API). Null shows the placeholder cover.
--   cover_edition_key text     The edition the cover came from, e.g. 'OL7353617M'. Never displayed.
-- All three are nullable, so existing rows and inserts that omit them (tests, fixtures) keep working.
--
-- PRESERVED: no RLS, policy or grant changes. Migration 8 grants table-level SELECT on books to authenticated (it
-- covers new columns) and no INSERT/UPDATE/DELETE to any client role; books stay reference data written only by the
-- service role (seed, future import). anon still has no access. Triggers are unchanged: books_set_updated_at fires
-- on any update; books_set_search_vector only on title/authors. Verified by T35.

alter table public.books
  add column ol_work_id        text,
  add column cover_id          integer,
  add column cover_edition_key text;

alter table public.books
  add constraint books_ol_work_id_key unique (ol_work_id),
  add constraint books_ol_work_id_format check (ol_work_id ~ '^/works/OL[1-9][0-9]*W$'),
  add constraint books_cover_id_positive check (cover_id > 0),
  add constraint books_cover_edition_key_format check (cover_edition_key ~ '^OL[1-9][0-9]*M$');

comment on column public.books.ol_work_id is 'Open Library work key (/works/OL…W); unique; never changes once set (SDD §9.1, D10)';
comment on column public.books.cover_id is 'Open Library cover ID; URL built at render time; null shows the placeholder (D10)';
comment on column public.books.cover_edition_key is 'Edition the cover came from (OL…M); never displayed (D10)';
