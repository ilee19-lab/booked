-- Booked. v1.4 | Migration 2 of 9: enumerated types (SDD §5)

create type public.profile_visibility  as enum ('public', 'private');                          -- D1
create type public.follow_status       as enum ('pending', 'accepted');                        -- Journey 3, D1
create type public.shelf_status        as enum ('want_to_read', 'currently_reading', 'read');  -- FR-021, R6: exactly three values
create type public.post_type           as enum ('review', 'reading_update');                   -- FR-028; no general posts
create type public.reading_update_type as enum ('started', 'progress', 'finished');            -- D3
create type public.tag_type            as enum ('genre', 'theme', 'reading_style');            -- FR-010
create type public.quiz_category       as enum ('direct', 'fun');                              -- Journey 1
create type public.answer_type         as enum ('single_choice', 'multi_choice');              -- §9.3
