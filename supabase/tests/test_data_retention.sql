-- purge_unlinked_data: only rows that are both unlinked from an account and older than a year go.
\set ON_ERROR_STOP on
\set QUIET on
begin;
reset role;
insert into auth.users (id, email) values ('a2a2a2a2-0000-0000-0000-000000000001', 'keep@example.com');
delete from public.analytics_events; delete from public.client_errors; delete from public.feedback_submissions;
insert into public.analytics_events (user_id, event_name, created_at) values
  (null, 'old_unlinked', now() - interval '13 months'), (null, 'new_unlinked', now() - interval '11 months'),
  ('a2a2a2a2-0000-0000-0000-000000000001', 'old_linked', now() - interval '13 months');
insert into public.client_errors (user_id, message, created_at) values (null, 'old', now() - interval '13 months'), (null, 'new', now());
select tt.ok(public.purge_unlinked_data() = 2, 'retention: only old unlinked rows are deleted');
select tt.ok((select string_agg(event_name, ',' order by event_name) from public.analytics_events) = 'new_unlinked,old_linked', 'retention: recent rows and rows of an active account stay');
select tt.ok(tt.fails($$select public.purge_unlinked_data(interval '1 day')$$) like '%retention_too_short%', 'retention: a mistyped short period is refused');
set role authenticated;
select tt.ok(tt.fails($$select public.purge_unlinked_data()$$) like '%permission denied%', 'retention: users cannot run it');
rollback;
