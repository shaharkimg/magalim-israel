-- לוח ניהול: תמונת שימוש אמיתית - האם אנשים באמת משתמשים באפליקציה, ובמה.
--
-- כל הנתונים נגזרים ממה שכבר נאסף: analytics_events (אירועים מהאפליקציה), visits, wishlist,
-- friendships, push_subscriptions ושאר הטבלאות הקיימות. אין טבלה חדשה ואין איסוף חדש
-- (מלבד שני שדות תיאוריים ב-payload של session_started - platform/standalone - שנשלחים
-- מעכשיו מהלקוח ומופיעים כאן כשיש להם נתונים).
--
-- מנהלים לא נספרים במדדי המשתמשים: בבסיס משתמשים קטן הבדיקות של המנהל עצמו מעוותות
-- את התמונה. כניסות-אורח לא ניתנות לשיוך, ולכן הן נספרות כמו שהן.
--
-- session_started נרשם בעליית האפליקציה, לפני שה-session של Supabase ידוע, ולכן תמיד בלי
-- user_id. שיוך כניסה למשתמש: לפי כל אירוע אחר באותו session_id שכן נשא user_id. זה גם
-- מתקן את get_visitor_stats, שבה member_visits_7d הייתה תמיד 0 מאותה סיבה.
--
-- ימים ושעות לפי שעון ישראל. בטוח להרצה חוזרת.

-- העמודה נוספה ב-migrations_stock_photos_round1.sql (מיגרציית-נתונים); כאן רק מוודאים שהיא קיימת,
-- כדי שהפונקציה תעבוד גם על מסד שלא עברו עליו מיגרציות-הנתונים. בייצור: לא משנה דבר.
alter table public.landmarks add column if not exists stock_photo_url text;

create index if not exists analytics_events_created_at_idx on public.analytics_events (created_at);
create index if not exists analytics_events_session_idx on public.analytics_events (session_id);
create index if not exists analytics_events_user_created_idx on public.analytics_events (user_id, created_at) where user_id is not null;

-- כניסות (sessions) של N הימים האחרונים, עם הבעלים שלהן. SECURITY INVOKER בכוונה: נקראת
-- מתוך הפונקציות של המנהל (שרצות כבעלים); קריאה ישירה של מי שאינו מנהל נתקלת ב-RLS של
-- analytics_events ומקבלת אפס שורות.
create or replace function public.admin_sessions(p_days int)
returns table(
  session_id text, user_id uuid, visitor_id text, started_at timestamptz, ended_at timestamptz,
  events int, is_returning boolean, platform text, standalone boolean, has_start boolean
)
language sql
stable
set search_path = public
as $$
  select e.session_id,
    (array_agg(e.user_id order by e.created_at) filter (where e.user_id is not null))[1],
    coalesce(max(e.payload->>'visitor_id') filter (where e.event_name = 'session_started'), e.session_id),
    min(e.created_at), max(e.created_at), count(*)::int,
    bool_or((e.payload->>'returning') = 'true') filter (where e.event_name = 'session_started'),
    max(e.payload->>'platform') filter (where e.event_name = 'session_started'),
    bool_or((e.payload->>'standalone') = 'true') filter (where e.event_name = 'session_started' and e.payload ? 'standalone'),
    bool_or(e.event_name = 'session_started')
  from public.analytics_events e
  where e.session_id is not null
    and e.created_at >= now() - make_interval(days => p_days)
  group by e.session_id;
$$;
revoke execute on function public.admin_sessions(int) from public, anon, authenticated;

-- פעילות של משתמש רשום (לא מנהל): כל אירוע שנשא user_id + כל צ'ק-אין.
create or replace function public.admin_user_activity(p_days int)
returns table(user_id uuid, at timestamptz)
language sql
stable
set search_path = public
as $$
  select a.user_id, a.at from (
    select e.user_id, e.created_at as at from public.analytics_events e
      where e.user_id is not null and e.created_at >= now() - make_interval(days => p_days)
    union all
    select v.user_id, v.visited_at from public.visits v
      where v.visited_at >= now() - make_interval(days => p_days)
  ) a
  join public.profiles p on p.id = a.user_id and not coalesce(p.is_admin, false);
$$;
revoke execute on function public.admin_user_activity(int) from public, anon, authenticated;

