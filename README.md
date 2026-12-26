# מגלים

אפליקציית טיולים חברתית-תחרותית לישראל. מפה אינטראקטיבית של 25 יעדים, צ'ק-אין מבוסס GPS + תמונה,
ניקוד ותגים, טבלת דירוג ופיד חברתי — הכל חי מול Supabase (Postgres + Auth + Storage + Realtime).

## הרצה מקומית

זהו אתר סטטי ללא build step — HTML/CSS/JavaScript טהורים (ES modules), ללא framework.

צריך שרת סטטי כלשהו (לא ניתן לפתוח את index.html ישירות מהדיסק, כי מודולי ES חוסמים בקשות מ-`file://`). כל שרת סטטי מתאים, למשל:

```bash
npx serve .
```

או כל שרת אחר שמגיש קבצים סטטיים מהתיקייה הזו.

## מבנה הפרויקט

- `index.html` — כל המבנה וה-CSS.
- `app.js` — כל הלוגיקה (מפה, אימות, צ'ק-אין, דירוג, פיד).
- `config.js` — פרטי החיבור ל-Supabase (URL + anon key הציבורי).
- `supabase/schema.sql` — סכמת מסד הנתונים המלאה. יש להריץ פעם אחת ב-SQL Editor של הפרויקט.

## פריסה (Deploy)

מחובר ל-Vercel/Netlify — כל push ל-`main` מפרסם גרסה חדשה אוטומטית. אין build step, אז הגדרת הפרויקט
בפלטפורמת האחסון היא "Static Site" עם Output Directory = תיקיית השורש.

**חשוב לאחר הפריסה הראשונה:** בדשבורד של Supabase → Authentication → URL Configuration, יש לעדכן את
ה-Site URL לכתובת האמיתית של האתר (`https://megalim-israel.co.il`), אחרת קישורי אימות מייל
יפנו לכתובת שגויה.

**פריסת מיגרציות אבטחה:** `supabase/migrations_hardening_1_rpcs.sql` → פריסת האפליקציה →
`supabase/migrations_hardening_2_lockdown.sql`. חובה לפי הסדר הזה — ראו המסמך למעלה.

### מעבר דומיין

הדומיין הרשמי הוא `megalim-israel.co.il`, והאתר מוגש מ-`www.megalim-israel.co.il` (הכתובת
הקצרה מפנה אליו). בריפו הכתובת הקצרה מופיעה ב-`SITE_HOST` שב-`app.js` (מוטבעת על
תמונת-השיתוף), וכתובת ה-www ב-`twa/twa-manifest.json`, כי אנדרואיד לא מקבל הפניה באימות
האפליקציה. `node scripts/check_twa.js` מוודא שהשתיים מסכימות ושלא נשארה כתובת ישנה.

**מקום אחד מחוץ לריפו שובר התחברות אם לא מעדכנים אותו:**
Supabase ← Authentication ← URL Configuration — Site URL ו-Redirect URLs.

‏Google ו-Facebook **לא** צריכים עדכון של redirect URI: ה-OAuth מפנה חזרה ל-Supabase
(`<project>.supabase.co/auth/v1/callback`), לא לאתר, ורק Supabase מפנה משם לדומיין
שלנו. מה שכן כדאי לעדכן שם הוא קישורי מדיניות הפרטיות והתנאים — לא שובר כלום, אבל
מוצג למשתמש במסך ההסכמה.

**להשאיר גם את הכתובת הישנה** ב-Redirect URLs של Supabase. קישורי הזמנה
(`#/invite/<code>`) שכבר נשלחו למשתמשים מפנים אליה, והסרתה תשבור אותם.

הפירוט המלא: [`docs/OAUTH-DOMAIN.md`](docs/OAUTH-DOMAIN.md).
חיבור הדומיין עצמו ב-Vercel וב-DNS: [`docs/VERCEL-DOMAIN.md`](docs/VERCEL-DOMAIN.md).

## דפי יעדים לגוגל (SEO)

האפליקציה מנווטת עם `#`, וגוגל לא מאנדקס כתובות כאלה. לכן לכל יעד יש גם דף HTML סטטי
(`/places/<id>/`), לכל אזור דף (`/regions/<region>/`), ודף מרכזי (`/places/`) — כולם
מקושרים לאפליקציה (`/#/destination/<id>`) ומופיעים ב-`sitemap.xml`.

**אלה קבצים שנוצרים אוטומטית — לא עורכים אותם ידנית.** `scripts/build_places.js` בונה
אותם מטבלת `landmarks`, וה-workflow ‏**דפי יעדים לגוגל** מריץ אותו כל לילה ושומר ל-`main`
רק אם משהו השתנה. אחרי הוספת יעד בדשבורד אפשר להריץ אותו מיד מ-**Actions ← דפי יעדים
לגוגל ← Run workflow**. אם המסד מחזיר פחות מ-100 יעדים (תקלה, שינוי הרשאות) הסקריפט
מסרב לדרוס את הדפים.

## בדיקות

כל הבדיקות רצות אוטומטית ב-GitHub Actions על כל push, וניתנות להרצה ידנית
דרך **Actions ← בדיקות ← Run workflow** (שם גם נבדק האתר החי).

מקומית, בלי שום התקנה מלבד Node:

```bash
node scripts/check_version.js   # שהגרסה זהה ב-app.js, index.html ו-sw.js
node scripts/check_wiring.js    # שפונקציות קריטיות לא נותקו מקוראיהן
node scripts/check_twa.js       # שאריזת האנדרואיד עקבית עם האפליקציה
node scripts/check_security.js  # אין כתיבת ניקוד ישירה מהלקוח, אין XSS בתבניות, אין סודות בריפו
node scripts/check_live.js      # שהאתר הפרוס תקין (דורש רשת)
node scripts/test_geolocation.js scripts/test_view_reset.js \
     scripts/test_recommendation.js scripts/test_auth_views.js scripts/test_oauth_error.js
node scripts/test_client_safety.js  # ניקוי כתובות/טקסט, הודעות שגיאה, תור אופליין
node scripts/test_build_places.js   # מחולל דפי היעדים: escaping, מפת אתר, הגנה מדריסה
node scripts/test_map_controls.js   # דורש Playwright; בלעדיו מדלג בהודעה ברורה
node scripts/test_app_smoke.js      # דפדפן אמיתי מול Supabase מדומה; דורש Playwright + leaflet (ראו בראש הקובץ)

# מסד הנתונים: משחזר את כל ה-migrations על Postgres נקי ומריץ ~100 בדיקות הרשאות/ניקוד/כפילויות
PGHOST=localhost PGUSER=postgres bash supabase/tests/run.sh
PGHOST=localhost PGUSER=postgres node scripts/test_xp_parity.js   # נוסחאות הניקוד זהות בלקוח ובשרת
```

## אבטחה

**הניקוד והצ'ק-אין נקבעים בשרת בלבד.** הלקוח שולח מיקום ל-`checkin_landmark` (RPC) והשרת מאמת קרבה,
מונע כפילויות והונאות (טלפורטציה, קצב) ומחשב את הנקודות. אין כתיבה ישירה ל-`visits` /
`landmark_conquests` / `xp_bonus_grants`. פרטים, סדר פריסה, rollback ורשימת פעולות ידניות:
[`docs/PRODUCTION-READINESS.md`](docs/PRODUCTION-READINESS.md).

`config.js` מכיל את ה-`anon key` הציבורי בלבד — הוא בטוח לחשיפה כי כל הגישה למידע מוגנת ע"י כללי
Row Level Security שמוגדרים ב-`schema.sql`. אין בשום קובץ את ה-`service_role key`.
