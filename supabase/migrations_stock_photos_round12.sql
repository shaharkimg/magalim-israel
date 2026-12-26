-- תמונות-מקור מ-Wikimedia Commons - סבב 12: 17 יעדים פופולריים שעדיין לא הייתה להם תמונה.
-- אותה מתודולוגיה: רישיון CC BY / CC BY-SA בלבד, כל תמונה נבדקה בעין מול שם הקובץ והתיאור,
-- והבחירה אושרה לפני ההוספה.
--
-- הכתובות הן upload.wikimedia.org ולא thumb.wikimedia.org (שה-API מחזיר היום), כי ה-CSP
-- ב-index.html מתיר תמונות רק מהראשונה. התנאי stock_photo_url is null מונע דריסה.

update public.landmarks set
  stock_photo_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a6/IHM_%D7%97%D7%95%D7%A3_%D7%93%D7%95%D7%A8-%D7%94%D7%91%D7%95%D7%A0%D7%99%D7%9D_1.jpeg/960px-IHM_%D7%97%D7%95%D7%A3_%D7%93%D7%95%D7%A8-%D7%94%D7%91%D7%95%D7%A0%D7%99%D7%9D_1.jpeg',
  stock_photo_credit = 'GorALexeY, CC BY-SA 4.0, via Wikimedia Commons'
where id = 'habonim-beach-reserve' and stock_photo_url is null;

update public.landmarks set
  stock_photo_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/f/f1/A_view_from_masada_15_on_roman_siege_camp.jpg/960px-A_view_from_masada_15_on_roman_siege_camp.jpg',
  stock_photo_credit = 'Wei Ya, CC BY-SA 4.0, via Wikimedia Commons'
where id = 'tiuli-186' and stock_photo_url is null;

update public.landmarks set
  stock_photo_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/aa/Nimrod-S-218.jpg/960px-Nimrod-S-218.jpg',
  stock_photo_credit = 'Bukvoed, CC BY 3.0, via Wikimedia Commons'
where id = 'tiuli-136' and stock_photo_url is null;

update public.landmarks set
  stock_photo_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/32/Hebron_Cave_of_the_Patriarchs.jpg/960px-Hebron_Cave_of_the_Patriarchs.jpg',
  stock_photo_credit = 'Djampa, CC BY-SA 4.0, via Wikimedia Commons'
where id = 'maarat-hamachpela' and stock_photo_url is null;

update public.landmarks set
  stock_photo_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/2c/Saar_River_Waterfall_Golan_Heights.jpg/960px-Saar_River_Waterfall_Golan_Heights.jpg',
  stock_photo_credit = 'אורנה לוטן, CC BY 2.5, via Wikimedia Commons'
where id = 'tiuli-117' and stock_photo_url is null;

update public.landmarks set
  stock_photo_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/1d/PikiWiki_Israel_79002_nahal_tselim.jpg/960px-PikiWiki_Israel_79002_nahal_tselim.jpg',
  stock_photo_credit = 'מירה רגב, CC BY 2.5, via Wikimedia Commons'
where id = 'tiuli-88' and stock_photo_url is null;

update public.landmarks set
  stock_photo_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/4f/Agamon_Hefer_2021-09-28_IZE-046w.jpg/960px-Agamon_Hefer_2021-09-28_IZE-046w.jpg',
  stock_photo_credit = 'MathKnight and Dr. Zachi Evenor, CC BY-SA 4.0, via Wikimedia Commons'
where id = 'agmon-hefer' and stock_photo_url is null;

update public.landmarks set
  stock_photo_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c1/EIN_AKEV_3.jpg/960px-EIN_AKEV_3.jpg',
  stock_photo_credit = 'מ-ב-צ, CC BY-SA 4.0, via Wikimedia Commons'
where id = 'tiuli-121' and stock_photo_url is null;

update public.landmarks set
  stock_photo_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/43/Nahal_Tavor_Basalt_Canyon-2.jpg/960px-Nahal_Tavor_Basalt_Canyon-2.jpg',
  stock_photo_credit = 'שועל, CC BY-SA 4.0, via Wikimedia Commons'
