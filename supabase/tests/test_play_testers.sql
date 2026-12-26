-- play_testers: a sign-up is visible only to its owner and to admins, and leaves with the account.
\set ON_ERROR_STOP on
\set QUIET on
begin;
reset role;
insert into auth.users (id, email) values ('a3a3a3a3-0000-0000-0000-000000000001', 't1@example.com'), ('a3a3a3a3-0000-0000-0000-000000000002', 't2@example.com'), ('a3a3a3a3-0000-0000-0000-000000000003', 't3@example.com');
update public.profiles set is_admin = true where id = 'a3a3a3a3-0000-0000-0000-000000000003';
set role authenticated;
select tt.as_user('a3a3a3a3-0000-0000-0000-000000000001');
select tt.ok(tt.fails($$insert into public.play_testers (user_id, email) values (auth.uid(), 'one@gmail.com')$$) is null, 'testers: join');
select tt.ok(tt.fails($$insert into public.play_testers (user_id, email) values ('a3a3a3a3-0000-0000-0000-000000000002', 'x@gmail.com')$$) is not null, 'testers: cannot join for someone else');
select tt.as_user('a3a3a3a3-0000-0000-0000-000000000002');
select tt.ok((select count(*) from public.play_testers) = 0, 'testers: other users see nothing');
select tt.ok(tt.fails($$insert into public.play_testers (user_id, email) values (auth.uid(), 'not an email')$$) is not null, 'testers: a malformed address is refused');
select tt.ok(tt.fails($$insert into public.play_testers (user_id, email) values (auth.uid(), 'two@gmail.com')$$) is null, 'testers: second user joins');
select tt.ok(tt.fails($$delete from public.play_testers$$) is null, 'testers: leave');
select tt.as_user('a3a3a3a3-0000-0000-0000-000000000003');
select tt.ok((select string_agg(email, ',') from public.play_testers) = 'one@gmail.com', 'testers: an admin sees the list, and leaving removed only my own row');
select tt.as_user('a3a3a3a3-0000-0000-0000-000000000001');
select public.delete_my_account() \g /dev/null
reset role;
select tt.ok((select count(*) from public.play_testers) = 0, 'testers: the address is deleted with the account');
set role anon;
select tt.ok(tt.fails($$select * from public.play_testers$$) is not null, 'testers: guests cannot read');
rollback;
