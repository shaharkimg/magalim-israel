-- Admin insights: only admins can read them, admins' own activity is left out of user metrics,
-- sessions are attributed to users through other events in the same session, and the numbers add up.
\set ON_ERROR_STOP on
\set QUIET on
reset role;
insert into auth.users (id, email, last_sign_in_at) values
  ('a0a0a0a0-0000-0000-0000-0000000000a1', 'ins-admin@example.com', now()),
  ('a0a0a0a0-0000-0000-0000-0000000000b1', 'ins-u1@example.com', now() - interval '1 day'),
  ('a0a0a0a0-0000-0000-0000-0000000000b2', 'ins-u2@example.com', null),
  ('a0a0a0a0-0000-0000-0000-0000000000b3', 'ins-u3@example.com', null),
  ('a0a0a0a0-0000-0000-0000-0000000000b4', 'ins-u4@example.com', null)
on conflict do nothing;
-- נקי מנתוני בדיקות קודמות באותו מסד: המדדים כאן מוחלטים
-- (הבדיקה האחרונה ב-run.sh, ולכן מותר לנקות את המשתמשים של הבדיקות הקודמות)
truncate public.profiles, public.analytics_events cascade;
insert into public.profiles (id, name, is_admin, created_at, onboarding_completed) values
  ('a0a0a0a0-0000-0000-0000-0000000000a1', 'Insights Admin', true,  now() - interval '60 days', true),
  ('a0a0a0a0-0000-0000-0000-0000000000b1', 'Active One',     false, now() - interval '10 days', true),
  ('a0a0a0a0-0000-0000-0000-0000000000b2', 'Dormant Two',    false, now() - interval '40 days', true),
  ('a0a0a0a0-0000-0000-0000-0000000000b3', 'Fresh Three',    false, now(),                      false),
  ('a0a0a0a0-0000-0000-0000-0000000000b4', 'Gone Four',      false, now() - interval '5 days',  false)
on conflict (id) do update set is_admin = excluded.is_admin, created_at = excluded.created_at, onboarding_completed = excluded.onboarding_completed;
insert into public.landmarks (id, name, description, category, difficulty, region, lat, lon, duration, distance_km)
values ('ins-lm', 'מקום לבדיקה', 'x', 'water', 'easy', 'north', 33.0, 35.5, 'שעה', 1)
on conflict (id) do nothing;

insert into public.analytics_events (user_id, session_id, event_name, payload, created_at) values
  -- s1: U1 היום, מותקן באנדרואיד. session_started בלי user_id (כמו באפליקציה), השיוך דרך שאר האירועים
  (null, 's1', 'session_started', '{"visitor_id":"v1","returning":true,"platform":"android","standalone":true}', now() - interval '20 minutes'),
  ('a0a0a0a0-0000-0000-0000-0000000000b1', 's1', 'map_opened', '{}', now() - interval '15 minutes'),
  ('a0a0a0a0-0000-0000-0000-0000000000b1', 's1', 'destination_viewed', '{"landmark_id":"ins-lm"}', now() - interval '10 minutes'),
  -- s2: אורח מאתמול בדפדפן באייפון
  (null, 's2', 'session_started', '{"visitor_id":"v2","returning":false,"platform":"ios","standalone":false}', now() - interval '1 day'),
  (null, 's2', 'destination_viewed', '{"landmark_id":"ins-lm"}', now() - interval '1 day' + interval '2 minutes'),
  -- s3: המנהל עצמו - לא נספר במדדי המשתמשים
  (null, 's3', 'session_started', '{"visitor_id":"v3","returning":true,"platform":"desktop","standalone":false}', now() - interval '5 minutes'),
  ('a0a0a0a0-0000-0000-0000-0000000000a1', 's3', 'map_opened', '{}', now() - interval '4 minutes'),
  -- U1 חזר 8 ימים אחרי ההרשמה (שימור שבועי); U2 היה פעיל רק בשבוע הראשון לפני 35 יום
  ('a0a0a0a0-0000-0000-0000-0000000000b1', 's4', 'search_used', '{}', now() - interval '2 days'),
  ('a0a0a0a0-0000-0000-0000-0000000000b2', 's5', 'map_opened', '{}', now() - interval '35 days');
insert into public.visits (user_id, landmark_id, visited_at, photo_url, points_awarded) values
  ('a0a0a0a0-0000-0000-0000-0000000000b1', 'ins-lm', now() - interval '12 minutes', 'https://abc.supabase.co/storage/v1/object/public/checkin-photos/a0a0a0a0-0000-0000-0000-0000000000b1/p.jpg', 10),
  ('a0a0a0a0-0000-0000-0000-0000000000a1', 'ins-lm', now() - interval '3 minutes', null, 10);
insert into public.wishlist (user_id, landmark_id) values ('a0a0a0a0-0000-0000-0000-0000000000b1', 'ins-lm');

-- ---- הרשאות
set role anon;
select tt.as_user('');
select tt.ok(tt.fails($$select public.get_admin_insights()$$) is not null, 'guest cannot read insights');
select tt.ok(tt.fails($$select * from public.get_admin_users_activity(10)$$) is not null, 'guest cannot list user activity');
select tt.ok(tt.fails($$select * from public.admin_sessions(30)$$) is not null, 'guest cannot call the session helper');
set role authenticated;
select tt.as_user('a0a0a0a0-0000-0000-0000-0000000000b1');
select tt.ok(tt.fails($$select public.get_admin_insights()$$) like '%not_authorized%', 'regular user cannot read insights');
select tt.ok(tt.fails($$select * from public.get_admin_users_activity(10)$$) like '%not_authorized%', 'regular user cannot list user activity');
select tt.ok(tt.fails($$select * from public.admin_sessions(30)$$) is not null, 'regular user cannot call the session helper');

