# dealhunters

האתר DealHuntersIL.com. כל push ל-main עולה לבד דרך Cloudflare Pages.

- תיקייה בשורש (rug, braun...) = דף דיל.
- `studio/` + `functions/studio/` = סטודיו הדילים, https://DealHuntersIL.com/studio. פרטי, בסיסמה.

המאגר ציבורי: לא לשים כאן דילים שעוד לא יצאו, טיוטות, סיסמאות או קודים. הנתונים של הסטודיו נשמרים רק במסד D1 בשם `dealhunters-studio` (binding `DB`).

## מבנה הנתונים בסטודיו

טבלת `docs(c,id,data)`, כש-data הוא JSON. אחרי כל כתיבה ישירה מעלים ב-1 את `rev` בטבלת `cfg`, אחרת דף פתוח לא מתעדכן.

- `deals`, המזהה הוא מספר הדיל: n, day (YYYY-MM-DD), h (HH:MM), s (ali/amz), t, u (דולר), ils, src, fit (h/m/l), rec, free, cp, ship, why, more, my (לינק שותפים), link (מקור), img, st (new/hold/sent), sent, back, hot.
- `posts`: n (רשימת מספרים), st (ready/sent/off), at, text (הפוסט המלא), img, note.
- `meta/settings`: rate, updated.
- תמונות: טבלת `imgs(id,type,b)`, מזהה של 24 תווי hex. בשדה img כותבים `/studio/i/<id>`.
