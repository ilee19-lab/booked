-- Booked. v1.4 | Migration 1 of 9: schemas, extensions, default privileges
-- Source of truth: Booked. System Design Document v1.4 (SDD) and Schema Sign-Off Package (Approved with Conditions, 2026-12-03).
-- Scope: approved stable schema only. Open Library-specific books columns are excluded until D10 passes.

-- Internal helper and trigger functions live in a schema that the Supabase Data API does not expose (SDD §9.4).
create schema if not exists private;

-- Supabase installs extensions into the "extensions" schema. All references are schema-qualified (SDD §9.4, item 2).
create schema if not exists extensions;
create extension if not exists citext with schema extensions;
create extension if not exists pg_trgm with schema extensions;

-- Clients may not create objects in either schema (SDD §9.4, item 8).
revoke create on schema public from public, anon, authenticated;
revoke all on schema private from public, anon, authenticated;
-- Policies call private.can_view_profile() and private.has_block_with() as the querying role, so that role needs USAGE only.
grant usage on schema private to authenticated;

-- New functions are not executable by PUBLIC, anon or authenticated unless granted explicitly (SDD §9.4, item 3).
-- Migrations run as the postgres role, so these defaults apply to every function created below.
alter default privileges in schema public  revoke execute on functions from public, anon, authenticated;
alter default privileges in schema private revoke execute on functions from public, anon, authenticated;

-- Tables are granted explicitly per table in migration 8 (column grants, SDD §6.3 and §12.4).
alter default privileges in schema public revoke all on tables from anon, authenticated;
