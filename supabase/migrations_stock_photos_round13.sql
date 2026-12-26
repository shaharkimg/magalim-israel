-- תמונות-מקור מ-Wikimedia Commons - סבב 13: 43 יעדים שעדיין לא הייתה להם תמונה.
-- אותה מתודולוגיה כמו בסבבים 1-12: רישיון CC BY / CC BY-SA / CC0 / Public Domain בלבד,
-- כל תמונה נבדקה בעין (גיליון-מגע של כל המועמדות) מול שם המקום לפני ההוספה, וכל כתובת
-- נבדקה שהיא נטענת בפועל (200) מ-upload.wikimedia.org.
--
-- איך נמצאו המועמדות (שלוש דרכים, לפי סדר חוזק הראיה):
--   1. חיפוש-טקסט ב-Commons על שם המקום - שם-הקובץ/התיאור מזכיר את שם המקום במפורש.
--   2. תמונת-הפתיחה של ערך ויקיפדיה עברית בעל אותו שם בדיוק (רק קבצים המאוחסנים ב-Commons;
--      קובצי SVG של מפות-מיקום ו-"אין עדיין תמונה חופשית" נפסלו).
--   3. geosearch ברדיוס 350 מ' מהקואורדינטות של היעד, כשהתיאור/הקטגוריות עקביים עם המקום.
--
-- נפסלו ידנית: שלטי-כניסה, מפות-מיקום, לוחות-הנצחה, לוגואים, תצלומי-שריפה, תמונות של מקום
-- אחר בעל שם זהה (למשל עין קדם שבפארק הכרמל, שאינו עין קדם שבנחל קדם), ותמונות שאינן
-- מייצגות את היעד (חזית-חנות, כיכר-תנועה, מסילת-רכבת).
--
-- הכתובות הן upload.wikimedia.org (ולא thumb.wikimedia.org שה-API מחזיר), ברוחב 960px.
-- התנאי stock_photo_url is null מונע דריסה של תמונה קיימת.
--
-- בפועל נכנסו 39 מתוך 43: ארבעה יעדים (mitzpor-red-sea, xlsx-102, xlsx-139, xlsx-295) כבר
-- קיבלו תמונה ממקור אחר בזמן שהסבב הזה רץ, והתנאי is null מנע דריסה שלהם. השורות שלהם
-- נשארו כאן כגיבוי - הרצה חוזרת לא תשנה אותן כל עוד יש להן תמונה.

-- הזאכי – שפך נחל משושים
update public.landmarks set
  stock_photo_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/40/%D7%91%D7%A8%D7%99%D7%9B%D7%94_%D7%91%D7%9E%D7%A1%D7%9C%D7%95%D7%9C_%D7%94%D7%96%D7%90%D7%9B%D7%99.jpg/960px-%D7%91%D7%A8%D7%99%D7%9B%D7%94_%D7%91%D7%9E%D7%A1%D7%9C%D7%95%D7%9C_%D7%94%D7%96%D7%90%D7%9B%D7%99.jpg',
  stock_photo_credit = 'Yecohen, CC BY-SA 4.0, via Wikimedia Commons'
where id = 'tiuli-122' and stock_photo_url is null;

-- מפלי נחל רז תנינים
update public.landmarks set
  stock_photo_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/49/IHM_%D7%9E%D7%A4%D7%9C%D7%99_%D7%A8%D7%96.jpeg/960px-IHM_%D7%9E%D7%A4%D7%9C%D7%99_%D7%A8%D7%96.jpeg',
  stock_photo_credit = 'Harel M, Public domain, via Wikimedia Commons'
where id = 'raz-taninim' and stock_photo_url is null;

-- מאגר עורבים עליון
update public.landmarks set
  stock_photo_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/56/Orvim1.jpg/960px-Orvim1.jpg',
  stock_photo_credit = 'Oyoyoy, CC BY-SA 3.0, via Wikimedia Commons'
where id = 'maagar-orvim' and stock_photo_url is null;

