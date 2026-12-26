-- גלריית תמונות-מקור ליעד: עד היום היה ליעד שדה בודד (landmarks.stock_photo_url) ששימש
-- כתמונת-hero. הטבלה הזו מחזיקה תמונות-מקור *נוספות* לאותו יעד, כדי שבעמוד-היעד תוצג
-- גלריה שאפשר לדפדף בה, ולא תמונה אחת.
--
-- למה טבלה נפרדת מ-landmark_photos: שם כל שורה היא תמונה של *משתמש* (user_id not null,
-- RLS לפי auth.uid, חשיפה רק דרך get_landmark_photo_gallery כדי לא לחשוף מי צילם מה).
-- תמונות-מקור הן ההפך הגמור: נתוני-ייחוס ציבוריים בלי בעלים, שחייבים קרדיט גלוי לפי
-- רישיון CC. לכן credit הוא not null - תמונה בלי קרדיט לא נכנסת.
--
-- אותו דפוס הרשאות כמו public.landmarks עצמה: קריאה ציבורית, ואין policy של insert/update
-- /delete בכלל - רק service_role (כלומר הסבבים שמריצים את ההגירות) כותב לכאן.

create table if not exists public.landmark_stock_photos (
  id uuid primary key default gen_random_uuid(),
  landmark_id text not null references public.landmarks(id) on delete cascade,
  photo_url text not null,
  credit text not null,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  unique (landmark_id, photo_url)
);

create index if not exists landmark_stock_photos_landmark_idx
  on public.landmark_stock_photos(landmark_id, sort_order, created_at);

alter table public.landmark_stock_photos enable row level security;

drop policy if exists "stock photos are publicly readable" on public.landmark_stock_photos;
create policy "stock photos are publicly readable"
  on public.landmark_stock_photos for select
  using (true);