-- ---- המספרים
select tt.as_user('a0a0a0a0-0000-0000-0000-0000000000a1');
select public.get_admin_insights() as j \gset
select tt.ok((:'j'::jsonb #>> '{users,total}')::int = 4, 'user count excludes admins');
select tt.ok((:'j'::jsonb #>> '{users,admins}')::int = 1, 'admins are counted separately');
select tt.ok((:'j'::jsonb #>> '{users,with_checkin}')::int = 1, 'users with a check-in (admin check-in not counted)');
select tt.ok((:'j'::jsonb #>> '{users,with_save}')::int = 1, 'users with a saved place');
select tt.ok((:'j'::jsonb #>> '{users,dormant_30d}')::int = 1, 'dormant: active once, not in the last 30 days');
select tt.ok((:'j'::jsonb #>> '{users,never_returned}')::int = 1, 'never returned after the first day');
select tt.ok((:'j'::jsonb #>> '{activity,dau}')::int = 1, 'daily active users (admin excluded)');
select tt.ok((:'j'::jsonb #>> '{activity,mau}')::int = 1, 'monthly active users');
select tt.ok((:'j'::jsonb #>> '{activity,sessions_30d}')::int = 3, 'sessions in 30 days, admin session left out');
select tt.ok((:'j'::jsonb #>> '{activity,member_sessions_30d}')::int = 2, 'member sessions found through other events in the session');
select tt.ok((:'j'::jsonb #>> '{activity,guest_sessions_30d}')::int = 1, 'guest sessions');
select tt.ok((:'j'::jsonb #>> '{activity,returning_pct}')::int = 50, 'returning share of sessions');
select tt.ok((:'j'::jsonb #>> '{activity,installed_pct}')::int = 50, 'installed-app share of sessions');
select tt.ok((:'j'::jsonb #>> '{activity,platforms,android}')::int = 1, 'platform breakdown');
select tt.ok((:'j'::jsonb #>> '{retention,d7,base}')::int = 2, 'week-1 retention base: signed up at least 7 days ago');
select tt.ok((:'j'::jsonb #>> '{retention,d7,pct}')::int = 50, 'week-1 retention');
select tt.ok(jsonb_array_length(:'j'::jsonb -> 'daily') = 30, '30 daily rows');
select tt.ok((:'j'::jsonb -> 'daily' -> 29 ->> 'signups')::int = 1, 'today''s signup in the last daily row');
select tt.ok((:'j'::jsonb -> 'daily' -> 29 ->> 'checkins')::int = 1, 'today''s check-in in the last daily row (admin excluded)');
select tt.ok(jsonb_array_length(:'j'::jsonb -> 'hours') = 24 and jsonb_array_length(:'j'::jsonb -> 'weekdays') = 7, 'hour and weekday buckets');
select tt.ok((:'j'::jsonb #>> '{funnel,map}')::int = 1 and (:'j'::jsonb #>> '{funnel,destination}')::int = 2, 'funnel by session');
select tt.ok((:'j'::jsonb #>> '{content,top_viewed,0,id}') = 'ins-lm', 'most viewed place');
select tt.ok((:'j'::jsonb #>> '{totals,checkins_with_photo}')::int = 1, 'check-ins with a photo');

select count(*) as n from public.get_admin_users_activity(50) \gset
select tt.ok(:n = 5, 'user activity lists everyone, admins included');
select * from public.get_admin_users_activity(50) where email = 'ins-u1@example.com' \gset u1_
select tt.ok(:u1_sessions_30d = 2 and :u1_checkins = 1 and :u1_saves = 1, 'per-user sessions, check-ins and saves');
select tt.ok(:'u1_platform' = 'android' and :'u1_installed' = 't', 'per-user platform and installed app');
select tt.ok(:'u1_last_active_at'::timestamptz > now() - interval '1 hour', 'last active time');
select tt.ok(:u1_active_days_30d = 2, 'active days in 30');

-- ---- השלמת ההיכרות נשמרת בשרת: משתמש מעדכן את עצמו בלבד
set role authenticated;
select tt.as_user('a0a0a0a0-0000-0000-0000-0000000000b3');
update public.profiles set onboarding_completed = true where id = 'a0a0a0a0-0000-0000-0000-0000000000b3';
update public.profiles set onboarding_completed = true where id = 'a0a0a0a0-0000-0000-0000-0000000000b4';
reset role;
select tt.ok((select onboarding_completed from public.profiles where id = 'a0a0a0a0-0000-0000-0000-0000000000b3'), 'a user can mark their own onboarding as done');
select tt.ok(not (select onboarding_completed from public.profiles where id = 'a0a0a0a0-0000-0000-0000-0000000000b4'), 'a user cannot mark someone else''s onboarding');
set role authenticated;
select tt.as_user('a0a0a0a0-0000-0000-0000-0000000000a1');
select (public.get_admin_insights() #>> '{users,onboarded}')::int as onb \gset
select tt.ok(:onb = 3, 'the dashboard counts it (2 seeded + 1 just saved)');

select public.get_visitor_stats() as v \gset
select tt.ok((:'v'::jsonb ->> 'member_visits_7d')::int = 2 and (:'v'::jsonb ->> 'guest_visits_7d')::int = 1, 'visitor stats split members and guests correctly');
reset role;