-- מערת החזירים
update public.landmarks set
  stock_photo_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/13/IHM_%D7%9E%D7%A2%D7%A8%D7%AA_%D7%94%D7%97%D7%96%D7%99%D7%A8%D7%99%D7%9D.jpeg/960px-IHM_%D7%9E%D7%A2%D7%A8%D7%AA_%D7%94%D7%97%D7%96%D7%99%D7%A8%D7%99%D7%9D.jpeg',
  stock_photo_credit = 'GorALexeY, CC BY-SA 4.0, via Wikimedia Commons'
where id = 'mearat-hahazirim' and stock_photo_url is null;

-- שמורת חוף וים מעגן מיכאל
update public.landmarks set
  stock_photo_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c8/IHM_%D7%90%D7%99%D7%99_%D7%97%D7%95%D7%A3_%D7%93%D7%95%D7%A8_%D7%95%D7%9E%D7%A2%D7%92%D7%9F_%D7%9E%D7%99%D7%9B%D7%90%D7%9C_1.jpeg/960px-IHM_%D7%90%D7%99%D7%99_%D7%97%D7%95%D7%A3_%D7%93%D7%95%D7%A8_%D7%95%D7%9E%D7%A2%D7%92%D7%9F_%D7%9E%D7%99%D7%9B%D7%90%D7%9C_1.jpeg',
  stock_photo_credit = 'mosherf, CC BY-SA 4.0, via Wikimedia Commons'
where id = 'maagan-michael-beach-reserve' and stock_photo_url is null;

-- עין הדייג
update public.landmarks set
  stock_photo_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/00/IHM_tint_7.jpeg/960px-IHM_tint_7.jpeg',
  stock_photo_credit = 'אביגד גולן, CC BY-SA 4.0, via Wikimedia Commons'
where id = 'ein-hadayag' and stock_photo_url is null;

-- שמורת שער העמקים
update public.landmarks set
  stock_photo_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/96/Lonely_Oak_in_Shaar_haAmakim_nature_reserve.jpg/960px-Lonely_Oak_in_Shaar_haAmakim_nature_reserve.jpg',
  stock_photo_credit = 'McKaby, CC BY-SA 4.0, via Wikimedia Commons'
where id = 'shaar-hamakim-reserve' and stock_photo_url is null;

-- עין ריחניה (מפל ריחניה)
update public.landmarks set
  stock_photo_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/1f/IHM_%D7%9E%D7%A4%D7%9C_%D7%94%D7%AA%D7%97%D7%A0%D7%94.jpeg/960px-IHM_%D7%9E%D7%A4%D7%9C_%D7%94%D7%AA%D7%97%D7%A0%D7%94.jpeg',
  stock_photo_credit = 'חיליק אגמון, CC BY-SA 4.0, via Wikimedia Commons'
where id = 'ein-rihaniya' and stock_photo_url is null;

-- עין חמדה
update public.landmarks set
  stock_photo_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/f/f0/%D7%A2%D7%99%D7%9F_%D7%97%D7%9E%D7%93%D7%94.jpg/960px-%D7%A2%D7%99%D7%9F_%D7%97%D7%9E%D7%93%D7%94.jpg',
  stock_photo_credit = 'חתול כחול, CC BY-SA 4.0, via Wikimedia Commons'
where id = 'ein-hemed-gush-etzion' and stock_photo_url is null;

-- גן לאומי לב מכתש רמון
update public.landmarks set
  stock_photo_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a0/Rock_layers_in_Ramon_Colors_National_Park.jpg/960px-Rock_layers_in_Ramon_Colors_National_Park.jpg',
  stock_photo_credit = 'Shayshal2, CC BY-SA 4.0, via Wikimedia Commons'
where id = 'np-lev-hamakhtesh' and stock_photo_url is null;

-- גב דרוך
update public.landmarks set
  stock_photo_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/18/%D7%92%D7%91_%D7%93%D7%A8%D7%95%D7%9A.jpg/960px-%D7%92%D7%91_%D7%93%D7%A8%D7%95%D7%9A.jpg',
  stock_photo_credit = 'חתול כחול, CC BY-SA 4.0, via Wikimedia Commons'
where id = 'xlsx-306' and stock_photo_url is null;

