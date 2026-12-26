-- שמירת נתונים: מדיניות הפרטיות (/privacy/) מתחייבת שנתונים שנותקו מחשבון נמחקים תוך 12 חודשים.
-- כשמוחקים חשבון, user_id בטבלאות האלה הופך ל-null (on delete set null). שורות של אורחים נראות
-- אותו דבר, ולכן גם הן נמחקות. נתונים של חשבון פעיל לא נמחקים כאן.
-- בטוח להרצה חוזרת.
create or replace function public.purge_unlinked_data(p_keep interval default interval '12 months')
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  t text;
  n bigint;
  total bigint := 0;
begin
  -- הגנה מטעות הקלדה: ערך קצר היה מוחק כמעט הכול
  if p_keep is null or p_keep < interval '6 months' then
    raise exception 'retention_too_short' using errcode = '22023';
  end if;
  foreach t in array array['analytics_events', 'client_errors', 'feedback_submissions', 'place_corrections']
  loop
    if to_regclass('public.' || t) is not null then
      execute format('delete from public.%I where user_id is null and created_at < now() - $1', t) using p_keep;
      get diagnostics n = row_count;
      total := total + n;
    end if;
  end loop;
  return total;
end;
$$;
revoke execute on function public.purge_unlinked_data(interval) from public, anon, authenticated;

-- פעם ביום ב-01:20 UTC. ב-Postgres רגיל (בדיקות) אין pg_cron, ואז מדלגים על התזמון בלבד.
do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    execute 'create extension if not exists pg_cron';
    perform cron.schedule('purge-unlinked-data', '20 1 * * *', 'select public.purge_unlinked_data()');
  end if;
end $$;
