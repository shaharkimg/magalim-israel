-- תמונות-מקור סבב 14 + גלריית תמונות ליעד.
--
-- שני חלקים:
--   1. שבעה יעדים חדשים שקיבלו תמונת-hero ראשונה (אותה מתודולוגיה כמו סבבים 1-13).
--   2. תמונות נוספות לאותו יעד, בטבלה public.landmark_stock_photos
--      (ראו migrations_landmark_stock_photos.sql) - אלה שמייצרות את הגלריה שאפשר
--      לדפדף בה בעמוד-היעד, גם באפליקציה וגם בדף הסטטי.
--
-- מקורות המועמדות בסבב הזה, מעבר לחיפוש-הטקסט וה-geosearch של הסבבים הקודמים:
--   * Wikidata geosearch ברדיוס 2.5 ק"מ -> פריט שתווית-ה-he שלו זהה לשם היעד ->
--     התמונה הראשית שלו (P18) וקטגוריית-ה-Commons שלו (P373).
--   * מיון קטגוריית-ה-Commons של אותו פריט, שהיא בהגדרה "תמונות של המקום הזה".
--
-- כל תמונה נבדקה בעין בגיליונות-מגע. נפסלו: שלטים, מפות, תצלומי-ארכיון שחור-לבן,
-- תקריבים לא-מזוהים, ותמונות של מקום סמוך אך שונה - למשל תמונות עין עבדת שנמצאו
-- תחת "עבדת" (העיר הנבטית), ותמונות נחל עיט שנמצאו תחת "נחל יהודיה".


-- ============ 1. תמונות-hero ליעדים חדשים ============

-- עינות דקלים
update public.landmarks set
  stock_photo_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/81/IHM_%D7%A2%D7%99%D7%9F_%D7%93%D7%A7%D7%9C%D7%99%D7%9D.jpeg/960px-IHM_%D7%A2%D7%99%D7%9F_%D7%93%D7%A7%D7%9C%D7%99%D7%9D.jpeg',
  stock_photo_credit = 'mosherf, Public domain, via Wikimedia Commons'
where id = 'einot-dkalim-beitshemesh' and stock_photo_url is null;

