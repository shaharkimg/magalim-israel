-- הרשמה לבדיקה הסגורה ב-Google Play: כתובת חשבון Google שמשתמש מסר מרצונו, כדי שנוסיף אותו
-- לרשימת הבודקים. טבלה נפרדת (ולא feedback_submissions) כדי שהכתובת תימחק יחד עם החשבון.
-- אחרי סיום הבדיקה: delete from public.play_testers;  (כך מתחייבת מדיניות הפרטיות)
-- בטוח להרצה חוזרת.
create table if not exists public.play_testers (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  email text not null check (char_length(email) <= 254 and email ~ '^[^@\s,;]+@[^@\s,;]+\.[^@\s,;]+$'),
  created_at timestamptz not null default now()
);
alter table public.play_testers enable row level security;
revoke all on public.play_testers from anon, authenticated;
grant select, delete on public.play_testers to authenticated;
grant insert (user_id, email) on public.play_testers to authenticated;

drop policy if exists "users can join the play test" on public.play_testers;
create policy "users can join the play test"
  on public.play_testers for insert with check (user_id = auth.uid());
drop policy if exists "users and admins can view play test sign-ups" on public.play_testers;
create policy "users and admins can view play test sign-ups"
  on public.play_testers for select using (user_id = auth.uid() or public.current_profile_is_admin());
drop policy if exists "users can leave the play test" on public.play_testers;
create policy "users can leave the play test"
  on public.play_testers for delete using (user_id = auth.uid());