-- הר רכב
update public.landmarks set
  stock_photo_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/58/IHM_%D7%94%22%D7%A2%D7%99%D7%9F%22_%D7%A9%D7%9C_%D7%94%D7%A8_%D7%A8%D7%9B%D7%91.jpeg/960px-IHM_%D7%94%22%D7%A2%D7%99%D7%9F%22_%D7%A9%D7%9C_%D7%94%D7%A8_%D7%A8%D7%9B%D7%91.jpeg',
  stock_photo_credit = 'GorALexeY, CC BY-SA 4.0, via Wikimedia Commons'
where id = 'xlsx-314' and stock_photo_url is null;

-- חורבת ורדים
update public.landmarks set
  stock_photo_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/86/Weradim.jpg/960px-Weradim.jpg',
  stock_photo_credit = 'Yael Alef, CC BY-SA 3.0, via Wikimedia Commons'
where id = 'xlsx-173' and stock_photo_url is null;

-- יער מנחמיה
update public.landmarks set
  stock_photo_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c0/%D7%A0%D7%95%D7%A3_%D7%99%D7%A2%D7%A8_%D7%9E%D7%A0%D7%97%D7%9E%D7%99%D7%94.jpg/960px-%D7%A0%D7%95%D7%A3_%D7%99%D7%A2%D7%A8_%D7%9E%D7%A0%D7%97%D7%9E%D7%99%D7%94.jpg',
  stock_photo_credit = 'Moshehil, CC BY-SA 4.0, via Wikimedia Commons'
where id = 'xlsx-176' and stock_photo_url is null;

-- נחל אלות
update public.landmarks set
  stock_photo_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/b/b2/Pistacia_atlantica_051.jpg/960px-Pistacia_atlantica_051.jpg',
  stock_photo_credit = 'איתן פרמן, CC BY 3.0, via Wikimedia Commons'
where id = 'xlsx-294' and stock_photo_url is null;

-- נחל באר חיל
update public.landmarks set
  stock_photo_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3f/Bir_Asluj_to_Ashalim_section_-_Train_from_Sorek_to_Kusseima_-_north_bridge_over_Beer_Chil_stream_1.jpg/960px-Bir_Asluj_to_Ashalim_section_-_Train_from_Sorek_to_Kusseima_-_north_bridge_over_Beer_Chil_stream_1.jpg',
  stock_photo_credit = 'Danny Gershoni, CC BY-SA 4.0, via Wikimedia Commons'
where id = 'xlsx-283' and stock_photo_url is null;

-- נחל גובתה
update public.landmarks set
  stock_photo_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/7c/%D7%9E%D7%91%D7%A6%D7%A8_%D7%A0%D7%9E%D7%A8%D7%95%D7%93_%D7%91%D7%9E%D7%91%D7%98_%D7%9E%D7%9B%D7%99%D7%95%D7%95%D7%9F_%D7%A0%D7%97%D7%9C_%D7%92%D7%95%D7%91%D7%AA%D7%94.jpg/960px-%D7%9E%D7%91%D7%A6%D7%A8_%D7%A0%D7%9E%D7%A8%D7%95%D7%93_%D7%91%D7%9E%D7%91%D7%98_%D7%9E%D7%9B%D7%99%D7%95%D7%95%D7%9F_%D7%A0%D7%97%D7%9C_%D7%92%D7%95%D7%91%D7%AA%D7%94.jpg',
  stock_photo_credit = 'Noamdahary, CC BY-SA 4.0, via Wikimedia Commons'
where id = 'xlsx-041' and stock_photo_url is null;

-- נחל גמליאל
update public.landmarks set
  stock_photo_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/00/IHM_%D7%93%D7%A8%D7%9A_%D7%A0%D7%95%D7%A3_%D7%A0%D7%97%D7%9C_%D7%92%D7%9E%D7%9C%D7%99%D7%90%D7%9C.jpeg/960px-IHM_%D7%93%D7%A8%D7%9A_%D7%A0%D7%95%D7%A3_%D7%A0%D7%97%D7%9C_%D7%92%D7%9E%D7%9C%D7%99%D7%90%D7%9C.jpeg',
  stock_photo_credit = 'Yitzchak M, Public domain, via Wikimedia Commons'