create or replace function public.get_admin_insights()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  tz constant text := 'Asia/Jerusalem';
  today date := (now() at time zone 'Asia/Jerusalem')::date;
  result jsonb;
  admins uuid[];
begin
  if not coalesce((select p.is_admin from public.profiles p where p.id = auth.uid()), false) then
    raise exception 'not_authorized';
  end if;
  select coalesce(array_agg(id), '{}') into admins from public.profiles where coalesce(is_admin, false);

  with
  members as (select * from public.profiles where not coalesce(is_admin, false)),
  s30 as (select * from public.admin_sessions(30) s where s.user_id is null or not (s.user_id = any(admins))),
  act as (select * from public.admin_user_activity(400)),
  act30 as (select * from act where at >= now() - interval '30 days'),
  daily_users as (
    select (at at time zone tz)::date d, count(distinct user_id) n from act30 group by 1
  ),
  ev30 as (
    select e.* from public.analytics_events e
    where e.created_at >= now() - interval '30 days'
      and (e.user_id is null or not (e.user_id = any(admins)))
  )
  select jsonb_build_object(
    'generated_at', now(),

    'users', jsonb_build_object(
      'total',        (select count(*) from members),
      'new_7d',       (select count(*) from members where created_at >= now() - interval '7 days'),
      'new_30d',      (select count(*) from members where created_at >= now() - interval '30 days'),
      'onboarded',    (select count(*) from members where coalesce(onboarding_completed, false)),
      'suspended',    (select count(*) from members where coalesce(account_status, 'active') <> 'active'),
      'with_checkin', (select count(distinct v.user_id) from public.visits v join members m on m.id = v.user_id),
      'with_save',    (select count(distinct w.user_id) from public.wishlist w join members m on m.id = w.user_id),
      'with_push',    (select count(distinct ps.user_id) from public.push_subscriptions ps join members m on m.id = ps.user_id),
      'with_friends', (select count(distinct m.id) from members m join public.friendships f
                         on f.status = 'accepted' and m.id in (f.requester_id, f.addressee_id)),
      'in_groups',    (select count(distinct gm.user_id) from public.group_members gm join members m on m.id = gm.user_id),
      'with_badges',  (select count(distinct ub.user_id) from public.user_badges ub join members m on m.id = ub.user_id),
      'admins',       coalesce(array_length(admins, 1), 0),
      -- נרשמו לפני יותר מיממה ולא נראתה מהם שום פעילות אחרי היום הראשון
      'never_returned', (select count(*) from members m
                           where m.created_at < now() - interval '1 day'
                             and not exists (select 1 from act a where a.user_id = m.id and a.at >= m.created_at + interval '1 day')),
      -- היו פעילים פעם, אבל לא ב-30 הימים האחרונים
      'dormant_30d', (select count(*) from members m
                        where exists (select 1 from act a where a.user_id = m.id)
                          and not exists (select 1 from act30 a where a.user_id = m.id))
    ),

    'activity', jsonb_build_object(
      'dau', (select count(distinct user_id) from act30 where (at at time zone tz)::date = today),
      'wau', (select count(distinct user_id) from act30 where at >= now() - interval '7 days'),
      'mau', (select count(distinct user_id) from act30),
      -- כמה מהמשתמשים החודשיים חוזרים ביום ממוצע (DAU/MAU)
      'stickiness_pct', (select case when count(distinct a.user_id) = 0 then 0
                           else round(100.0 * coalesce((select sum(n) from daily_users), 0) / 30 / count(distinct a.user_id)) end
                         from act30 a),
      'sessions_30d',        (select count(*) from s30),
      'member_sessions_30d', (select count(*) from s30 where user_id is not null),
      'guest_sessions_30d',  (select count(*) from s30 where user_id is null),
      'visitors_30d',        (select count(distinct visitor_id) from s30),
      'sessions_per_member', (select case when count(distinct user_id) = 0 then 0
                                else round(count(*) filter (where user_id is not null)::numeric / count(distinct user_id), 1) end from s30),
      'avg_session_min',     (select coalesce(round(avg(extract(epoch from ended_at - started_at) / 60)::numeric, 1), 0)
                              from s30 where events >= 2 and ended_at - started_at < interval '3 hours'),
      'returning_pct',       (select case when count(*) filter (where has_start) = 0 then 0
                                else round(100.0 * count(*) filter (where is_returning) / count(*) filter (where has_start)) end from s30),
      'installed_pct',       (select case when count(*) filter (where standalone is not null) = 0 then null
                                else round(100.0 * count(*) filter (where standalone) / count(*) filter (where standalone is not null)) end from s30),
      'platforms', (select coalesce(jsonb_object_agg(platform, n), '{}'::jsonb)
                    from (select platform, count(*) n from s30 where platform is not null group by 1) x)
    ),

    -- שימור: מתוך מי שנרשם לפני N ימים לפחות, כמה היו פעילים N ימים (או יותר) אחרי ההרשמה
    'retention', (select jsonb_object_agg(k, jsonb_build_object('pct', pct, 'base', base)) from (
      select 'd' || n as k,
        count(u.back) as base,
        case when count(u.back) = 0 then null else round(100.0 * count(*) filter (where u.back) / count(u.back)) end as pct
      from (values (1), (7), (30)) as w(n)
      left join lateral (
        select exists (select 1 from act a where a.user_id = m.id and a.at >= m.created_at + make_interval(days => w.n)) as back
        from members m where m.created_at <= now() - make_interval(days => w.n)
      ) u on true
      group by w.n
    ) r),

    'daily', (select jsonb_agg(jsonb_build_object(
        'd', g.d,
        'visitors', (select count(distinct visitor_id) from s30 where (started_at at time zone tz)::date = g.d),
        'sessions', (select count(*) from s30 where (started_at at time zone tz)::date = g.d),
        'members',  coalesce((select n from daily_users du where du.d = g.d), 0),
        'checkins', (select count(*) from public.visits v where (v.visited_at at time zone tz)::date = g.d
                       and not (v.user_id = any(admins))),
        'signups',  (select count(*) from members m where (m.created_at at time zone tz)::date = g.d)
      ) order by g.d)
      from (select today - i as d from generate_series(0, 29) as i) g),

    'hours', (select jsonb_agg(coalesce(n, 0) order by h) from generate_series(0, 23) h
              left join (select extract(hour from started_at at time zone tz)::int hh, count(*) n from s30 group by 1) x on x.hh = h),
    'weekdays', (select jsonb_agg(coalesce(n, 0) order by w) from generate_series(0, 6) w
              left join (select extract(dow from started_at at time zone tz)::int ww, count(*) n from s30 group by 1) x on x.ww = w),

    -- משפך לפי כניסות: כמה כניסות הגיעו לכל שלב
    'funnel', jsonb_build_object(
      'sessions',    (select count(*) from s30),
      'map',         (select count(distinct session_id) from ev30 where event_name = 'map_opened'),
      'destination', (select count(distinct session_id) from ev30 where event_name = 'destination_viewed'),
      'go',          (select count(distinct session_id) from ev30 where event_name in ('navigation_started', 'trip_started')),
      'checkin',     (select count(distinct session_id) from ev30 where event_name = 'checkin_completed')
    ),

    'events_30d', (select coalesce(jsonb_object_agg(event_name, jsonb_build_object('n', n, 'users', u)), '{}'::jsonb)
                   from (select event_name, count(*) n, count(distinct user_id) u from ev30 group by 1) x),

    'totals', jsonb_build_object(
      'checkins',             (select count(*) from public.visits where not (user_id = any(admins))),
      'checkins_30d',         (select count(*) from public.visits where visited_at >= now() - interval '30 days' and not (user_id = any(admins))),
      'checkins_with_photo',  (select count(*) from public.visits where photo_url is not null and not (user_id = any(admins))),
      'checkins_with_review', (select count(*) from public.visits where nullif(btrim(note), '') is not null and not (user_id = any(admins))),
      'saves',                (select count(*) from public.wishlist),
      'field_reports',        (select count(*) from public.field_reports),
      'user_photos',          (select count(*) from public.landmark_photos),
      'mystery_guesses',      (select count(*) from public.mystery_guesses),
      'mystery_solves',       (select count(*) from public.mystery_solves),
      'mysteries_scheduled',  (select count(*) from public.weekly_mysteries where release_at > now()),
      'trip_posts',           (select count(*) from public.trip_posts),
      'trip_requests',        (select count(*) from public.trip_requests),
      'friendships',          (select count(*) from public.friendships where status = 'accepted'),
      'friend_requests_pending', (select count(*) from public.friendships where status = 'pending'),
      'groups',               (select count(*) from public.groups),
      'group_members',        (select count(*) from public.group_members),
      'invites',              (select count(*) from public.invites),
      'invite_uses',          (select coalesce(sum(uses), 0) from public.invites),
      'likes',                (select count(*) from public.likes),
      'badges',               (select count(*) from public.user_badges),
      'points',               (select coalesce(sum(xp_awarded), 0) from public.landmark_conquests where not (user_id = any(admins)))
                            + (select coalesce(sum(xp_awarded), 0) from public.xp_bonus_grants where not (user_id = any(admins))),
      'push_devices',         (select count(*) from public.push_subscriptions),
      'notifications_30d',    (select count(*) from public.notifications where created_at >= now() - interval '30 days'),
      'notifications_read_pct', (select case when count(*) = 0 then null else round(100.0 * count(*) filter (where is_read) / count(*)) end
                                 from public.notifications where created_at >= now() - interval '30 days')
    ),

    'content', jsonb_build_object(
      'landmarks',            (select count(*) from public.landmarks),
      'with_stock_photo',     (select count(*) from public.landmarks where stock_photo_url is not null),
      'with_user_photo',      (select count(distinct landmark_id) from (
                                 select landmark_id from public.landmark_photos
                                 union select landmark_id from public.visits where photo_url is not null) x),
      'top_viewed', (select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'name', l.name, 'region', l.region, 'n', x.n, 'users', x.u) order by x.n desc), '[]'::jsonb)
                     from (select payload->>'landmark_id' id, count(*) n, count(distinct coalesce(user_id::text, session_id)) u
                           from ev30 where event_name = 'destination_viewed' and payload ? 'landmark_id'
                           group by 1 order by 2 desc limit 8) x
                     join public.landmarks l on l.id = x.id),
      'top_saved', (select coalesce(jsonb_agg(jsonb_build_object('id', x.landmark_id, 'name', l.name, 'n', x.n) order by x.n desc), '[]'::jsonb)
                    from (select landmark_id, count(*) n from public.wishlist group by 1 order by 2 desc limit 5) x
                    join public.landmarks l on l.id = x.landmark_id),
      'top_checked', (select coalesce(jsonb_agg(jsonb_build_object('id', x.landmark_id, 'name', l.name, 'n', x.n) order by x.n desc), '[]'::jsonb)
                      from (select landmark_id, count(*) n from public.visits where not (user_id = any(admins)) group by 1 order by 2 desc limit 5) x
                      join public.landmarks l on l.id = x.landmark_id),
      'views_by_region', (select coalesce(jsonb_object_agg(region, n), '{}'::jsonb) from (
                           select l.region, count(*) n from ev30 e join public.landmarks l on l.id = e.payload->>'landmark_id'
                           where e.event_name = 'destination_viewed' group by 1) x)
    ),

    'health', jsonb_build_object(
      'errors_7d', (select count(*) from public.client_errors where created_at >= now() - interval '7 days'),
      'errors_recent', (select coalesce(jsonb_agg(jsonb_build_object('at', created_at, 'message', left(message, 160)) order by created_at desc), '[]'::jsonb)
                        from (select created_at, message from public.client_errors order by created_at desc limit 5) x),
      'feedback_total', (select count(*) from public.feedback_submissions),
      'feedback_recent', (select coalesce(jsonb_agg(jsonb_build_object('at', created_at, 'type', type, 'message', left(message, 280)) order by created_at desc), '[]'::jsonb)
                          from (select created_at, type, message from public.feedback_submissions order by created_at desc limit 5) x),
      'place_corrections', (select count(*) from public.place_corrections),
      'corrections_recent', (select coalesce(jsonb_agg(jsonb_build_object('at', x.created_at, 'name', l.name, 'reason', x.reason, 'message', left(x.message, 200)) order by x.created_at desc), '[]'::jsonb)
                             from (select * from public.place_corrections order by created_at desc limit 5) x
                             left join public.landmarks l on l.id = x.landmark_id),
      'user_reports', (select count(*) from public.user_reports),
      'waitlist', (select count(*) from public.waitlist)
    )
  ) into result;
  return result;
