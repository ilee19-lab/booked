-- Booked. v1.4 | Migration 5 of 9: private helper functions used by RLS policies (SDD §6, §9.4)
-- Both live in the "private" schema, which the Data API does not expose, so clients cannot call them directly
-- (calling them would reveal whether someone has blocked the caller). They take no viewer ID: the viewer is always auth.uid().

-- The single visibility rule (SDD §6): owner, or no block in either direction and (public profile or accepted follower).
create function private.can_view_profile(p_owner uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when auth.uid() is null or p_owner is null then false
    when p_owner = auth.uid() then true
    when exists (
      select 1 from public.blocks b
      where (b.blocker_id = auth.uid() and b.blocked_id = p_owner)
         or (b.blocker_id = p_owner   and b.blocked_id = auth.uid())
    ) then false
    else exists (select 1 from public.profiles p where p.id = p_owner and p.visibility = 'public')
      or exists (
        select 1 from public.follows f
        where f.follower_id = auth.uid() and f.followee_id = p_owner and f.status = 'accepted'
      )
  end;
$$;

-- IMPLEMENTATION ADDITION (disclosed in the migration plan): the approved comments read rule requires
-- "no block between the viewer and the comment's author". RLS hides block rows created by other users, and
-- can_view_profile() also applies privacy (which would wrongly hide private users' comments, D5), so a
-- block-only check is needed. Returns true/false about the caller only.
create function private.has_block_with(p_other uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.blocks b
    where (b.blocker_id = auth.uid() and b.blocked_id = p_other)
       or (b.blocker_id = p_other   and b.blocked_id = auth.uid())
  );
$$;

revoke execute on function private.can_view_profile(uuid) from public, anon, authenticated;
revoke execute on function private.has_block_with(uuid)   from public, anon, authenticated;
-- Policies are evaluated as the querying role, so authenticated needs EXECUTE (but cannot reach them through the API).
grant execute on function private.can_view_profile(uuid) to authenticated;
grant execute on function private.has_block_with(uuid)   to authenticated;
