-- Booked. v1.5 | Migration 12: case-insensitive username lookups (finding F-1, owner decision 2026-12-03)
-- Purpose: migration 7 compares usernames with a bare "=" (and ">" for the list cursor). Under SET search_path = ''
-- the parser cannot see citext's operators in schema "extensions", so it casts both sides to text and uses
-- pg_catalog's case-sensitive text operators. Effects: "Reader_A" did not find "reader_a", and the lookup could not
-- use the citext unique index profiles_username_key (sequential scan).
--
-- CHANGE: the same two functions, re-created with the citext operators named explicitly:
--   get_profile_card: p.username OPERATOR(extensions.=) p_username
--   get_follow_list:  owner lookup OPERATOR(extensions.=); keyset cursor OPERATOR(extensions.>) (both branches)
-- The cursor change keeps pagination consistent with ORDER BY pr.username, which already sorts with citext's
-- default btree operator class.
--
-- PRESERVED (verified by T34): identical signatures and RETURNS TABLE columns; SECURITY DEFINER; STABLE;
-- SET search_path = ''; owner; EXECUTE grants (authenticated only, from migration 8; CREATE OR REPLACE keeps the
-- existing ACL); every privacy rule (authentication check, block filtering in both directions, can_view_profile,
-- private-entry filtering, owner-only requests, limit bounds). Nothing else in the bodies changed.
-- Migration 7 is not edited.

------------------------------------------------------------------------------------------------
-- get_profile_card (DEFINER): unchanged except the username comparison (F-1).
------------------------------------------------------------------------------------------------
create or replace function public.get_profile_card(p_username extensions.citext)
returns table (
  user_id              uuid,
  username             extensions.citext,
  display_name         text,
  avatar_path          text,
  is_private           boolean,
  follower_count       bigint,
  following_count      bigint,
  viewer_follow_status public.follow_status,
  is_self              boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Not authenticated' using errcode = '28000';
  end if;

  return query
  select p.id,
         p.username,
         p.display_name,
         p.avatar_path,
         p.visibility = 'private',
         (select count(*) from public.follows f where f.followee_id = p.id and f.status = 'accepted'),
         (select count(*) from public.follows f where f.follower_id = p.id and f.status = 'accepted'),
         (select f.status from public.follows f where f.follower_id = v_uid and f.followee_id = p.id),
         p.id = v_uid
  from public.profiles p
  where p.username operator(extensions.=) p_username   -- F-1: citext equality (was text = text)
    and not exists (
      select 1 from public.blocks b
      where (b.blocker_id = v_uid and b.blocked_id = p.id)
         or (b.blocker_id = p.id  and b.blocked_id = v_uid)
    );
end;
$$;

------------------------------------------------------------------------------------------------
-- get_follow_list (DEFINER): unchanged except the owner lookup and the cursor comparisons (F-1).
------------------------------------------------------------------------------------------------
create or replace function public.get_follow_list(
  p_username       extensions.citext,
  p_list_kind      text,
  p_after_username extensions.citext default null,
  p_limit          integer           default 50
)
returns table (
  username     extensions.citext,
  display_name text,
  avatar_path  text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid   uuid := auth.uid();
  v_owner uuid;
begin
  if v_uid is null then
    raise exception 'Not authenticated' using errcode = '28000';
  end if;
  if p_list_kind is null or p_list_kind not in ('followers', 'following', 'requests') then
    raise exception 'list_kind must be followers, following or requests' using errcode = '22023';
  end if;

  select p.id into v_owner from public.profiles p where p.username operator(extensions.=) p_username;   -- F-1
  if v_owner is null then
    return;
  end if;

  if p_list_kind = 'requests' then
    if v_owner <> v_uid then
      return;
    end if;
    return query
    select pr.username, pr.display_name, pr.avatar_path
    from public.follows f
    join public.profiles pr on pr.id = f.follower_id
    where f.followee_id = v_uid
      and f.status = 'pending'
      and not private.has_block_with(pr.id)
      and (p_after_username is null or pr.username operator(extensions.>) p_after_username)
    order by pr.username
    limit least(greatest(coalesce(p_limit, 50), 1), 50);
    return;
  end if;

  if not private.can_view_profile(v_owner) then
    return;
  end if;

  return query
  select pr.username, pr.display_name, pr.avatar_path
  from public.follows f
  join public.profiles pr
    on pr.id = case when p_list_kind = 'followers' then f.follower_id else f.followee_id end
  where f.status = 'accepted'
    and (case when p_list_kind = 'followers' then f.followee_id else f.follower_id end) = v_owner
    and not private.has_block_with(pr.id)
    and (pr.visibility = 'public'
         or pr.id = v_uid
         or exists (select 1 from public.follows mine
                    where mine.follower_id = v_uid and mine.followee_id = pr.id and mine.status = 'accepted'))
    and (p_after_username is null or pr.username operator(extensions.>) p_after_username)
  order by pr.username
  limit least(greatest(coalesce(p_limit, 50), 1), 50);
end;
$$;