where id = 'xlsx-193' and stock_photo_url is null;

-- נחל חגל
update public.landmarks set
  stock_photo_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/b/be/NahalChagal.jpg/960px-NahalChagal.jpg',
  stock_photo_credit = 'Zvika, CC0, via Wikimedia Commons'
where id = 'xlsx-157' and stock_photo_url is null;

-- נחל נחשון
update public.landmarks set
  stock_photo_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/11/Panorama_sheluchat_hasaiarot_above_the_road_a_Jerusalem_1.JPG/960px-Panorama_sheluchat_hasaiarot_above_the_road_a_Jerusalem_1.JPG',
  stock_photo_credit = 'דניאל ונטורה, CC BY-SA 3.0, via Wikimedia Commons'
where id = 'xlsx-222' and stock_photo_url is null;

-- נחל עין גב
update public.landmarks set
  stock_photo_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/90/%D7%AA%D7%9C_%D7%A1%D7%95%D7%A8%D7%922.jpg/960px-%D7%AA%D7%9C_%D7%A1%D7%95%D7%A8%D7%922.jpg',
  stock_photo_credit = 'Aaadir, CC0, via Wikimedia Commons'
where id = 'xlsx-048' and stock_photo_url is null;

-- שביל סובב כינרת
update public.landmarks set
  stock_photo_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c2/Peter%27s_Primacy_shore_0922.jpg/960px-Peter%27s_Primacy_shore_0922.jpg',
  stock_photo_credit = 'hoyasmeg (Flickr), CC BY 2.0, via Wikimedia Commons'
where id = 'tiuli-189' and stock_photo_url is null;

-- שמורת טבע חוף גלים
update public.landmarks set
  stock_photo_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/de/Atlit_beach.jpg/960px-Atlit_beach.jpg',
  stock_photo_credit = 'Ilush3042, CC BY-SA 4.0, via Wikimedia Commons'
where id = 'hof-galim-reserve' and stock_photo_url is null;

-- הר חצרה
update public.landmarks set
  stock_photo_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/f/f1/IHM_%D7%A8%D7%9B%D7%A1_%D7%97%D7%A6%D7%A8%D7%94_1.jpeg/960px-IHM_%D7%A8%D7%9B%D7%A1_%D7%97%D7%A6%D7%A8%D7%94_1.jpeg',
  stock_photo_credit = 'mosherf, CC BY-SA 4.0, via Wikimedia Commons'
where id = 'xlsx-319' and stock_photo_url is null;

-- הר מהלל
update public.landmarks set
  stock_photo_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a0/%D7%A2%D7%A8%D7%A4%D7%9C_%D7%91%D7%90%D7%95%D7%A4%D7%A7.jpg/960px-%D7%A2%D7%A8%D7%A4%D7%9C_%D7%91%D7%90%D7%95%D7%A4%D7%A7.jpg',
  stock_photo_credit = 'Natour.n, CC BY-SA 4.0, via Wikimedia Commons'
where id = 'xlsx-121' and stock_photo_url is null;

-- הר סומק
update public.landmarks set
  stock_photo_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/63/Hurvat-Sumak-529.jpg/960px-Hurvat-Sumak-529.jpg',
  stock_photo_credit = 'Bukvoed, CC BY 4.0, via Wikimedia Commons'
where id = 'xlsx-120' and stock_photo_url is null;

-- הר פקיעין
update public.landmarks set
  stock_photo_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/f/f0/ViewFromPeki%27inPanorama.jpg/960px-ViewFromPeki%27inPanorama.jpg',
  stock_photo_credit = 'Eladkrauz, CC BY-SA 3.0, via Wikimedia Commons'
where id = 'xlsx-071' and stock_photo_url is null;

-- הר שחורת
update public.landmarks set
  stock_photo_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/95/Eilat_Mountains_4.jpg/960px-Eilat_Mountains_4.jpg',
  stock_photo_credit = 'Little Savage, Public domain, via Wikimedia Commons'
where id = 'xlsx-360' and stock_photo_url is null;