where id = 'tiuli-118' and stock_photo_url is null;

update public.landmarks set
  stock_photo_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/7f/62-0246-001_moran_pirani.jpg/960px-62-0246-001_moran_pirani.jpg',
  stock_photo_credit = 'Moran Pirani, CC BY-SA 4.0, via Wikimedia Commons'
where id = 'tiuli-23' and stock_photo_url is null;

update public.landmarks set
  stock_photo_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/6c/%D7%A4%D7%90%D7%A8%D7%A7_%D7%9E%D7%99_%D7%A7%D7%93%D7%9D_%D7%90%D7%9C%D7%95%D7%A0%D7%94.jpg/960px-%D7%A4%D7%90%D7%A8%D7%A7_%D7%9E%D7%99_%D7%A7%D7%93%D7%9D_%D7%90%D7%9C%D7%95%D7%A0%D7%94.jpg',
  stock_photo_credit = 'צופית תור, CC BY-SA 4.0, via Wikimedia Commons'
where id = 'mei-kedem-alona' and stock_photo_url is null;

update public.landmarks set
  stock_photo_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/94/Nahal_Kelah_3.jpg/960px-Nahal_Kelah_3.jpg',
  stock_photo_credit = 'Gideon Pisanty (Gidip) גדעון פיזנטי, CC BY 3.0, via Wikimedia Commons'
where id = 'tiuli-24' and stock_photo_url is null;

update public.landmarks set
  stock_photo_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/76/%D7%A8%D7%9E%D7%9C%D7%94_%D7%94%D7%9E%D7%A1%D7%92%D7%93_%D7%94%D7%9C%D7%91%D7%9F.JPG/960px-%D7%A8%D7%9E%D7%9C%D7%94_%D7%94%D7%9E%D7%A1%D7%92%D7%93_%D7%94%D7%9C%D7%91%D7%9F.JPG',
  stock_photo_credit = 'Limor Noah, CC BY-SA 4.0, via Wikimedia Commons'
where id = 'tiuli-305' and stock_photo_url is null;

update public.landmarks set
  stock_photo_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/50/Hatira_Gulch%2C_Negev%2C_Israel_%D7%A0%D7%97%D7%9C_%D7%97%D7%AA%D7%99%D7%A8%D7%94%2C_%D7%94%D7%A0%D7%92%D7%91_-_panoramio_%287%29.jpg/960px-Hatira_Gulch%2C_Negev%2C_Israel_%D7%A0%D7%97%D7%9C_%D7%97%D7%AA%D7%99%D7%A8%D7%94%2C_%D7%94%D7%A0%D7%92%D7%91_-_panoramio_%287%29.jpg',
  stock_photo_credit = 'ekeidar, CC BY-SA 3.0, via Wikimedia Commons'
where id = 'tiuli-278' and stock_photo_url is null;

update public.landmarks set
  stock_photo_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/f/fd/PikiWiki_Israel_9120_Kina_River.JPG/960px-PikiWiki_Israel_9120_Kina_River.JPG',
  stock_photo_credit = 'Lior Golgher, CC BY-SA 3.0, via Wikimedia Commons'
where id = 'tiuli-131' and stock_photo_url is null;

update public.landmarks set
  stock_photo_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/97/HarHaRuachNov182022_01.jpg/960px-HarHaRuachNov182022_01.jpg',
  stock_photo_credit = 'Hagai Agmon-Snir חגי אגמון-שניר, CC BY-SA 4.0, via Wikimedia Commons'
where id = 'tiuli-182' and stock_photo_url is null;

update public.landmarks set
  stock_photo_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/25/PikiWiki_Israel_3723_Newe_Yam_Atlit_Bay.JPG/960px-PikiWiki_Israel_3723_Newe_Yam_Atlit_Bay.JPG',
  stock_photo_credit = 'משה ענבר, CC BY 2.5, via Wikimedia Commons'
where id = 'neve-yam-beach' and stock_photo_url is null;
