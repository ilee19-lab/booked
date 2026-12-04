-- T24 · SDD §5.5 (D5, D12c) · D likes E's public post; A has blocked D. (a) A reads the post's like_count.
-- (b) A reads post_likes for that post. (c) Catalog check: no client-callable function returns post_likes.user_id
-- or any list of likers.
begin;
select plan(5);
\ir _fixtures/users_a_e.psql
\ir _fixtures/books_posts.psql

select pg_temp.as_user(pg_temp.uid('d'));
insert into public.post_likes (post_id) values (pg_temp.post('e'));
select pg_temp.as_user(pg_temp.uid('a'));
select is((select like_count from public.posts where id = pg_temp.post('e')), 1, 'T24.01 (a) the count includes D''s like');
select is((select count(*)::int from public.post_likes where post_id = pg_temp.post('e')), 0, 'T24.02 (b) A sees no like rows (A has none)');
select pg_temp.as_owner();

-- (c) The only client-callable function that reads post_likes is get_feed, and it returns a boolean for the caller only.
select is((select array_agg(p.proname::text order by p.proname) from pg_proc p
            where p.pronamespace = 'public'::regnamespace and has_function_privilege('authenticated', p.oid, 'EXECUTE')
              and p.prosrc ~* 'post_likes'),
  array['get_feed'], 'T24.03 (c) get_feed is the only client function that reads post_likes');
select is((select array_agg(n::text order by n) from pg_proc p, unnest(p.proargnames, p.proargmodes) a(n, m)
            where p.oid = 'public.get_feed(timestamp with time zone,uuid,integer)'::regprocedure and m = 't' and n ~ 'like'),
  array['like_count', 'liked_by_me'], 'T24.04 (c) get_feed''s only like fields are like_count and liked_by_me');
select is((select array_agg(n::text order by n) from pg_proc p, unnest(p.proargnames, p.proargmodes) a(n, m)
            where p.oid = 'public.get_feed(timestamp with time zone,uuid,integer)'::regprocedure and m = 't'
              and (p.proallargtypes)[array_position(p.proargnames, n)] in ('uuid'::regtype, 'uuid[]'::regtype)),
  array['book_id', 'post_id'], 'T24.05 (c) get_feed returns no user id at all: its only uuid columns are post_id and book_id');

select * from finish();
rollback;