-- נחל געתון
update public.landmarks set
  stock_photo_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/6d/Gaaton_IMG_1339.jpg/960px-Gaaton_IMG_1339.jpg',
  stock_photo_credit = 'Deror Avi, CC BY-SA 3.0, via Wikimedia Commons'
where id = 'xlsx-102' and stock_photo_url is null;

-- נחל צניפים
update public.landmarks set
  stock_photo_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/7f/PikiWiki_Israel_37304_Nature_and_Colors.JPG/960px-PikiWiki_Israel_37304_Nature_and_Colors.JPG',
  stock_photo_credit = 'Omri Ginzburg, CC BY 2.5, via Wikimedia Commons'
where id = 'xlsx-295' and stock_photo_url is null;

-- לדווש בעקבות הציורים: אמנות רחוב בתל אביב
update public.landmarks set
  stock_photo_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/1d/Tel_Aviv-Yafo%2C_Israel_%28Unsplash_8pOTAtyd_Mc%29.jpg/960px-Tel_Aviv-Yafo%2C_Israel_%28Unsplash_8pOTAtyd_Mc%29.jpg',
  stock_photo_credit = 'Adam Jang, CC0, via Wikimedia Commons'
where id = 'tiuli-206' and stock_photo_url is null;

-- פטריות ים המלח
update public.landmarks set
  stock_photo_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/87/Pink_Halite_Terrace%2C_Dead_Sea.jpg/960px-Pink_Halite_Terrace%2C_Dead_Sea.jpg',
  stock_photo_credit = 'C26.AI, CC BY 4.0, via Wikimedia Commons'
where id = 'patriot-yam-hamelach' and stock_photo_url is null;

-- מצפור הים האדום
update public.landmarks set
  stock_photo_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/dc/IHM_viewpoint_161.jpeg/960px-IHM_viewpoint_161.jpeg',
  stock_photo_credit = 'bentzy, Public domain, via Wikimedia Commons'
where id = 'mitzpor-red-sea' and stock_photo_url is null;

-- חוויה דרומית: טיול 4X4 מהפארן לשמורת הנחלים הגדולים
update public.landmarks set
  stock_photo_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/17/D%C3%A9sert_Negev_-_Israel_07-2012_%287656959522%29.jpg/960px-D%C3%A9sert_Negev_-_Israel_07-2012_%287656959522%29.jpg',
  stock_photo_credit = 'Grand Parc - Bordeaux, France, CC BY-SA 2.0, via Wikimedia Commons'
where id = 'tiuli-331' and stock_photo_url is null;

-- מצפה כנף
update public.landmarks set
  stock_photo_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/29/IHM_%D7%AA%D7%A6%D7%A4%D7%99%D7%AA_%D7%9B%D7%A0%D7%A3.jpeg/960px-IHM_%D7%AA%D7%A6%D7%A4%D7%99%D7%AA_%D7%9B%D7%A0%D7%A3.jpeg',
  stock_photo_credit = 'Rahelondon, Public domain, via Wikimedia Commons'
where id = 'mitzpe-knaf' and stock_photo_url is null;

-- עין קטורה
update public.landmarks set
  stock_photo_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a7/IHM_%D7%9E%D7%A4%D7%9C_%D7%A7%D7%98%D7%95%D7%A8%D7%94.jpeg/960px-IHM_%D7%9E%D7%A4%D7%9C_%D7%A7%D7%98%D7%95%D7%A8%D7%94.jpeg',
  stock_photo_credit = 'Ori Mey Raz, Public domain, via Wikimedia Commons'
where id = 'xlsx-373' and stock_photo_url is null;

-- בריכת שליו
update public.landmarks set
  stock_photo_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/56/IHM_%D7%91%D7%A8%D7%9B%D7%AA_%D7%A9%D7%9C%D7%95.jpeg/960px-IHM_%D7%91%D7%A8%D7%9B%D7%AA_%D7%A9%D7%9C%D7%95.jpeg',
  stock_photo_credit = 'Dor73, CC BY-SA 4.0, via Wikimedia Commons'
where id = 'brechat-shalev' and stock_photo_url is null;