end;
$$;
revoke execute on function public.get_admin_insights() from public, anon;
grant execute on function public.get_admin_insights() to authenticated;

-- שורה לכל משתמש: מתי נרשם, מתי היה פעיל לאחרונה, כמה נכנס, מה עשה. מנהלים מסומנים ולא מוסתרים.
create or replace function public.get_admin_users_activity(p_limit int default 300)
returns table(
  id uuid, name text, email text, account_status text, is_admin boolean, created_at timestamptz,
  last_sign_in_at timestamptz, last_active_at timestamptz,
  sessions_30d int, active_days_30d int, events_30d int,
  checkins int, saves int, points int, badges int, friends int,
  has_push boolean, onboarded boolean, platform text, installed boolean
)
language plpgsql
security definer
set search_path = public
as $$
begin
  if not coalesce((select p.is_admin from public.profiles p where p.id = auth.uid()), false) then
    raise exception 'not_authorized';
  end if;

  return query
  with s30 as (select * from public.admin_sessions(30)),
  act as (
    select e.user_id, e.created_at as at from public.analytics_events e where e.user_id is not null
    union all
    select v.user_id, v.visited_at from public.visits v
  )
  select p.id, p.name, u.email::text, p.account_status, coalesce(p.is_admin, false), p.created_at,
    u.last_sign_in_at,
    (select max(a.at) from act a where a.user_id = p.id),
    (select count(*)::int from s30 where s30.user_id = p.id),
    (select count(distinct (a.at at time zone 'Asia/Jerusalem')::date)::int from act a
       where a.user_id = p.id and a.at >= now() - interval '30 days'),
    (select count(*)::int from public.analytics_events e where e.user_id = p.id and e.created_at >= now() - interval '30 days'),
    (select count(*)::int from public.visits v where v.user_id = p.id),
    (select count(*)::int from public.wishlist w where w.user_id = p.id),
    ((select coalesce(sum(c.xp_awarded), 0) from public.landmark_conquests c where c.user_id = p.id)
      + (select coalesce(sum(b.xp_awarded), 0) from public.xp_bonus_grants b where b.user_id = p.id))::int,
    (select count(*)::int from public.user_badges ub where ub.user_id = p.id),
    (select count(*)::int from public.friendships f where f.status = 'accepted' and p.id in (f.requester_id, f.addressee_id)),
    exists (select 1 from public.push_subscriptions ps where ps.user_id = p.id),
    coalesce(p.onboarding_completed, false),
    (select s.platform from s30 s where s.user_id = p.id and s.platform is not null order by s.started_at desc limit 1),
    (select bool_or(s.standalone) from s30 s where s.user_id = p.id)
  from public.profiles p
  join auth.users u on u.id = p.id
  order by 8 desc nulls last, p.created_at desc
  limit p_limit;
