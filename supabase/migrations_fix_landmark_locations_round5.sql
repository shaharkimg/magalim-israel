-- סבב חמישי: הבדיקה הקודמת (audit_locations.js) לא כללה נחלים, ולכן יעדים כמו נחל עדה נשארו
-- במקום הלא נכון. הפעם כל 1,084 היעדים הושוו לגאומטריה המלאה של OpenStreetMap (דרך Overture Maps
-- 2026-12-16: נחלים, מעיינות, פסגות, יערות, פארקים ומקומות), וגם לשמות רחובות - חלק מהנעצים ישבו
-- על רחוב בשם הנחל. כל עדכון נעץ חל רק אם הנעץ עדיין במקום שהבדיקה ראתה.
-- הוחל ישירות על ה-DB ב-2026-12-26.

update public.landmarks set lat = 32.5127, lon = 34.9852 where id = 'xlsx-183' and abs(lat - 31.8063855) < 0.0001 and abs(lon - 34.7845665) < 0.0001; -- נחל עדה: הנעץ היה על רחוב נחל עדה בגדרה; הנחל עובר בין גבעת עדה לבנימינה (80.8 ק"מ)
update public.landmarks set lat = 32.0979, lon = 34.8182 where id = 'xlsx-189' and abs(lat - 31.897784) < 0.0001 and abs(lon - 35.0190545) < 0.0001; -- נחל הירקון: היה על רחוב במודיעין (29.2 ק"מ)
update public.landmarks set lat = 32.0549, lon = 34.9852 where id = 'xlsx-191' and abs(lat - 32.241917) < 0.0001 and abs(lon - 34.9974359) < 0.0001; -- נחל שילה: היה על רחוב; עבר לשמורת נחל שילה (20.8 ק"מ)
update public.landmarks set lat = 31.8221, lon = 35.1641 where id = 'xlsx-220' and abs(lat - 31.7111418) < 0.0001 and abs(lon - 34.9964002) < 0.0001; -- נחל לוז: היה על רחוב בבית שמש (20.1 ק"מ)
update public.landmarks set lat = 31.3778, lon = 34.6032 where id = 'xlsx-276' and abs(lat - 31.3955236) < 0.0001 and abs(lon - 34.5984608) < 0.0001; -- נחל גרר: היה על רחוב (2.0 ק"מ)
update public.landmarks set lat = 32.5909, lon = 35.0596 where id = 'xlsx-022' and abs(lat - 32.5965849) < 0.0001 and abs(lon - 35.0587354) < 0.0001; -- עין מחוללים: היה על רחוב (0.6 ק"מ)
update public.landmarks set lat = 31.7652, lon = 35.1615 where id = 'xlsx-226' and abs(lat - 32.4285774) < 0.0001 and abs(lon - 35.542511) < 0.0001; -- עין מרים: היה על מעיין אחר באותו שם בבקעת בית שאן; המעיין שבתיאור הוא מעיין מרים בעין כרם (82.1 ק"מ)
update public.landmarks set lat = 32.7328, lon = 35.0333 where id = 'xlsx-119' and abs(lat - 33.270513) < 0.0001 and abs(lon - 35.7414695) < 0.0001; -- הר אלון: היה על הר אחר באותו שם ליד החרמון; התיאור הוא הכרמל (89.2 ק"מ)
update public.landmarks set lat = 33.0776, lon = 35.4543 where id = 'xlsx-096' and abs(lat - 32.476219) < 0.0001 and abs(lon - 35.0475834) < 0.0001; -- יער יראון (76.9 ק"מ)
update public.landmarks set lat = 31.2615, lon = 35.2393 where id = 'xlsx-032' and abs(lat - 30.8572183) < 0.0001 and abs(lon - 34.4059093) < 0.0001; -- מצפור ערד: היה ליד ניצנה (91.1 ק"מ)
update public.landmarks set lat = 32.8296, lon = 35.4904 where id = 'xlsx-173' and abs(lat - 33.0) < 0.0001 and abs(lon - 35.233333) < 0.0001; -- חורבת ורדים (ואדי חמאם), למרגלות הר ניתאי (30.6 ק"מ)
update public.landmarks set lat = 32.9415, lon = 35.4936 where id = 'xlsx-085' and abs(lat - 32.9181107) < 0.0001 and abs(lon - 35.2778622) < 0.0001; -- חורבת עכברה: ליד עכברה, דרומית לצפת (20.3 ק"מ)
update public.landmarks set lat = 32.8151, lon = 35.4838 where id = 'xlsx-172' and abs(lat - 32.8315694) < 0.0001 and abs(lon - 35.4247784) < 0.0001; -- חורבת ארבל: בית הכנסת העתיק בארבל (5.8 ק"מ)
update public.landmarks set lat = 32.9621, lon = 35.6906 where id = 'lm-1a47287a' and abs(lat - 32.82) < 0.0001 and abs(lon - 35.735) < 0.0001; -- נחל זוויתן: ליד מפל זוויתן (16.3 ק"מ)
update public.landmarks set lat = 32.9389, lon = 35.6652 where id = 'lm-a68a19b8' and abs(lat - 32.833) < 0.0001 and abs(lon - 35.705) < 0.0001; -- בריכת המשושים (12.3 ק"מ)
update public.landmarks set lat = 30.7482, lon = 35.1251 where id = 'tiuli-104' and abs(lat - 30.7738) < 0.0001 and abs(lon - 35.2364) < 0.0001; -- הר מסור (11.0 ק"מ)
update public.landmarks set lat = 31.7376, lon = 34.8563 where id = 'lm-a94d1b68' and abs(lat - 31.85496306) < 0.0001 and abs(lon - 34.85240656) < 0.0001; -- יער חרובית (13.1 ק"מ)
update public.landmarks set lat = 32.4644, lon = 34.8838 where id = 'xlsx-182' and abs(lat - 32.3964298) < 0.0001 and abs(lon - 34.8808429) < 0.0001; -- נחל חדרה: היה על שפך נחל אלכסנדר (7.6 ק"מ)
update public.landmarks set lat = 31.8659, lon = 34.7471 where id = 'xlsx-210' and abs(lat - 31.9196636) < 0.0001 and abs(lon - 34.7433949) < 0.0001; -- תל יבנה (6.0 ק"מ)
update public.landmarks set lat = 32.1029, lon = 34.7998 where id = 'tiuli-202' and abs(lat - 32.0612) < 0.0001 and abs(lon - 34.7672) < 0.0001; -- רמת אביב: מרכז רבין; היה בנווה צדק (5.6 ק"מ)
update public.landmarks set lat = 32.0393, lon = 34.8029 where id = 'xlsx-237' and abs(lat - 32.0691843) < 0.0001 and abs(lon - 34.8569529) < 0.0001; -- פארק דרום (תל אביב) (6.1 ק"מ)
update public.landmarks set lat = 30.9887, lon = 34.9053 where id = 'yeruham-navon-park' and abs(lat - 31.0286231) < 0.0001 and abs(lon - 34.9556957) < 0.0001; -- פארק ירוחם (6.5 ק"מ)
update public.landmarks set lat = 31.016, lon = 34.763 where id = 'xlsx-325' and abs(lat - 31.0006455) < 0.0001 and abs(lon - 34.7235564) < 0.0001; -- באר משאבים (4.1 ק"מ)
update public.landmarks set lat = 32.9004, lon = 35.766 where id = 'nahal-bazelet-falls' and abs(lat - 32.919258) < 0.0001 and abs(lon - 35.797064) < 0.0001; -- מפל בזלת (3.6 ק"מ)
update public.landmarks set lat = 32.8724, lon = 35.5017 where id = 'nahalamud' and abs(lat - 32.8833) < 0.0001 and abs(lon - 35.4667) < 0.0001; -- נחל עמוד: העמוד של נחל עמוד (3.5 ק"מ)
update public.landmarks set lat = 32.6733, lon = 35.088 where id = 'lm-9586af82' and abs(lat - 32.65) < 0.0001 and abs(lon - 35.071389) < 0.0001; -- מצפור המוחרקה (3.0 ק"מ)
update public.landmarks set lat = 32.7055, lon = 35.5053 where id = 'xlsx-177' and abs(lat - 32.7154677) < 0.0001 and abs(lon - 35.5355109) < 0.0001; -- יער יבנאל (3.0 ק"מ)
update public.landmarks set lat = 30.8268, lon = 34.7649 where id = 'einavdat' and abs(lat - 30.7961) < 0.0001 and abs(lon - 34.7722) < 0.0001; -- עין עבדת: היה ליד העיר העתיקה עבדת (3.5 ק"מ)
update public.landmarks set lat = 32.1332, lon = 34.8907 where id = 'lm-8f651fc3' and abs(lat - 32.147) < 0.0001 and abs(lon - 34.9087) < 0.0001; -- פארק הוד השרון (2.3 ק"מ)
update public.landmarks set lat = 31.9987, lon = 34.7325 where id = 'lm-4406d5c5' and abs(lat - 31.9805) < 0.0001 and abs(lon - 34.7402) < 0.0001; -- טיילת ראשון לציון (2.2 ק"מ)
update public.landmarks set lat = 31.9777, lon = 34.7517 where id = 'lm-ca3eaf62' and abs(lat - 31.9797) < 0.0001 and abs(lon - 34.7714) < 0.0001; -- פארק אגם ראשון לציון (1.9 ק"מ)
update public.landmarks set lat = 30.6045, lon = 34.9242 where id = 'xlsx-292' and abs(lat - 30.6043748) < 0.0001 and abs(lon - 34.9047516) < 0.0001; -- נחל רמון (1.9 ק"מ)
update public.landmarks set lat = 31.7491, lon = 35.1593 where id = 'lm-88ceecca' and abs(lat - 31.748) < 0.0001 and abs(lon - 35.179) < 0.0001; -- עין לבן (1.9 ק"מ)

-- אזור ותיאור שלא תאמו את המיקום
update public.landmarks set region = 'jerusalem' where id = 'xlsx-226'; -- עין מרים, עין כרם
update public.landmarks set description = 'תצפית / פסגה באזור נגב / באר שבע והר הנגב.' where id = 'xlsx-204'; -- מצפור גבעת געש שליד מכתש רמון; הנעץ נכון
update public.landmarks set region = 'center', description = 'נחל שורק — נחל / מסלול באזור מרכז / השרון ומישור החוף' where id = 'lm-6f9f3c04'; -- הנעץ ליד שפך הנחל בפלמחים

-- 3 כפילויות אוחדו, באישור הבעלים (לא היו עליהן נתוני משתמשים). הדפים הישנים מופנים ב-vercel.json
select public.merge_landmarks('lm-9586af82', 'muhraka'); -- מצפור המוחרקה - אותה תצפית כמו מוחרקה
select public.merge_landmarks('lm-8f651fc3', 'hod-hasharon-eco-park'); -- פארק הוד השרון - אותו פארק כמו הפארק האקולוגי
select public.merge_landmarks('lm-35d07a86', 'yeruham-navon-park'); -- אגם מים בפארק נבון - חלק מהפארק
