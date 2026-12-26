-- Every direct table write the app still makes (app.js) must keep working after the lockdown.
-- The shapes follow what supabase-js sends: upsert = ON CONFLICT DO UPDATE, .select() = RETURNING.
\set ON_ERROR_STOP on
\set QUIET on
begin;
reset role;
insert into auth.users (id, email) values
  ('a1a1a1a1-0000-0000-0000-000000000001', 'w1@example.com'), ('a1a1a1a1-0000-0000-0000-000000000002', 'w2@example.com');
insert into public.visits (user_id, landmark_id, points_awarded) values ('a1a1a1a1-0000-0000-0000-000000000001', 'masada', 20);
insert into storage.objects (bucket_id, name) values ('checkin-photos', 'a1a1a1a1-0000-0000-0000-000000000001/masada-1.jpg'), ('avatars', 'a1a1a1a1-0000-0000-0000-000000000001/avatar-1.jpg');
set role authenticated;
select tt.as_user('a1a1a1a1-0000-0000-0000-000000000001');

select tt.ok(tt.fails($$update public.visits set photo_url = null, note = 'x' where user_id = auth.uid()$$) is null, 'app: edit a review');
select tt.ok(tt.fails($$insert into public.field_reports (user_id, landmark_id, water_level) values (auth.uid(), 'masada', 'low')$$) is null, 'app: report water level after a visit');
select tt.ok(tt.fails($$insert into public.landmark_photos (landmark_id, user_id, photo_url) values ('masada', auth.uid(), 'https://x.supabase.co/storage/v1/object/public/checkin-photos/a1a1a1a1-0000-0000-0000-000000000001/masada-1.jpg')$$) is null, 'app: add a gallery photo after a visit');
select tt.ok(tt.fails($$insert into public.user_badges (user_id, badge_id) values (auth.uid(), 'first'), (auth.uid(), 'region1')$$) is null, 'app: record several badges at once');
select tt.ok(tt.fails($$insert into public.friendships (requester_id, addressee_id) values (auth.uid(), 'a1a1a1a1-0000-0000-0000-000000000002') returning *$$) is null, 'app: friend request returning the row');
select tt.ok(tt.fails($$update public.friendships set status = 'blocked' where requester_id = auth.uid()$$) is null, 'app: block a user');
select tt.ok((select status from public.friendships where requester_id = auth.uid()) = 'blocked', 'app: the block is stored');
select tt.ok(tt.fails($$delete from public.friendships where requester_id = auth.uid()$$) is null, 'app: remove a block');

select public.create_group('w group') as g \gset
select id as wgid from public.groups where created_by = auth.uid() limit 1 \gset
select tt.ok(tt.fails(format($f$insert into public.group_destination_votes (group_id, user_id, landmark_id) values (%L, auth.uid(), 'masada')
  on conflict (group_id, user_id) do update set group_id = excluded.group_id, user_id = excluded.user_id, landmark_id = excluded.landmark_id$f$, :'wgid')) is null, 'app: vote for a group destination');
select tt.ok(tt.fails(format($f$insert into public.group_destination_votes (group_id, user_id, landmark_id) values (%L, auth.uid(), 'tzfat')
  on conflict (group_id, user_id) do update set group_id = excluded.group_id, user_id = excluded.user_id, landmark_id = excluded.landmark_id$f$, :'wgid')) is null, 'app: change the vote');
select tt.ok((select landmark_id from public.group_destination_votes where user_id = auth.uid()) = 'tzfat', 'app: the new vote is stored');
select tt.ok(tt.fails(format('delete from public.groups where id = %L', :'wgid')) is null, 'app: delete my group');
select tt.ok((select count(*) from public.invites) >= 0, 'app: count my invites');
select tt.ok((select count(*) from storage.objects) = 2, 'app: list only my own photo files, in both buckets');
select tt.ok(tt.fails($$select public.delete_my_account()$$) is null, 'app: delete the account');
reset role;
select tt.ok(not exists (select 1 from public.profiles where id = 'a1a1a1a1-0000-0000-0000-000000000001'), 'app: the profile is gone');
rollback;