end;
$$;
revoke execute on function public.get_admin_users_activity(int) from public, anon;
grant execute on function public.get_admin_users_activity(int) to authenticated;

-- תיקון: כניסות "רשומים" מול "אורחים" לפי שיוך הכניסה (ראו למעלה), במקום user_id של
-- session_started שתמיד ריק. שאר המדדים זהים לגרסה הקודמת.
create or replace function public.get_visitor_stats()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  result jsonb;
begin
  if not coalesce((select p.is_admin from public.profiles p where p.id = auth.uid()), false) then
    raise exception 'not_authorized';
  end if;

  select jsonb_build_object(
    'visits_today',   count(*) filter (where started_at >= date_trunc('day', now())),
    'visits_7d',      count(*) filter (where started_at >= now() - interval '7 days'),
    'visits_30d',     count(*),
    'visitors_today', count(distinct visitor_id) filter (where started_at >= date_trunc('day', now())),
    'visitors_7d',    count(distinct visitor_id) filter (where started_at >= now() - interval '7 days'),
    'visitors_30d',   count(distinct visitor_id),
    'guest_visits_7d',  count(*) filter (where user_id is null and started_at >= now() - interval '7 days'),
    'member_visits_7d', count(*) filter (where user_id is not null and started_at >= now() - interval '7 days')
  ) into result
  from public.admin_sessions(30)
  where has_start;
  return result;
end;
$$;
revoke execute on function public.get_visitor_stats() from public, anon;
grant execute on function public.get_visitor_stats() to authenticated;