-- מעיין אלוני הבשן (עין ג'ואיזה)
update public.landmarks set
  stock_photo_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c9/Sunset_from_Alonei_HaBashan_israel.jpg/960px-Sunset_from_Alonei_HaBashan_israel.jpg',
  stock_photo_credit = 'שמן תורק, CC0, via Wikimedia Commons'
where id = 'maayan-alonei-habashan' and stock_photo_url is null;

-- מעיין תימנה
update public.landmarks set
  stock_photo_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e2/IHM_%D7%9E%D7%A2%D7%99%D7%9F_%D7%AA%D7%99%D7%9E%D7%A0%D7%94.jpeg/960px-IHM_%D7%9E%D7%A2%D7%99%D7%9F_%D7%AA%D7%99%D7%9E%D7%A0%D7%94.jpeg',
  stock_photo_credit = 'עמיעד וינקלר, Public domain, via Wikimedia Commons'
where id = 'maayan-timna-shfela' and stock_photo_url is null;

-- שמורת יקום
update public.landmarks set
  stock_photo_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/7b/Yakum_-_View_from_east.jpg/960px-Yakum_-_View_from_east.jpg',
  stock_photo_credit = 'דוד שי, CC BY-SA 4.0, via Wikimedia Commons'
where id = 'tiuli-162' and stock_photo_url is null;

-- מקופות החרמון לתל קצעה: מקטע מספר 1 בשביל הגולן
update public.landmarks set
  stock_photo_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/33/Gondola_Lift_system_on_Mount_Hermon_ski_resort_2.jpg/960px-Gondola_Lift_system_on_Mount_Hermon_ski_resort_2.jpg',
  stock_photo_credit = 'McKaby, CC0, via Wikimedia Commons'
where id = 'tiuli-288' and stock_photo_url is null;

-- נחל פארעם
update public.landmarks set
  stock_photo_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/95/IHM_%D7%A2%D7%99%D7%9F_%D7%A4%D7%90%D7%A8%D7%A2%D7%9D_1.jpeg/960px-IHM_%D7%A2%D7%99%D7%9F_%D7%A4%D7%90%D7%A8%D7%A2%D7%9D_1.jpeg',
  stock_photo_credit = 'YaronAG, CC BY-SA 4.0, via Wikimedia Commons'
where id = 'xlsx-077' and stock_photo_url is null;

-- יער מירון
update public.landmarks set
  stock_photo_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/d2/IHM_%D7%93%D7%A8%D7%9A_%D7%A0%D7%95%D7%A3_%D7%99%D7%A2%D7%A8_%D7%91%D7%99%D7%A8%D7%99%D7%94_-_%D7%9E%D7%99%D7%A8%D7%95%D7%9F.jpeg/960px-IHM_%D7%93%D7%A8%D7%9A_%D7%A0%D7%95%D7%A3_%D7%99%D7%A2%D7%A8_%D7%91%D7%99%D7%A8%D7%99%D7%94_-_%D7%9E%D7%99%D7%A8%D7%95%D7%9F.jpeg',
  stock_photo_credit = 'Tsur Halamish, Public domain, via Wikimedia Commons'
where id = 'xlsx-094' and stock_photo_url is null;


-- ============ 2. תמונות הגלריה ============

insert into public.landmark_stock_photos (landmark_id, photo_url, credit, sort_order) values

  -- אגמון חפר
  ('agmon-hefer', 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/49/%D7%90%D7%92%D7%9E%D7%95%D7%9F_%D7%97%D7%A4%D7%A8_3.jpg/960px-%D7%90%D7%92%D7%9E%D7%95%D7%9F_%D7%97%D7%A4%D7%A8_3.jpg', 'יונתן ודל, CC BY-SA 4.0, via Wikimedia Commons', 1),
  ('agmon-hefer', 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/aa/%D7%90%D7%92%D7%9E%D7%95%D7%9F_%D7%97%D7%A4%D7%A8_2.jpg/960px-%D7%90%D7%92%D7%9E%D7%95%D7%9F_%D7%97%D7%A4%D7%A8_2.jpg', 'יונתן ודל, CC BY-SA 4.0, via Wikimedia Commons', 2),
  -- אירוס הארגמן בגבעת חומרה
  ('tiuli-37', 'https://upload.wikimedia.org/wikipedia/commons/5/58/Iris_atropurpurea_in_khomra_hill%2C_Israel.jpg', 'Avi1111 dr. avishai teicher, CC BY 4.0, via Wikimedia Commons', 1),
  -- בקעת תמנע
  ('tiuli-83', 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5b/1%D7%91%D7%A7%D7%A2%D7%AA_%D7%AA%D7%9E%D7%A0%D7%A2.jpg/960px-1%D7%91%D7%A7%D7%A2%D7%AA_%D7%AA%D7%9E%D7%A0%D7%A2.jpg', 'רחל סרוסי, CC BY-SA 4.0, via Wikimedia Commons', 1),
  ('tiuli-83', 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/78/IHM_%D7%91%D7%A7%D7%A2%D7%AA_%D7%AA%D7%9E%D7%A0%D7%A2_2.jpeg/960px-IHM_%D7%91%D7%A7%D7%A2%D7%AA_%D7%AA%D7%9E%D7%A0%D7%A2_2.jpeg', 'GorALexeY, CC BY-SA 4.0, via Wikimedia Commons', 2),
  -- גמלא
  ('gamla', 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/89/%D7%92%D7%9E%D7%9C%D7%90_%D7%9E%D7%91%D7%98_%D7%9E%D7%A6%D7%A4%D7%95%D7%9F_%D7%9E%D7%96%D7%A8%D7%97.jpg/960px-%D7%92%D7%9E%D7%9C%D7%90_%D7%9E%D7%91%D7%98_%D7%9E%D7%A6%D7%A4%D7%95%D7%9F_%D7%9E%D7%96%D7%A8%D7%97.jpg', 'AVRAM GRAICER, CC BY-SA 3.0, via Wikimedia Commons', 1),
  ('gamla', 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/83/%D7%92%D7%9E%D7%9C%D7%90_%D7%9E%D7%91%D7%98_%D7%9E%D7%9E%D7%96%D7%A8%D7%97.JPG/960px-%D7%92%D7%9E%D7%9C%D7%90_%D7%9E%D7%91%D7%98_%D7%9E%D7%9E%D7%96%D7%A8%D7%97.JPG', 'AVRAM GRAICER, CC BY-SA 3.0, via Wikimedia Commons', 2),
  -- הבניאס: נחל חרמון
  ('tiuli-277', 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/08/%D7%9E%D7%A4%D7%9C_%D7%94%D7%91%D7%A0%D7%99%D7%90%D7%A1.JPG/960px-%D7%9E%D7%A4%D7%9C_%D7%94%D7%91%D7%A0%D7%99%D7%90%D7%A1.JPG', 'מתניה, Public domain, via Wikimedia Commons', 1),
  ('tiuli-277', 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/31/%D7%94%D7%91%D7%A0%D7%99%D7%90%D7%A1.jpg/960px-%D7%94%D7%91%D7%A0%D7%99%D7%90%D7%A1.jpg', 'Daniel Nieto, CC BY-SA 3.0, via Wikimedia Commons', 2),
  -- העיר הלבנה: תל אביב והבאוהאוס
  ('tiuli-84', 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3f/%D7%A0%D7%9E%D7%9C_%D7%AA%D7%9C_%D7%90%D7%91%D7%99%D7%91-%D7%94%D7%A2%D7%99%D7%A8_%D7%94%D7%9C%D7%91%D7%A0%D7%94.jpg/960px-%D7%A0%D7%9E%D7%9C_%D7%AA%D7%9C_%D7%90%D7%91%D7%99%D7%91-%D7%94%D7%A2%D7%99%D7%A8_%D7%94%D7%9C%D7%91%D7%A0%D7%94.jpg', 'Issy963, CC BY-SA 3.0, via Wikimedia Commons', 1),
  ('tiuli-84', 'https://upload.wikimedia.org/wikipedia/commons/thumb/b/ba/IHM_%D7%A4%D7%A1%D7%9C_%D7%94%D7%A2%D7%99%D7%A8_%D7%94%D7%9C%D7%91%D7%A0%D7%94.jpeg/960px-IHM_%D7%A4%D7%A1%D7%9C_%D7%94%D7%A2%D7%99%D7%A8_%D7%94%D7%9C%D7%91%D7%A0%D7%94.jpeg', 'Einavaro, Public domain, via Wikimedia Commons', 2),
  -- העיר העתיקה בירושלים
  ('oldcityjlm', 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/dc/%D7%9E%D7%91%D7%98_%D7%90%D7%95%D7%95%D7%99%D7%A8%D7%99_%D7%A2%D7%9C_%D7%94%D7%A2%D7%99%D7%A8_%D7%94%D7%A2%D7%AA%D7%99%D7%A7%D7%94_%D7%91%D7%99%D7%A8%D7%95%D7%A9%D7%9C%D7%99%D7%9D.jpg/960px-%D7%9E%D7%91%D7%98_%D7%90%D7%95%D7%95%D7%99%D7%A8%D7%99_%D7%A2%D7%9C_%D7%94%D7%A2%D7%99%D7%A8_%D7%94%D7%A2%D7%AA%D7%99%D7%A7%D7%94_%D7%91%D7%99%D7%A8%D7%95%D7%A9%D7%9C%D7%99%D7%9D.jpg', 'תומר פלד, CC BY-SA 3.0, via Wikimedia Commons', 1),
  ('oldcityjlm', 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/78/%D7%94%D7%A2%D7%99%D7%A8_%D7%94%D7%A2%D7%AA%D7%99%D7%A7%D7%94_%D7%91%D7%99%D7%A8%D7%95%D7%A9%D7%9C%D7%99%D7%9D_%D7%91%D7%9C%D7%91%D7%9F.jpg/960px-%D7%94%D7%A2%D7%99%D7%A8_%D7%94%D7%A2%D7%AA%D7%99%D7%A7%D7%94_%D7%91%D7%99%D7%A8%D7%95%D7%A9%D7%9C%D7%99%D7%9D_%D7%91%D7%9C%D7%91%D7%9F.jpg', 'תומר פלד, CC BY-SA 3.0, via Wikimedia Commons', 2),
  -- העיר העתיקה בעכו
  ('akko', 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e0/0022%D7%94%D7%A9%D7%95%D7%A7_%D7%94%D7%9C%D7%91%D7%9F_%D7%91%D7%A2%D7%9B%D7%95_%D7%94%D7%A2%D7%95%D7%98%D7%9E%D7%A0%D7%99%D7%AA.jpg/960px-0022%D7%94%D7%A9%D7%95%D7%A7_%D7%94%D7%9C%D7%91%D7%9F_%D7%91%D7%A2%D7%9B%D7%95_%D7%94%D7%A2%D7%95%D7%98%D7%9E%D7%A0%D7%99%D7%AA.jpg', 'עמוס גל, CC BY-SA 3.0, via Wikimedia Commons', 1),
  ('akko', 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/50/%D7%A2%D7%9B%D7%95_%D7%97%D7%95%D7%A3_%D7%94%D7%A2%D7%99%D7%A8_%D7%94%D7%A2%D7%AA%D7%99%D7%A7%D7%94_1.JPG/960px-%D7%A2%D7%9B%D7%95_%D7%97%D7%95%D7%A3_%D7%94%D7%A2%D7%99%D7%A8_%D7%94%D7%A2%D7%AA%D7%99%D7%A7%D7%94_1.JPG', 'אריאל פלמון Ariel Palmon, CC BY 3.0, via Wikimedia Commons', 2),
  -- העיר העתיקה בצפת
  ('tzfat', 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/d1/%D7%94%D7%A2%D7%99%D7%A8_%D7%94%D7%A2%D7%AA%D7%99%D7%A7%D7%94_%D7%91%D7%A6%D7%A4%D7%AA.JPG/960px-%D7%94%D7%A2%D7%99%D7%A8_%D7%94%D7%A2%D7%AA%D7%99%D7%A7%D7%94_%D7%91%D7%A6%D7%A4%D7%AA.JPG', 'מזליקה, CC BY-SA 3.0, via Wikimedia Commons', 1),
  ('tzfat', 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/69/%D7%94%D7%A2%D7%99%D7%A8_%D7%94%D7%A2%D7%AA%D7%99%D7%A7%D7%94_%D7%91%D7%A6%D7%A4%D7%AA_%D7%A1%D7%9E%D7%98%D7%94.jpg/960px-%D7%94%D7%A2%D7%99%D7%A8_%D7%94%D7%A2%D7%AA%D7%99%D7%A7%D7%94_%D7%91%D7%A6%D7%A4%D7%AA_%D7%A1%D7%9E%D7%98%D7%94.jpg', 'Reutmaor, CC BY-SA 4.0, via Wikimedia Commons', 2),
  -- הר הזיתים - תצפיות וכנסיות
  ('tiuli-135', 'https://upload.wikimedia.org/wikipedia/commons/thumb/f/f1/%D7%94%D7%A8_%D7%94%D7%96%D7%99%D7%AA%D7%99%D7%9D_%D7%9E%D7%91%D7%A2%D7%93_%D7%9C%D7%97%D7%9C%D7%95%D7%9F.JPG/960px-%D7%94%D7%A8_%D7%94%D7%96%D7%99%D7%AA%D7%99%D7%9D_%D7%9E%D7%91%D7%A2%D7%93_%D7%9C%D7%97%D7%9C%D7%95%D7%9F.JPG', 'Yehuda asulin, CC BY-SA 3.0, via Wikimedia Commons', 1),
  ('tiuli-135', 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/4c/%D7%94%D7%A8_%D7%94%D7%96%D7%99%D7%AA%D7%99%D7%9D_%D7%9E%D7%95%D7%96%D7%9B%D7%A8_%D7%91%D7%A1%D7%A4%D7%A8_%D7%96%D7%9B%D7%A8%D7%99%D7%94.JPG/960px-%D7%94%D7%A8_%D7%94%D7%96%D7%99%D7%AA%D7%99%D7%9D_%D7%9E%D7%95%D7%96%D7%9B%D7%A8_%D7%91%D7%A1%D7%A4%D7%A8_%D7%96%D7%9B%D7%A8%D7%99%D7%94.JPG', 'Halimi shi, CC BY-SA 3.0, via Wikimedia Commons', 2),
  -- הר החרמון
  ('hermon', 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/02/%D7%94%D7%A8_%D7%94%D7%97%D7%A8%D7%9E%D7%95%D7%9F_-_Mount_Hermon_0251.JPG/960px-%D7%94%D7%A8_%D7%94%D7%97%D7%A8%D7%9E%D7%95%D7%9F_-_Mount_Hermon_0251.JPG', 'orianolik, Public domain, via Wikimedia Commons', 1),
  ('hermon', 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/d0/%D7%94%D7%A8_%D7%94%D7%97%D7%A8%D7%9E%D7%95%D7%9F_%D7%9E%D7%94%D7%A8_%D7%9E%D7%99%D7%A8%D7%95%D7%9F.jpg/960px-%D7%94%D7%A8_%D7%94%D7%97%D7%A8%D7%9E%D7%95%D7%9F_%D7%9E%D7%94%D7%A8_%D7%9E%D7%99%D7%A8%D7%95%D7%9F.jpg', 'DanielRolider, CC BY-SA 4.0, via Wikimedia Commons', 2),
  -- הר מירון
  ('meron', 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/81/%D7%9E%D7%93%D7%A8%D7%95%D7%A0%D7%95%D7%AA_%D7%94%D7%A8_%D7%9E%D7%99%D7%A8%D7%95%D7%9F_%D7%9C%D7%A7%D7%A8%D7%90%D7%AA_%D7%94%D7%A9%D7%A7%D7%99%D7%A2%D7%94.jpg/960px-%D7%9E%D7%93%D7%A8%D7%95%D7%A0%D7%95%D7%AA_%D7%94%D7%A8_%D7%9E%D7%99%D7%A8%D7%95%D7%9F_%D7%9C%D7%A7%D7%A8%D7%90%D7%AA_%D7%94%D7%A9%D7%A7%D7%99%D7%A2%D7%94.jpg', 'Niv Drukman, CC BY-SA 4.0, via Wikimedia Commons', 1),
  ('meron', 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/ca/%D7%94%D7%A8_%D7%9E%D7%99%D7%A8%D7%95%D7%9F_%D7%9E%D7%9B%D7%95%D7%A1%D7%94_%D7%A2%D7%A8%D7%A4%D7%9C_%D7%9E%D7%9B%D7%99%D7%95%D7%95%D7%9F_%D7%9E%D7%95%D7%A9%D7%91_%D7%93%D7%9C%D7%AA%D7%95%D7%9F.jpg/960px-%D7%94%D7%A8_%D7%9E%D7%99%D7%A8%D7%95%D7%9F_%D7%9E%D7%9B%D7%95%D7%A1%D7%94_%D7%A2%D7%A8%D7%A4%D7%9C_%D7%9E%D7%9B%D7%99%D7%95%D7%95%D7%9F_%D7%9E%D7%95%D7%A9%D7%91_%D7%93%D7%9C%D7%AA%D7%95%D7%9F.jpg', 'Aviv Benjamin, CC BY-SA 4.0, via Wikimedia Commons', 2),
  -- הר צפחות
  ('tzefahot', 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/98/IHM_%D7%94%D7%A8_%D7%A6%D7%A4%D7%97%D7%95%D7%AA_1.jpeg/960px-IHM_%D7%94%D7%A8_%D7%A6%D7%A4%D7%97%D7%95%D7%AA_1.jpeg', 'GorALexeY, CC BY-SA 4.0, via Wikimedia Commons', 1),
  ('tzefahot', 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/6a/IHM_%D7%94%D7%A8_%D7%A6%D7%A4%D7%97%D7%95%D7%AA_2.jpeg/960px-IHM_%D7%94%D7%A8_%D7%A6%D7%A4%D7%97%D7%95%D7%AA_2.jpeg', 'Ori Mey Raz, CC BY-SA 4.0, via Wikimedia Commons', 2),
  -- חוף עין בוקק
  ('deadsea', 'https://upload.wikimedia.org/wikipedia/commons/thumb/b/bd/%D7%99%D7%9D_%D7%94%D7%9E%D7%9C%D7%971.jpg/960px-%D7%99%D7%9D_%D7%94%D7%9E%D7%9C%D7%971.jpg', 'דג קטן, CC BY-SA 4.0, via Wikimedia Commons', 1),
  ('deadsea', 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/75/Ein_Bokek_Dead_Sea.jpg/960px-Ein_Bokek_Dead_Sea.jpg', 'היידן, CC BY-SA 4.0, via Wikimedia Commons', 2),
  -- יער ירושלים: שביל הארז
  ('tiuli-140', 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/82/%D7%99%D7%A2%D7%A8_%D7%94%D7%A9%D7%9C%D7%95%D7%9D_%D7%91%D7%99%D7%A8%D7%95%D7%A9%D7%9C%D7%99%D7%9D.JPG/960px-%D7%99%D7%A2%D7%A8_%D7%94%D7%A9%D7%9C%D7%95%D7%9D_%D7%91%D7%99%D7%A8%D7%95%D7%A9%D7%9C%D7%99%D7%9D.JPG', 'Oriya12, CC BY-SA 3.0, via Wikimedia Commons', 1),
  -- יער מירון
  ('xlsx-094', 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/42/IHM_%D7%93%D7%A8%D7%9A_%D7%A0%D7%95%D7%A3_%D7%99%D7%A2%D7%A8_%D7%91%D7%99%D7%A8%D7%99%D7%94_-_%D7%9E%D7%99%D7%A8%D7%95%D7%9F_1.jpeg/960px-IHM_%D7%93%D7%A8%D7%9A_%D7%A0%D7%95%D7%A3_%D7%99%D7%A2%D7%A8_%D7%91%D7%99%D7%A8%D7%99%D7%94_-_%D7%9E%D7%99%D7%A8%D7%95%D7%9F_1.jpeg', 'Tsur Halamish, Public domain, via Wikimedia Commons', 1),
  -- מבצר נמרוד
  ('nimrod', 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/df/%D7%9E%D7%91%D7%A6%D7%A8_%D7%A0%D7%9E%D7%A8%D7%95%D7%93_%D7%91%D7%A9%D7%A2%D7%95%D7%AA_%D7%94%D7%91%D7%95%D7%A7%D7%A8_%D7%9E%D7%9E%D7%96%D7%A8%D7%97_%D7%9C%D7%A0%D7%95%D7%95%D7%94_%D7%90%D7%98%D7%99%D7%91.jpg/960px-%D7%9E%D7%91%D7%A6%D7%A8_%D7%A0%D7%9E%D7%A8%D7%95%D7%93_%D7%91%D7%A9%D7%A2%D7%95%D7%AA_%D7%94%D7%91%D7%95%D7%A7%D7%A8_%D7%9E%D7%9E%D7%96%D7%A8%D7%97_%D7%9C%D7%A0%D7%95%D7%95%D7%94_%D7%90%D7%98%D7%99%D7%91.jpg', 'Eran Feldman, CC BY-SA 3.0, via Wikimedia Commons', 1),
  ('nimrod', 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/0e/%D7%9E%D7%91%D7%A6%D7%A8_%D7%A0%D7%9E%D7%A8%D7%95%D7%93_%D7%91%D7%97%D7%95%D7%A8%D7%A3.jpg/960px-%D7%9E%D7%91%D7%A6%D7%A8_%D7%A0%D7%9E%D7%A8%D7%95%D7%93_%D7%91%D7%97%D7%95%D7%A8%D7%A3.jpg', 'Eranfel, CC BY-SA 4.0, via Wikimedia Commons', 2),
  -- מוחרקה
  ('muhraka', 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/4d/%D7%A7%D7%99%D7%A9%D7%95%D7%9F-%D7%9E%D7%95%D7%97%D7%A8%D7%A7%D7%94.jpg/960px-%D7%A7%D7%99%D7%A9%D7%95%D7%9F-%D7%9E%D7%95%D7%97%D7%A8%D7%A7%D7%94.jpg', 'Aaadir, CC0, via Wikimedia Commons', 1),
  -- מכתש רמון
  ('ramoncrater', 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a9/Israel-2013-Aerial_00-Negev-Makhtesh_Ramon.jpg/960px-Israel-2013-Aerial_00-Negev-Makhtesh_Ramon.jpg', 'Godot13, CC BY-SA 4.0, via Wikimedia Commons', 1),
  ('ramoncrater', 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/62/%D7%9E%D7%9B%D7%AA%D7%A9_%D7%A8%D7%9E%D7%95%D7%9F_-_%D7%A4%D7%A0%D7%95%D7%A8%D7%9E%D7%94.jpg/960px-%D7%9E%D7%9B%D7%AA%D7%A9_%D7%A8%D7%9E%D7%95%D7%9F_-_%D7%A4%D7%A0%D7%95%D7%A8%D7%9E%D7%94.jpg', 'מנחם ארסלן, CC BY-SA 4.0, via Wikimedia Commons', 2),
  -- מעיין תימנה
  ('maayan-timna-shfela', 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/1a/IHM_%D7%9E%D7%A2%D7%99%D7%9F_%D7%AA%D7%99%D7%9E%D7%A0%D7%94_1.jpeg/960px-IHM_%D7%9E%D7%A2%D7%99%D7%9F_%D7%AA%D7%99%D7%9E%D7%A0%D7%94_1.jpeg', 'עמיעד וינקלר, Public domain, via Wikimedia Commons', 1),
  -- מערת המכפלה
  ('maarat-hamachpela', 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/da/%D7%9E%D7%A2%D7%A8%D7%AA_%D7%94%D7%9E%D7%9B%D7%A4%D7%9C%D7%94_%D7%97%D7%91%D7%A8%D7%95%D7%9F.jpg/960px-%D7%9E%D7%A2%D7%A8%D7%AA_%D7%94%D7%9E%D7%9B%D7%A4%D7%9C%D7%94_%D7%97%D7%91%D7%A8%D7%95%D7%9F.jpg', 'yehuda asulin, CC BY-SA 3.0, via Wikimedia Commons', 1),
  ('maarat-hamachpela', 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/6f/%D7%9E%D7%A2%D7%A8%D7%AA_%D7%94%D7%9E%D7%9B%D7%A4%D7%9C%D7%94_%D7%A1%D7%95%D7%9B%D7%95%D7%AA.jpg/960px-%D7%9E%D7%A2%D7%A8%D7%AA_%D7%94%D7%9E%D7%9B%D7%A4%D7%9C%D7%94_%D7%A1%D7%95%D7%9B%D7%95%D7%AA.jpg', 'Yuvalhuck, CC BY-SA 3.0, via Wikimedia Commons', 2),
  -- מצדה
  ('masada', 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/7d/%D7%9E%D7%A6%D7%93%D7%94_%D7%91%D7%96%D7%A8%D7%99%D7%97%D7%94.jpg/960px-%D7%9E%D7%A6%D7%93%D7%94_%D7%91%D7%96%D7%A8%D7%99%D7%97%D7%94.jpg', 'יאיר ליברמן, CC BY-SA 4.0, via Wikimedia Commons', 1),
  ('masada', 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/36/%D7%93%D7%95%D7%A4%D7%9F_%D7%9E%D7%A6%D7%93%D7%94.jpg/960px-%D7%93%D7%95%D7%A4%D7%9F_%D7%9E%D7%A6%D7%93%D7%94.jpg', 'עידו שקדי, CC BY-SA 4.0, via Wikimedia Commons', 2),
  -- מקופות החרמון לתל קצעה: מקטע מספר 1 בשביל הגולן
  ('tiuli-288', 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/32/Gondola_Lift_system_on_Mount_Hermon_ski_resort_3.jpg/960px-Gondola_Lift_system_on_Mount_Hermon_ski_resort_3.jpg', 'McKaby, CC0, via Wikimedia Commons', 1),
  -- נחל גוש חלב
  ('tiuli-92', 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/65/IHM_%D7%A2%D7%99%D7%9F_%D7%97%D7%9C%D7%91.jpeg/960px-IHM_%D7%A2%D7%99%D7%9F_%D7%97%D7%9C%D7%91.jpeg', 'Harel M, CC BY-SA 4.0, via Wikimedia Commons', 1),
  -- נחל דוד
  ('nahaldavid', 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/6f/%D7%A0%D7%97%D7%9C_%D7%93%D7%95%D7%93_1.jpg/960px-%D7%A0%D7%97%D7%9C_%D7%93%D7%95%D7%93_1.jpg', 'Erandabah, CC BY-SA 4.0, via Wikimedia Commons', 1),
  -- נחל מערות
  ('nahalmearot', 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/99/%D7%A0%D7%97%D7%9C_%D7%9E%D7%A2%D7%A8%D7%95%D7%AA.jpg/960px-%D7%A0%D7%97%D7%9C_%D7%9E%D7%A2%D7%A8%D7%95%D7%AA.jpg', 'Yigald11, CC BY-SA 4.0, via Wikimedia Commons', 1),
  ('nahalmearot', 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/0e/%D7%A0%D7%97%D7%9C_%D7%9E%D7%A2%D7%A8%D7%95%D7%AA_2.jpg/960px-%D7%A0%D7%97%D7%9C_%D7%9E%D7%A2%D7%A8%D7%95%D7%AA_2.jpg', 'יגאל דקל, CC BY-SA 4.0, via Wikimedia Commons', 2),
  -- נחל משמר
  ('tiuli-128', 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/ed/IHM_%D7%A2%D7%99%D7%9F_%D7%9E%D7%A9%D7%9E%D7%A8_2.jpeg/960px-IHM_%D7%A2%D7%99%D7%9F_%D7%9E%D7%A9%D7%9E%D7%A8_2.jpeg', 'mosherf, CC BY-SA 4.0, via Wikimedia Commons', 1),
  ('tiuli-128', 'https://upload.wikimedia.org/wikipedia/commons/thumb/b/b9/IHM_%D7%97%D7%A0%D7%99%D7%95%D7%9F_%D7%9C%D7%99%D7%9C%D7%94_%D7%A0%D7%97%D7%9C_%D7%9E%D7%A9%D7%9E%D7%A8.jpeg/960px-IHM_%D7%97%D7%A0%D7%99%D7%95%D7%9F_%D7%9C%D7%99%D7%9C%D7%94_%D7%A0%D7%97%D7%9C_%D7%9E%D7%A9%D7%9E%D7%A8.jpeg', 'hatul, CC BY-SA 4.0, via Wikimedia Commons', 2),
  -- נחל עמוד
  ('nahalamud', 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/94/%D7%98%D7%97%D7%A0%D7%AA_%D7%A7%D7%9E%D7%97_%D7%91%D7%A0%D7%97%D7%9C_%D7%A2%D7%9E%D7%95%D7%93.jpg/960px-%D7%98%D7%97%D7%A0%D7%AA_%D7%A7%D7%9E%D7%97_%D7%91%D7%A0%D7%97%D7%9C_%D7%A2%D7%9E%D7%95%D7%93.jpg', 'LeehuZysberg, CC BY-SA 3.0, via Wikimedia Commons', 1),
  ('nahalamud', 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/07/%D7%9E%D7%91%D7%A0%D7%94_%D7%98%D7%97%D7%A0%D7%94_%D7%9C%D7%90%D7%95%D7%A8%D7%9A_%D7%9E%D7%A1%D7%9C%D7%95%D7%9C_%D7%A0%D7%97%D7%9C_%D7%A2%D7%9E%D7%95%D7%93.jpg/960px-%D7%9E%D7%91%D7%A0%D7%94_%D7%98%D7%97%D7%A0%D7%94_%D7%9C%D7%90%D7%95%D7%A8%D7%9A_%D7%9E%D7%A1%D7%9C%D7%95%D7%9C_%D7%A0%D7%97%D7%9C_%D7%A2%D7%9E%D7%95%D7%93.jpg', 'LeehuZysberg, CC BY-SA 3.0, via Wikimedia Commons', 2),
  -- נחל פארעם
  ('xlsx-077', 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5e/IHM_%D7%A2%D7%99%D7%9F_%D7%A4%D7%90%D7%A8%D7%A2%D7%9D.jpeg/960px-IHM_%D7%A2%D7%99%D7%9F_%D7%A4%D7%90%D7%A8%D7%A2%D7%9D.jpeg', 'YaronAG, CC BY-SA 4.0, via Wikimedia Commons', 1),
  -- נחל שניר (חצבני): מסלול בנחל חוצה גבולות
  ('tiuli-187', 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/23/%D7%A0%D7%97%D7%9C_%D7%A9%D7%A0%D7%99%D7%A8_%D7%91%D7%9E%D7%9C%D7%95%D7%90_%D7%94%D7%93%D7%A8%D7%95.jpg/960px-%D7%A0%D7%97%D7%9C_%D7%A9%D7%A0%D7%99%D7%A8_%D7%91%D7%9E%D7%9C%D7%95%D7%90_%D7%94%D7%93%D7%A8%D7%95.jpg', 'Yifat Melamed, CC BY-SA 4.0, via Wikimedia Commons', 1),
  ('tiuli-187', 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/1a/%D7%9E%D7%99%D7%9D_%D7%91%D7%A0%D7%97%D7%9C_%D7%A9%D7%A0%D7%99%D7%A8.jpg/960px-%D7%9E%D7%99%D7%9D_%D7%91%D7%A0%D7%97%D7%9C_%D7%A9%D7%A0%D7%99%D7%A8.jpg', 'Yifat Melamed, CC BY-SA 4.0, via Wikimedia Commons', 2),
  -- עין גדי
  ('eingedi', 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/36/%D7%A2%D7%99%D7%9F_%D7%92%D7%93%D7%99_-_%D7%94%D7%9E%D7%A2%D7%99%D7%9F.jpg/960px-%D7%A2%D7%99%D7%9F_%D7%92%D7%93%D7%99_-_%D7%94%D7%9E%D7%A2%D7%99%D7%9F.jpg', 'Galgilgal, CC BY-SA 4.0, via Wikimedia Commons', 1),
  ('eingedi', 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/0f/%D7%91%D7%95%D7%9C%D7%A2%D7%9F_%D7%91%D7%A9%D7%9E%D7%95%D7%A8%D7%AA_%D7%A2%D7%99%D7%9F_%D7%92%D7%93%D7%99.jpg/960px-%D7%91%D7%95%D7%9C%D7%A2%D7%9F_%D7%91%D7%A9%D7%9E%D7%95%D7%A8%D7%AA_%D7%A2%D7%99%D7%9F_%D7%92%D7%93%D7%99.jpg', 'Shomronis, CC BY-SA 4.0, via Wikimedia Commons', 2),
  -- עין כרם
  ('tiuli-91', 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/91/%D7%9B%D7%A0%D7%A1%D7%99%D7%99%D7%AA_%D7%99%D7%95%D7%97%D7%A0%D7%9F_%D7%91%D7%94%D7%A8%D7%99%D7%9D_%D7%91_%D7%A2%D7%99%D7%9F_%D7%9B%D7%A8%D7%9D.JPG/960px-%D7%9B%D7%A0%D7%A1%D7%99%D7%99%D7%AA_%D7%99%D7%95%D7%97%D7%A0%D7%9F_%D7%91%D7%94%D7%A8%D7%99%D7%9D_%D7%91_%D7%A2%D7%99%D7%9F_%D7%9B%D7%A8%D7%9D.JPG', 'Alex polyak, CC BY-SA 3.0, via Wikimedia Commons', 1),
  ('tiuli-91', 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/1c/%D7%A2%D7%99%D7%9F_%D7%9B%D7%A8%D7%9D.jpg/960px-%D7%A2%D7%99%D7%9F_%D7%9B%D7%A8%D7%9D.jpg', 'איציק מוזן, CC BY-SA 3.0, via Wikimedia Commons', 2),
  -- עין עבדת
  ('einavdat', 'https://upload.wikimedia.org/wikipedia/commons/thumb/b/bb/%D7%94%D7%A9%D7%AA%D7%A7%D7%A4%D7%95%D7%AA_%D7%A2%D7%9C_%D7%94%D7%9E%D7%99%D7%9D_%D7%91%D7%A2%D7%99%D7%9F_%D7%A2%D7%91%D7%93%D7%AA.jpg/960px-%D7%94%D7%A9%D7%AA%D7%A7%D7%A4%D7%95%D7%AA_%D7%A2%D7%9C_%D7%94%D7%9E%D7%99%D7%9D_%D7%91%D7%A2%D7%99%D7%9F_%D7%A2%D7%91%D7%93%D7%AA.jpg', 'Galgilgal, CC BY-SA 4.0, via Wikimedia Commons', 1),
  ('einavdat', 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c4/4820_%D7%AA%D7%97%D7%99%D7%9C%D7%AA_%D7%94%D7%A0%D7%97%D7%9C_%D7%A2%D7%99%D7%9F_%D7%A2%D7%91%D7%93%D7%AA.jpg/960px-4820_%D7%AA%D7%97%D7%99%D7%9C%D7%AA_%D7%94%D7%A0%D7%97%D7%9C_%D7%A2%D7%99%D7%9F_%D7%A2%D7%91%D7%93%D7%AA.jpg', 'טלי אראל, CC BY-SA 4.0, via Wikimedia Commons', 2),
  -- קיסריה
  ('caesarea', 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/8c/%D7%A7%D7%99%D7%A1%D7%A8%D7%99%D7%94-%D7%A8%D7%95%D7%9E%D7%A0%D7%98%D7%99%D7%AA_%D7%95%D7%A7%D7%A1%D7%95%D7%9E%D7%94.jpg/960px-%D7%A7%D7%99%D7%A1%D7%A8%D7%99%D7%94-%D7%A8%D7%95%D7%9E%D7%A0%D7%98%D7%99%D7%AA_%D7%95%D7%A7%D7%A1%D7%95%D7%9E%D7%94.jpg', 'קטי חדד בודגזד, CC BY-SA 3.0, via Wikimedia Commons', 1),
  ('caesarea', 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/58/%D7%A1%D7%99%D7%A8%D7%AA_%D7%9E%D7%A4%D7%A8%D7%A9_%D7%A9%D7%98%D7%94_%D7%9E%D7%95%D7%9C_%D7%97%D7%95%D7%A4%D7%99_%D7%A7%D7%99%D7%A1%D7%A8%D7%99%D7%94.JPG/960px-%D7%A1%D7%99%D7%A8%D7%AA_%D7%9E%D7%A4%D7%A8%D7%A9_%D7%A9%D7%98%D7%94_%D7%9E%D7%95%D7%9C_%D7%97%D7%95%D7%A4%D7%99_%D7%A7%D7%99%D7%A1%D7%A8%D7%99%D7%94.JPG', 'Shimmy Berkley, CC BY-SA 3.0, via Wikimedia Commons', 2),
  -- ראש הנקרה
  ('roshhanikra', 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a0/%D7%A8%D7%90%D7%A9_%D7%94%D7%A0%D7%A7%D7%A8%D7%94.jpg/960px-%D7%A8%D7%90%D7%A9_%D7%94%D7%A0%D7%A7%D7%A8%D7%94.jpg', 'Karamelka87, CC BY-SA 3.0, via Wikimedia Commons', 1),
  ('roshhanikra', 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3e/%D7%A8%D7%9B%D7%91%D7%9C_%D7%A8%D7%90%D7%A9_%D7%94%D7%A0%D7%A7%D7%A8%D7%94.jpg/960px-%D7%A8%D7%9B%D7%91%D7%9C_%D7%A8%D7%90%D7%A9_%D7%94%D7%A0%D7%A7%D7%A8%D7%94.jpg', 'Nisanhan, CC BY-SA 3.0, via Wikimedia Commons', 2),
  -- שמורת החולה
  ('hula', 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/7e/%D7%9E%D7%A6%D7%A4%D7%95%D7%A8_%D7%A9%D7%9E%D7%95%D7%A8%D7%AA_%D7%94%D7%97%D7%95%D7%9C%D7%94.jpg/960px-%D7%9E%D7%A6%D7%A4%D7%95%D7%A8_%D7%A9%D7%9E%D7%95%D7%A8%D7%AA_%D7%94%D7%97%D7%95%D7%9C%D7%94.jpg', 'הודיה22, CC BY-SA 4.0, via Wikimedia Commons', 1),
  ('hula', 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/1e/%D7%A9%D7%9E%D7%95%D7%A8%D7%AA_%D7%94%D7%97%D7%95%D7%9C%D7%94_2016.jpg/960px-%D7%A9%D7%9E%D7%95%D7%A8%D7%AA_%D7%94%D7%97%D7%95%D7%9C%D7%94_2016.jpg', 'הודיה22, CC BY-SA 4.0, via Wikimedia Commons', 2),
  -- שמורת טבע חוף הבונים
  ('habonim-beach-reserve', 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/28/Hof_HaBonim_Nature_Preserve_%D7%A9%D7%9E%D7%95%D7%A8%D7%AA_%D7%98%D7%91%D7%A2_%D7%97%D7%95%D7%A3_%D7%94%D7%91%D7%95%D7%A0%D7%99%D7%9D_%283822734968%29.jpg/960px-Hof_HaBonim_Nature_Preserve_%D7%A9%D7%9E%D7%95%D7%A8%D7%AA_%D7%98%D7%91%D7%A2_%D7%97%D7%95%D7%A3_%D7%94%D7%91%D7%95%D7%A0%D7%99%D7%9D_%283822734968%29.jpg', 'David King from Haifa, Israel, CC BY 2.0, via Wikimedia Commons', 1),
  ('habonim-beach-reserve', 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/2b/Hof_HaBonim_Nature_Preserve_%D7%A9%D7%9E%D7%95%D7%A8%D7%AA_%D7%98%D7%91%D7%A2_%D7%97%D7%95%D7%A3_%D7%94%D7%91%D7%95%D7%A0%D7%99%D7%9D_%283821924205%29.jpg/960px-Hof_HaBonim_Nature_Preserve_%D7%A9%D7%9E%D7%95%D7%A8%D7%AA_%D7%98%D7%91%D7%A2_%D7%97%D7%95%D7%A3_%D7%94%D7%91%D7%95%D7%A0%D7%99%D7%9D_%283821924205%29.jpg', 'David King from Haifa, Israel, CC BY 2.0, via Wikimedia Commons', 2),
  -- שמורת יקום
  ('tiuli-162', 'https://upload.wikimedia.org/wikipedia/commons/thumb/b/bd/IHM_%D7%94%D7%92%D7%A9%D7%A8_%D7%9C%D7%99%D7%A7%D7%95%D7%9D.jpeg/960px-IHM_%D7%94%D7%92%D7%A9%D7%A8_%D7%9C%D7%99%D7%A7%D7%95%D7%9D.jpeg', 'Tsur Halamish, Public domain, via Wikimedia Commons', 1),
  -- שרונה - המושבה הטמפלרית בתל אביב
  ('tiuli-280', 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/9e/%D7%A9%D7%A8%D7%95%D7%A0%D7%94_7.JPG/960px-%D7%A9%D7%A8%D7%95%D7%A0%D7%94_7.JPG', 'רועי אזולאי, CC BY-SA 3.0, via Wikimedia Commons', 1)

on conflict (landmark_id, photo_url) do nothing;