-- מצפור געש
update public.landmarks set
  stock_photo_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/2a/IHM_%D7%9E%D7%A6%D7%A4%D7%94_%D7%92%D7%91%D7%A2%D7%AA_%D7%92%D7%A2%D7%A9.jpeg/960px-IHM_%D7%9E%D7%A6%D7%A4%D7%94_%D7%92%D7%91%D7%A2%D7%AA_%D7%92%D7%A2%D7%A9.jpeg',
  stock_photo_credit = 'hatul, CC BY-SA 4.0, via Wikimedia Commons'
where id = 'xlsx-204' and stock_photo_url is null;

-- מצפור הצוק
update public.landmarks set
  stock_photo_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/df/%D0%91%D0%B5%D1%80%D0%B5%D0%B3_%D0%A1%D1%80%D0%B5%D0%B4%D0%B8%D0%B7%D0%B5%D0%BC%D0%BD%D0%BE%D0%B3%D0%BE_%D0%BC%D0%BE%D1%80%D1%8F_-_panoramio_%281%29.jpg/960px-%D0%91%D0%B5%D1%80%D0%B5%D0%B3_%D0%A1%D1%80%D0%B5%D0%B4%D0%B8%D0%B7%D0%B5%D0%BC%D0%BD%D0%BE%D0%B3%D0%BE_%D0%BC%D0%BE%D1%80%D1%8F_-_panoramio_%281%29.jpg',
  stock_photo_credit = 'Вячеслав Ребров, CC BY 3.0, via Wikimedia Commons'
where id = 'xlsx-139' and stock_photo_url is null;

-- נחל אילנות
update public.landmarks set
  stock_photo_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/64/%D7%91%D7%99%D7%A8%D7%9B%D7%AA_%D7%97%D7%A0%D7%95%D7%9F%2C%D7%91%D7%99%D7%90%D7%A8%D7%AA_%D7%97%D7%A0%D7%95%D7%9F..jpg/960px-%D7%91%D7%99%D7%A8%D7%9B%D7%AA_%D7%97%D7%A0%D7%95%D7%9F%2C%D7%91%D7%99%D7%90%D7%A8%D7%AA_%D7%97%D7%A0%D7%95%D7%9F..jpg',
  stock_photo_credit = 'SHARON0000, CC BY-SA 3.0, via Wikimedia Commons'
where id = 'xlsx-221' and stock_photo_url is null;

-- ההר העגול ביער אלונה
update public.landmarks set
  stock_photo_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/d1/%D7%94%D7%90%D7%A0%D7%93%D7%A8%D7%98%D7%94_%D7%91%D7%94%D7%A8_%D7%94%D7%A2%D7%92%D7%95%D7%9C.jpg/960px-%D7%94%D7%90%D7%A0%D7%93%D7%A8%D7%98%D7%94_%D7%91%D7%94%D7%A8_%D7%94%D7%A2%D7%92%D7%95%D7%9C.jpg',
  stock_photo_credit = 'Galkin75, CC BY-SA 4.0, via Wikimedia Commons'
where id = 'lm-e3bae8d5' and stock_photo_url is null;

-- הר כרמים
update public.landmarks set
  stock_photo_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/f/fc/Mt_Varda_from_Mt_Kramim.jpg/960px-Mt_Varda_from_Mt_Kramim.jpg',
  stock_photo_credit = 'Shayshal2, CC BY-SA 4.0, via Wikimedia Commons'
where id = 'lm-93758380' and stock_photo_url is null;

-- הר רם
update public.landmarks set
  stock_photo_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/18/%D7%94%D7%97%D7%A8%D7%9E%D7%95%D7%9F_%D7%91%D7%9E%D7%91%D7%98_%D7%9E%D7%94%D7%A8_%D7%A8%D7%9D.jpg/960px-%D7%94%D7%97%D7%A8%D7%9E%D7%95%D7%9F_%D7%91%D7%9E%D7%91%D7%98_%D7%9E%D7%94%D7%A8_%D7%A8%D7%9D.jpg',
  stock_photo_credit = 'Shayshal2, CC BY-SA 4.0, via Wikimedia Commons'
where id = 'lm-fbd4b470' and stock_photo_url is null;
