// הכניסה של האנטר: https://DealHuntersIL.com/studio/hunter
// עם קוד משלו (לא הסיסמה של אולג) הוא יכול רק לראות אילו דילים כבר בלוח, להוסיף דילים חדשים, לסמן שסריקה הסתיימה ולעדכן את שער הדולר ואת מספר החברים בקבוצה.
// אין מכאן גישה לפוסטים, להערות או לבקשות, ואי אפשר למחוק או לשנות דיל. היוצא מן הכלל: השלמה של זיהוי מוצר או תמונה שחסרים בדיל שהוא הכניס.
const enc = new TextEncoder(), hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const sha = async s => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
const same = (a, b) => { if (a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; };
const SEC = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow', 'X-Frame-Options': 'DENY', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' };
const json = (o, status = 200) => new Response(JSON.stringify(o, null, 1), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...SEC } });
const SRC = ['דילז', 'קונים נכון', 'AliBuy', 'כזה אני רוצה', 'ביי ביי', 'KSP'], TAG = 'dealhunte0984-20', KSP = '21556', DAILY = 60;
const il = (t, o) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem', ...o }).format(t);
const isoDay = t => il(t, {}), clock = t => il(t, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const str = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const link = v => { try { const u = new URL(String(v)); return u.protocol === 'https:' && !u.username ? u.href.slice(0, 600) : ''; } catch { return ''; } };
const asin = v => (String(v || '').match(/amazon\.[a-z.]+\/(?:[^?#]*\/)?(?:dp|gp\/product)\/([A-Z0-9]{10})(?![A-Z0-9])/i) || [])[1]?.toUpperCase() || '';
const ali = v => { const m = String(v || '').match(/^https:\/\/(?:[\w-]+\.)*aliexpress\.(?:com|us)\/item\/(?:[^/?#]+\/)?(\d{8,20})(?:\.html)?(?:[/?#]|$)/i); return m ? `https://www.aliexpress.com/item/${m[1]}.html` : ''; };
const ksp = v => (String(v || '').match(/^https:\/\/(?:www\.)?ksp\.co\.il\/(?:web|mob|appkey\/\d+)\/item\/(\d{3,9})(?:[/?#]|$)/i) || [])[1] || '';
const ids = d => d.s === 'ksp' ? ['ksp' + (ksp(d.item) || ksp(d.link))] : [asin(d.my) || asin(d.link), (String(d.item || d.link || '').match(/\/item\/(\d{8,})/) || [])[1], String(d.link || '').replace(/#.*$/, '').replace(/([?&])(?:utm_\w+|fbclid|__\w+)(?:\[\d+\])?=[^&]*/g, '$1').replace(/[?&]+$/, '').replace(/\/$/, '').toLowerCase()].filter(Boolean);

// בודק דיל אחד ומחזיר { d } או { error }
function check(o, now, rate) {
  if (!o || typeof o !== 'object' || Array.isArray(o)) return { error: 'זה לא דיל' };
  const t = str(o.t, 140), s = o.s, K = s === 'ksp', nis = Number(o.nis), u = K ? nis / rate : Number(o.u), src = str(o.src, 30), lk = link(o.link), day = o.day ?? isoDay(now), h = o.h ?? clock(now);
  if (t.length < 4) return { error: 'חסר שם מוצר (t)' };
  if (K && !(nis >= 1 && nis <= 20000)) return { error: 'ב-KSP חובה מחיר בשקלים (nis). כותבים רק מספר, ובלי u' };
  if (!(u >= 0.2 && u <= 9000)) return { error: 'מחיר בדולרים (u) חסר או לא תקין. כותבים רק מספר' };
  if (s !== 'ali' && s !== 'amz' && !K) return { error: 'חנות (s) חייבת להיות ali, amz או ksp' };
  if (K && !ksp(o.item) && !ksp(o.link)) return { error: 'ב-KSP חובה item: כתובת דף המוצר, https://ksp.co.il/web/item/ ומספר' };
  if (!SRC.includes(src)) return { error: 'קבוצת מקור (src) חייבת להיות אחת מאלה: ' + SRC.join(', ') };
  if (!lk) return { error: 'חסר קישור לדיל המקורי (link) שמתחיל ב-https' };
  if (!/^\d{4}-\d\d-\d\d$/.test(day) || !(Math.abs(Date.parse(day + 'T12:00Z') - now) < 4 * 864e5)) return { error: 'תאריך (day) בצורה 2026-12-24, ולא יותר משלושה ימים אחורה' };
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(h)) return { error: 'שעה (h) בצורה 09:30' };
  if (!['h', 'm', 'l'].includes(o.fit)) return { error: 'התאמה לקהל (fit) חייבת להיות h, m או l' };
  const a = s === 'amz' ? (/^[A-Z0-9]{10}$/i.test(o.asin || '') ? String(o.asin).toUpperCase() : asin(lk)) : '';
  const item = s === 'ali' ? ali(o.item) || ali(lk) : K ? 'https://ksp.co.il/web/item/' + (ksp(o.item) || ksp(o.link)) : '';
  return { d: { n: 0, day, h, s, t, u: Math.round(u * 100) / 100, ils: K ? Math.round(nis) : Math.round(u * rate), src, fit: o.fit, rec: o.rec === true, free: o.free === true, cp: str(o.cp, 60), ship: str(o.ship, 160), why: str(o.why, 200), more: str(o.more, 600), link: lk, my: a ? `https://www.amazon.com/dp/${a}?tag=${TAG}` : K ? `https://ksp.co.il/appkey/${KSP}/item/${ksp(item)}` : '', ...(s !== 'amz' ? { item } : {}), img: '', st: 'new', sent: '', back: str(o.back, 120), hot: '', by: 'hunter', added: now } };
}

// סוג התמונה לפי התוכן עצמו, כי אתרים לא תמיד מדווחים נכון על AVIF
function kind(b) {
  const x = new Uint8Array(b, 0, Math.min(32, b.byteLength)), s = String.fromCharCode(...x);
  if (x[0] === 0xff && x[1] === 0xd8 && x[2] === 0xff) return 'image/jpeg';
  if (s.startsWith('\x89PNG')) return 'image/png';
  if (s.startsWith('RIFF') && s.slice(8, 12) === 'WEBP') return 'image/webp';
  return s.slice(4, 8) === 'ftyp' && /avi[fs]/.test(s.slice(8)) ? 'image/avif' : '';
}
async function grab(u) {
  try {
    const r = await fetch(u, { headers: { Accept: 'image/jpeg,image/png,image/webp,image/avif;q=0.5' }, signal: AbortSignal.timeout(8000) });
    if (!r.ok || Number(r.headers.get('Content-Length') || 0) > 1500000) return null;
    const b = await r.arrayBuffer(), type = b.byteLength <= 1500000 ? kind(b) : '';
    return type ? { b, type } : null;
  } catch { return null; }
}
// מה חסר בזיהוי המוצר, בנוסח שהאנטר יכול לפעול לפיו
const lacks = d => d.s === 'amz' ? (d.my ? '' : 'חסר מספר מוצר באמזון. לפתוח את לינק הקנייה שבמקור, לקחת מכתובת דף המוצר את 10 התווים שאחרי /dp/, ולשלוח שוב את אותו דיל עם asin')
  : (d.item ? '' : 'חסר דף המוצר בעלי אקספרס. לפתוח את לינק הקנייה שבמקור, ולשלוח שוב את אותו דיל עם item, הכתובת שיש בה /item/ ומספר');

async function picture(db, src) {
  const u = link(src); if (!u) return '';
  let p = await grab(u);
  // AVIF: אם זה שם קובץ של אמזון מנסים להביא JPG מאמזון. אם לא הצליח, שומרים את ה-AVIF
  if (!p || p.type === 'image/avif') {
    const m = u.match(/\/([A-Za-z0-9+%-]{10,16})\._[\w,]+_\.avif(?:[?#]|$)/i), j = m && await grab(`https://m.media-amazon.com/images/I/${m[1]}._AC_SL1000_.jpg`);
    if (j) p = j;
  }
  if (!p) return '';
  try {
    const id = hex(crypto.getRandomValues(new Uint8Array(12)));
    await db.prepare('INSERT INTO imgs VALUES(?,?,?)').bind(id, p.type, p.b).run();
    return '/studio/i/' + id;
  } catch { return ''; }
}

export async function onRequest({ request: rq, env }) {
  const url = new URL(rq.url), db = env.DB, now = Date.now();
  if (rq.method === 'GET' || rq.method === 'HEAD') return html();
  if (rq.method !== 'POST' || !db) return json({ error: 'הבקשה נדחתה' }, 405);
  const or = rq.headers.get('Origin'); if (or && or !== url.origin) return json({ error: 'הבקשה נדחתה' }, 403);
  if (Number(rq.headers.get('Content-Length') || 0) > 60000) return json({ error: 'יותר מדי טקסט בבת אחת' }, 413);
  const who = 'h' + (await sha('ip' + (rq.headers.get('CF-Connecting-IP') || ''))).slice(0, 19);
  await db.prepare('DELETE FROM tries WHERE at<?').bind(now - 15 * 60000).run();
  if ((await db.prepare('SELECT COUNT(*) m FROM tries WHERE who=?').bind(who).first()).m >= 10) return json({ error: 'יותר מדי ניסיונות עם קוד שגוי. אפשר לנסות שוב בעוד רבע שעה.' }, 429);
  const b = await rq.json().catch(() => null); if (!b || typeof b !== 'object') return json({ error: 'הטקסט לא תקין' }, 400);
  const saved = (await db.prepare("SELECT v FROM cfg WHERE k='hunter'").first())?.v || '';
  if (!saved || !same(await sha(String(b.key || '').trim()), saved)) { await db.prepare('INSERT INTO tries VALUES(?,?)').bind(who, now).run(); return json({ error: 'הקוד לא נכון. צריך לבקש מאולג קוד חדש.' }, 401); }

  const all = (await db.prepare("SELECT data FROM docs WHERE c='deals'").all()).results.map(x => JSON.parse(x.data));
  const bump = db.prepare("UPDATE cfg SET v=CAST(CAST(v AS INTEGER)+1 AS TEXT) WHERE k='rev'");
  if (b.do === 'list') {
    const from = isoDay(now - 7 * 864e5), scan = await db.prepare("SELECT MAX(t) t FROM (SELECT json_extract(data,'$.at') t FROM docs WHERE c='meta' AND id='scan' UNION ALL SELECT json_extract(data,'$.end') FROM docs WHERE c='reqs' AND json_extract(data,'$.kind')='scan' AND json_extract(data,'$.st')='done')").first();
    return json({ lastScan: scan?.t ? isoDay(scan.t) + ' ' + clock(scan.t) : 'לא ידוע', deals: all.filter(d => d.day >= from).sort((x, y) => y.n - x.n).map(d => ({ n: d.n, daily: d.n - Math.min(...all.filter(x => x.day === d.day).map(x => x.n)) + 1, t: d.t, u: d.u, ...(d.s === 'ksp' && { nis: d.ils }), s: d.s, day: d.day, link: d.link || '' })) });
  }
  if (b.do === 'done') {
    await db.batch([db.prepare("INSERT INTO docs VALUES('meta','scan',?1) ON CONFLICT(c,id) DO UPDATE SET data=json_patch(data,?1)").bind(JSON.stringify({ at: now })), bump]);
    return json({ ok: true, msg: 'נרשם שהסריקה הסתיימה' });
  }
  // מספר החברים בקבוצה, פעם בבוקר. הצטרפו ועזבו: של אתמול. רק מספרים, בלי שמות
  if (b.do === 'members') {
    const num = v => /^\d{1,4}$/.test(String(v ?? '').trim()) ? Number(v) : null, n = num(b.n), i = num(b.in), o = num(b.out);
    const g = JSON.parse((await db.prepare("SELECT data FROM docs WHERE c='meta' AND id='growth'").first())?.data || '{}'), M = g.m || {}, today = isoDay(now), last = Object.keys(M).sort().filter(d => M[d].n != null && d < today).pop();
    if (!n) return json({ error: 'חסר n, מספר החברים שכתוב בפרטי הקבוצה' }, 400);
    if (last && Math.abs(n - M[last].n) > 40) return json({ error: `המספר רחוק מדי מהקודם (${M[last].n}). לבדוק שוב, ואם הוא נכון לכתוב לאולג` }, 400);
    const y = isoDay(Date.parse(today + 'T12:00Z') - 864e5), m = { [today]: { n } }; if (i != null || o != null) m[y] = { ...(i != null && { in: i }), ...(o != null && { out: o }) };
    await db.batch([db.prepare("INSERT INTO docs VALUES('meta','growth',?1) ON CONFLICT(c,id) DO UPDATE SET data=json_patch(data,?1)").bind(JSON.stringify({ m })), bump]);
    return json({ ok: true, msg: `נשמר: ${n} חברים`, before: last ? { day: last, n: M[last].n } : null, goal: g.goal || null });
  }
  // שער הדולר, פעם בבוקר יחד עם בדיקת המכירות. קפיצה גדולה נחסמת, כי היא כמעט תמיד טעות הקלדה
  if (b.do === 'rate') {
    const v = Math.round(Number(String(b.rate ?? '').trim() || NaN) * 1000) / 1000, was = Number(JSON.parse((await db.prepare("SELECT data FROM docs WHERE c='meta' AND id='settings'").first())?.data || '{}').rate) || 0;
    if (!(v >= 2 && v <= 6)) return json({ error: 'השער לא תקין. שולחים כמה שקלים שווה דולר אחד, רק מספר, למשל 3.31' }, 400);
    if (was && Math.abs(v - was) / was > .06) return json({ error: `השער רחוק מדי מהקודם (${was}). לבדוק שוב, ואם הוא נכון לכתוב לאולג` }, 400);
    await db.batch([db.prepare("INSERT INTO docs VALUES('meta','settings',?1) ON CONFLICT(c,id) DO UPDATE SET data=json_patch(data,?1)").bind(JSON.stringify({ rate: v, updated: isoDay(now) })), bump]);
    return json({ ok: true, msg: `השער עודכן ל-${v}`, was });
  }
  const dry = b.do === 'check'; // ניסיון: אותן בדיקות, בלי לשמור
  if (!dry && b.do !== 'add') return json({ error: 'פעולה לא מוכרת. אפשר list, check, add, done, rate או members' }, 400);
  const L = Array.isArray(b.deals) ? b.deals : b.deals ? [b.deals] : [];
  if (!L.length || L.length > 15) return json({ error: 'שולחים בין דיל אחד ל-15 דילים בפעם' }, 400);
  let left = DAILY - all.filter(d => d.by === 'hunter' && d.added > now - 864e5).length;
  const rate = Number(JSON.parse((await db.prepare("SELECT data FROM docs WHERE c='meta' AND id='settings'").first())?.data || '{}').rate) || 3.3;
  const recent = all.filter(d => d.day >= isoDay(now - 14 * 864e5)), out = []; let fixed = false;
  for (const o of L) {
    const { d, error } = check(o, now, rate), name = str(o?.t, 60);
    if (error) { out.push({ t: name, ok: false, error }); continue; }
    if (left <= 0) { out.push({ t: name, ok: false, error: 'הגענו למגבלה היומית. לכתוב לאולג' }); continue; }
    const k = ids(d), old = recent.find(x => ids(x).some(i => k.includes(i)));
    // דיל שהאנטר הכניס וחסר בו זיהוי או תמונה: שליחה חוזרת משלימה רק את מה שריק
    if (old?.n && old.by === 'hunter' && old.st !== 'sent' && old.s === d.s && !(d.back && d.u < old.u)) {
      const f = {}; if (d.s === 'amz' && !old.my && d.my) f.my = d.my; if (d.s === 'ali' && !old.item && d.item) f.item = d.item;
      if (!old.img && link(o.img)) { if (dry) f.img = 'x'; else { const im = await picture(db, o.img); if (im) f.img = im; } }
      const done = [];
      for (const [x, v] of Object.entries(f)) if (dry || (await db.prepare(`UPDATE docs SET data=json_set(data,'$.${x}',?1) WHERE c='deals' AND id=?2 AND COALESCE(json_extract(data,'$.${x}'),'')='' AND json_extract(data,'$.st')<>'sent'`).bind(v, String(old.n)).run()).meta.changes) { done.push({ my: 'מספר המוצר', item: 'דף המוצר', img: 'התמונה' }[x]); if (!dry) old[x] = v; }
      if (done.length) { fixed = fixed || !dry; out.push({ t: name, ok: true, n: old.n, done: true, note: (dry ? 'תקין, לא נשמר. יושלם: ' : 'הושלם: ') + done.join(', ') }); continue; }
    }
    if (old && !(d.back && d.u < old.u)) { out.push({ t: name, ok: false, error: `כבר בלוח, דיל ${old.n} ב-${old.s === 'ksp' ? old.ils + ' ₪' : old.u + '$'}. מוסיפים שוב רק אם המחיר ירד, עם הסבר בשדה back` }); continue; }
    if (dry) { recent.push({ ...d, n: 0 }); out.push({ t: name, ok: true, note: ['תקין, לא נשמר', lacks(d)].filter(Boolean).join('. ') }); continue; }
    d.img = await picture(db, o.img);
    // המספר נקבע כאן, באותה פעולה, כדי ששני דילים לא יקבלו אותו מספר
    const r = await db.prepare("INSERT INTO docs SELECT 'deals',CAST(n AS TEXT),json_set(?1,'$.n',n) FROM (SELECT COALESCE(MAX(CAST(id AS INTEGER)),0)+1 n FROM docs WHERE c='deals') RETURNING id").bind(JSON.stringify(d)).first();
    d.n = Number(r.id); recent.push(d); left--;
    const miss = [!d.img && 'התמונה לא נשמרה', lacks(d)].filter(Boolean).join('. ');
    out.push({ t: name, ok: true, n: d.n, ...(miss ? { note: miss } : {}) });
  }
  if (!dry && out.some(x => x.ok)) await bump.run();
  return json({ added: dry ? 0 : out.filter(x => x.ok && !x.done).length, results: out });
}

const SAMPLE = [{ t: 'משענת רגליים לשולחן HUANUO מבמבוק', u: 23.19, s: 'amz', src: 'דילז', day: '2026-12-24', h: '08:57', link: 'https://dlz.co.il/...', asin: 'B0HGLDZZW2', item: '', cp: '65R1EPCH', ship: 'חינם בסל מעל 49$', free: false, fit: 'm', rec: true, why: 'שימושי למי שעובד מהבית', more: 'גובה 8 עד 17.5 ס״מ, דורש הרכבה', img: 'https://.../product.jpg', back: '' }];
const html = () => new Response(`<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>הכנסת דילים לסטודיו</title><link rel="icon" href="data:,"><style>*{box-sizing:border-box}body{margin:0;padding:24px 16px;background:#0c0a07;color:#f8f3e8;font:17px/1.55 system-ui,sans-serif}main{max-width:760px;margin:auto;display:grid;gap:16px}h1{margin:0;color:#ffd766;font-size:27px}h2{margin:8px 0 0;font-size:20px}p,ul{margin:0}label{display:grid;gap:6px;font-weight:700}input,textarea{font:inherit;font-size:16px;padding:12px;border-radius:12px;border:1px solid #57462a;background:#17130d;color:#fff;width:100%}textarea,pre{direction:ltr;text-align:left;font-family:ui-monospace,monospace;font-size:14px}pre{margin:0;padding:12px;border-radius:12px;background:#17130d;white-space:pre-wrap;overflow-wrap:anywhere}.r{display:flex;flex-wrap:wrap;gap:10px}button{font:inherit;font-weight:800;min-height:48px;padding:0 18px;border:1px solid #8d6d1e;border-radius:12px;background:#241b0e;color:#fff;cursor:pointer}.g{background:#f2b51d;color:#1b1204}button:disabled{opacity:.5}:focus-visible{outline:3px solid #fff;outline-offset:2px}code{direction:ltr;unicode-bidi:isolate;color:#ffd766}</style></head><body><main>
<h1>הכנסת דילים לסטודיו</h1><p>הדף של האנטר. דורש קוד מאולג.</p>
<label>קוד<input id="key" dir="ltr" autocomplete="off" spellcheck="false"></label>
<label>דילים, כרשימת JSON<textarea id="deals" rows="14" spellcheck="false"></textarea></label>
<div class="r"><button id="list">1. מה כבר בלוח</button><button id="check">ניסיון בלי לשמור</button><button id="add" class="g">2. הוספת הדילים</button><button id="done">3. הסריקה הסתיימה</button></div>
<label>שער הדולר היום, כמה שקלים שווה דולר אחד<input id="rt" dir="ltr" inputmode="decimal" autocomplete="off" placeholder="3.31"></label>
<div class="r"><button id="rate">עדכון שער הדולר</button></div>
<div class="r"><label>כמה חברים בקבוצה<input id="mn" inputmode="numeric" autocomplete="off"></label><label>הצטרפו אתמול<input id="mi" inputmode="numeric" autocomplete="off"></label><label>עזבו אתמול<input id="mo" inputmode="numeric" autocomplete="off"></label></div>
<div class="r"><button id="members">עדכון מספרי הקבוצה</button></div>
<h2>תשובה</h2><pre id="out" role="status">עוד לא נשלח כלום</pre>
<h2>דוגמה</h2><pre>${JSON.stringify(SAMPLE, null, 1).replace(/</g, '&lt;')}</pre>
<h2>השדות</h2><ul>
<li><code>t</code> שם המוצר, <code>u</code> מחיר סופי בדולרים, רק מספר</li>
<li><code>s</code> חנות: <code>ali</code>, <code>amz</code> או <code>ksp</code></li>
<li>ב-KSP: <code>nis</code> מחיר בשקלים, רק מספר, במקום <code>u</code>. <code>item</code> כתובת דף המוצר, חובה. <code>src</code> הוא KSP. לינק השותפים של אולג נוסף לבד. ב-<code>ship</code> עלות משלוח ואיסוף, וב-<code>more</code> מק"ט, צבעים והשוואת מחיר בזאפ</li>
<li><code>src</code> קבוצת המקור: ${SRC.join(', ')}</li>
<li><code>day</code> ו-<code>h</code> מתי הדיל פורסם, שעון ישראל</li>
<li><code>link</code> קישור לדיל המקורי</li>
<li><code>asin</code> באמזון, חובה להשלים: 10 התווים שאחרי <code>/dp/</code> בכתובת דף המוצר. פותחים את לינק הקנייה כדי להגיע אליה</li>
<li><code>item</code> בעלי אקספרס, חובה להשלים: כתובת דף המוצר, עם <code>/item/</code> ומספר. לא לינק שותפים</li>
<li>חזרה הערה שחסר משהו? שולחים שוב את אותו דיל עם מה שחסר, והוא מתעדכן בלי להיכנס פעמיים</li>
<li><code>fit</code> התאמה לקהל: <code>h</code> גבוהה, <code>m</code> בינונית, <code>l</code> נמוכה. <code>rec</code> מומלץ</li>
<li><code>cp</code> קופון, <code>ship</code> תנאי משלוח, <code>why</code> למה זה שווה, <code>more</code> עוד פרטים</li>
<li><code>free</code> רק אם כתוב במפורש שהמשלוח לישראל חינם על המוצר הזה</li>
<li><code>img</code> קישור ישיר לתמונת המוצר, <code>back</code> רק לדיל שחוזר במחיר נמוך יותר</li></ul>
</main><script>const $=i=>document.getElementById(i),B=[...document.querySelectorAll('button')];
B.forEach(b=>b.onclick=async()=>{const o={do:b.id,key:$('key').value.trim()};if(b.id=='rate')o.rate=$('rt').value.trim();if(b.id=='members')Object.assign(o,{n:$('mn').value.trim(),in:$('mi').value.trim(),out:$('mo').value.trim()});if(b.id=='add'||b.id=='check')try{o.deals=JSON.parse($('deals').value)}catch(x){return $('out').textContent='ה-JSON לא תקין: '+x.message}
B.forEach(x=>x.disabled=true);$('out').textContent='שולח';try{const r=await fetch('/studio/hunter',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(o)});$('out').textContent=JSON.stringify(await r.json(),null,1)}catch(x){$('out').textContent='אין חיבור. לפני ששולחים שוב, לבדוק עם כפתור 1 מה כבר נכנס'}B.forEach(x=>x.disabled=false)})</script></body></html>`, { headers: { 'Content-Type': 'text/html; charset=utf-8', ...SEC } });
