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
- `meta/scan`: at (מילישניות). זמן סיום הסריקה האחרונה. סריקה שנעשתה מהשיחה, בלי בקשה ב-`reqs`, חייבת לעדכן אותו בסיום, גם אם לא נמצאו דילים. סריקה מהכפתור נרשמת לבד.
- `reqs`: בקשות לקלוד מהכפתורים. kind (post/scan/fix), text, n, page (אושר להעלות דף), post, t, st (sent/working/done/failed), msg (מה שאולג רואה), run.
- תמונות: טבלת `imgs(id,type,b)`, מזהה של 24 תווי hex. בשדה img כותבים `/studio/i/<id>`.

בשדה img של `posts` אפשר גם `/<שם הדף>/card.jpg`, אחרי שהדף עלה.

## כפתורים שמפעילים את קלוד

לחיצה שומרת בקשה ב-`reqs` ופותחת עמוד פרטי ב-claude.ai עם מזהה הבקשה. העמוד הזה מפעיל את המשימה של קלוד, בחשבון של אולג.

## הכניסה של האנטר

`functions/studio/hunter.js`, בכתובת /studio/hunter. האנטר סורק ומכניס דילים עם קוד משלו, שאולג יוצר בסטודיו בכפתור "קוד להאנטר". ב-`cfg` נשמר רק הגיבוב, במפתח `hunter`. מחיקת השורה חוסמת אותו.

POST עם `key` ו-`do`: `list` (דילים משבוע אחרון ושעת הסריקה האחרונה), `check` (בדיקה בלי לשמור), `add` (עד 15 דילים ב-`deals`), `done` (מעדכן `meta/scan`). המספר, השקלים והלינק של אמזון נקבעים בשרת. לינק של עלי אקספרס נשאר ריק עד "הכנת פוסט". דיל שנכנס כך מסומן `by: hunter`.

## ספירת לחיצות

`functions/_middleware.js` מוסיף את `/hit.js` לכל דף דיל, גם לחדשים. לחיצה על `#go` מוסיפה 1 בטבלת `hits(slug,day,n)`, פעם ביום לכל דפדפן. הלינק נשאר ישיר לחנות. הסטודיו מחבר דף לדיל לפי השדה `page` בדיל, או לפי הלינק בפוסט.
