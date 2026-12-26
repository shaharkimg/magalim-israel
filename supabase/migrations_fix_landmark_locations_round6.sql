-- סבב שישי: מעבר על היעדים שלא נמצאה להם התאמת שם בסבב החמישי, ועל מה שנמצא בפועל מתחת לנעץ
-- (OpenStreetMap דרך Overture Maps 2026-12-16). כל עדכון חל רק אם הערך עדיין כפי שנראה בבדיקה.
-- הוחל ישירות על ה-DB ב-2026-12-26.

update public.landmarks set lat = 33.2697, lon = 35.5823 where id = 'tanur' and abs(lat - 33.2075) < 0.0001 and abs(lon - 35.5722) < 0.0001; -- מפל התנור: היה בתוך קריית שמונה; המפל בשמורת נחל עיון, ליד מטולה (7 ק"מ)
update public.landmarks set lat = 32.0806, lon = 34.7709 where id = 'tiuli-201' and abs(lat - 32.096) < 0.0001 and abs(lon - 34.7881) < 0.0001; -- סיור ברחוב מאפו בתל אביב: היה בפארק הירקון (2.4 ק"מ)

-- תיאורים שציינו אזור שגוי; הנעצים עצמם נכונים
update public.landmarks set description = 'שטח-טבע בעמק הירדן, סמוך לנהר הירדן ומדרום לכנרת.' where id = 'np-ovadia' and description = 'שטח-טבע ברמת הגולן המזרחית.';
update public.landmarks set description = 'שרידי-יישוב עתיק בגליל, סמוך לקיבוץ עמיעד.' where id = 'np-gov-yosef' and description = 'שרידי-יישוב עתיק ברמת הגולן.';
update public.landmarks set description = 'מצפה נמרוד — תצפית / פסגה בראש פינה, באזור צפון / גליל עליון ואצבע הגליל' where id = 'lm-b40bf2a7' and description = 'מצפה נמרוד — תצפית / פסגה באזור צפון / גולן וחרמון';
