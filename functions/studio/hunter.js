// הכניסה של האנטר: https://DealHuntersIL.com/studio/hunter
// עם קוד משלו (לא הסיסמה של אולג) הוא יכול רק לראות אילו דילים כבר בלוח, להוסיף דילים חדשים, לסמן שסריקה הסתיימה ולעדכן את שער הדולר ואת מספר החברים בקבוצה.
// הוא גם רואה את הפוסטים שמוכנים לשליחה ומדווח מה המחיר, הקופון והמלאי עכשיו (השדה hc). הוא לא יכול לשלוח, לתזמן או לשנות ניסוח.
// edit (אולג ביקש, 2.1.2027): בפוסט שמוכן לשליחה מתעדכנות גם שורות המחיר והקופון בטקסט, והטקסט הקודם נשמר ב-pe. בפוסט מתוזמן רק נרשם fix, כי ההודעה כבר בוואטסאפ. בדיל שפורסם מתעדכן הדיל בלבד, לא הפוסט ולא הדף.
// אין מכאן גישה להערות או לבקשות, ואי אפשר למחוק דיל: del רק רושם בקשה (השדה dr), ואולג מאשר או דוחה בסטודיו.
// עדכון של דיל קיים (edit) ובקשת מחיקה (del) פועלים רק אחרי שאולג הפעיל להאנטר כניסה לסטודיו (cfg.hpw). ביטול הכניסה חוסם גם אותם.
// עם הכניסה הזאת (הסיסמה של האנטר בדף הכניסה הרגיל) נפתח כאן דף מלא: דילים, תמונות, עריכה ולוח הפרסום.
import { hunterPage } from './hunter-page.js';
export const HCOOKIE = '__Secure-dhhunter';
export const hunterToken = rq => (rq.headers.get('Cookie') || '').match(new RegExp(HCOOKIE + '=([0-9a-f]{64})'))?.[1];
export async function hunterAuth(rq, db, now) {
  const t = hunterToken(rq); if (!t) return false;
  try { return !!(await db.prepare("SELECT 1 x FROM hsess WHERE h=? AND exp>? AND EXISTS(SELECT 1 FROM cfg WHERE k='hpw')").bind(await sha(t), now).first()); } catch { return false; }
}
const enc = new TextEncoder(), hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const sha = async s => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
const same = (a, b) => { if (a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; };
const SEC = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow', 'X-Frame-Options': 'DENY', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' };
const json = (o, status = 200) => new Response(JSON.stringify(o, null, 1), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...SEC } });
const SRC = ['דילז', 'קונים נכון', 'AliBuy', 'כזה אני רוצה', 'ביי ביי', 'KSP', 'SmartBuy', 'WhatsApp', 'חיפוש ישיר'], TAG = 'dealhunte0984-20', KSP = '21556', DAILY = 60;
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
  const t = str(o.t, 140), s = o.s, K = s === 'ksp', nis = Number(o.nis), u = K ? nis / rate : Number(o.u), src = str(o.src, 30), lk = link(o.link) || (['SmartBuy', 'WhatsApp', 'חיפוש ישיר'].includes(src) ? link(o.item) : ''), day = o.day ?? isoDay(now), h = o.h ?? clock(now);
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
  return { d: { n: 0, day, h, s, t, u: Math.round(u * 100) / 100, ils: K ? Math.round(nis) : Math.round(u * rate), src, fit: o.fit, rec: o.rec === true, free: o.free === true, cp: str(o.cp, 60), scp: str(o.scp, 60), ship: str(o.ship, 160), why: str(o.why, 200), more: str(o.more, 600), link: lk, my: a ? `https://www.amazon.com/dp/${a}?tag=${TAG}` : K ? `https://ksp.co.il/appkey/${KSP}/item/${ksp(item)}` : '', ...(s !== 'amz' ? { item } : {}), img: '', st: 'new', sent: '', back: str(o.back, 120), hot: '', by: 'hunter', added: now } };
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

// המחיר והקופון שכתובים בפוסט, לכל מוצר לפי הסדר. אותה פונקציה בסטודיו (hcK): אם הטקסט השתנה אחרי הבדיקה, הבדיקה כבר לא תקפה
const lines = t => String(t || '').split('המחיר:').slice(1).map(x => ({ p: Number((x.match(/^\s*([\d,.]+)\s*(?:\$|₪)/) || [])[1]?.replace(/,/g, '')) || 0, cp: (x.match(/קופון:\s*([A-Za-z0-9_-]+)/) || [])[1] || '' }));
export const hcK = t => lines(t).map(x => x.p + x.cp).join('|');
const FRESH = 12 * 36e5;
// עדכון שורות המחיר והקופון של מוצר אחד (i) בטקסט. מחזיר '' אם השורה לא במבנה מוכר, ואז לא נוגעים בטקסט
const CODE = /^[A-Za-z0-9_-]{2,30}(?: ואז [A-Za-z0-9_-]{2,30})?$/;
export function reline(text, i, f, K) {
  const P = String(text || '').split('המחיר:'); let s = P[i + 1]; if (s === undefined) return '';
  const price = f.u !== undefined || f.ils !== undefined;
  if (price) { const re = K ? /^\s*[\d,.]+\s*₪/ : /^\s*[\d,.]+\s*\$\s*\(כ-[\d,]+ (?:שקלים|₪)\)/; if (!re.test(s)) return ''; s = s.replace(re, K ? ` ${f.ils} ₪` : ` ${f.u.toFixed(2)}$ (כ-${f.ils} ₪)`); }
  for (const [k, w] of [['cp', 'קופון'], ['scp', 'קופון חנות']]) {
    if (f[k] === undefined) continue; if (f[k] && !CODE.test(f[k])) return '';
    const re = new RegExp('\\n' + w + ':[^\\n]*'), ln = f[k] ? '\n' + w + ': ' + f[k] : '';
    if (re.test(s)) s = s.replace(re, ln);
    else if (ln) { const at = k === 'scp' && /\nקופון:[^\n]*/.exec(s), e = at ? at.index + at[0].length : s.indexOf('\n') < 0 ? s.length : s.indexOf('\n'); s = s.slice(0, e) + ln + s.slice(e); }
  }
  P[i + 1] = s; return P.join('המחיר:');
}
async function ready(db, all) {
  return (await db.prepare("SELECT id,data FROM docs WHERE c='posts' AND json_extract(data,'$.st')='ready' AND json_extract(data,'$.sch') IS NULL").all()).results.map(r => ({ id: r.id, ...JSON.parse(r.data) })).map(p => {
    const L = lines(p.text), N = (p.n || []).map(Number);
    return { ...p, k: hcK(p.text), D: N.map((n, i) => { const d = all.find(x => x.n === n) || {}; return { n, d, K: d.s === 'ksp', p: L.length === N.length ? L[i].p : Number(d.s === 'ksp' ? d.ils : d.u) || 0, cp: L.length === N.length ? L[i].cp : '' }; }) };
  }).filter(p => p.D.length && p.D.every(x => x.d.t && x.d.s !== 'amz'));
}
// משפט אחד שאולג רואה, מהמספרים שהאנטר דיווח
function verdict(x, c) {
  const m = v => x.K ? v + ' ₪' : v + '$', o = [];
  if (c.gone) o.push('המוצר או הדגם לא זמין');
  else {
    if (!x.p || Math.abs(c.p - x.p) > Math.max(.1, x.p * .01)) o.push(x.p ? `המחיר ${c.p > x.p ? 'עלה' : 'ירד'} מ-${m(x.p)} ל-${m(c.p)}` : 'המחיר עכשיו ' + m(c.p));
    if (x.cp !== c.cp) o.push(!c.cp ? `הקופון ${x.cp} לא מוצג` : x.cp ? `הקופון עכשיו ${c.cp} ולא ${x.cp}` : `יש קופון ${c.cp}`);
  }
  return o.join(', ');
}

// מה כתוב בפוסט על הדיל הזה. זה מה שהקבוצה תראה, ולכן מולו בודקים
const inPost = (p, n) => {
  const N = (p?.n || []).map(Number), P = String(p?.text || '').split('המחיר:').slice(1), s = P.length === N.length ? P[N.indexOf(n)] : undefined; if (s === undefined) return null;
  const g = w => ((s.match(new RegExp('\n' + w + ':\s*([^\n,]*)')) || [])[1] || '').trim(), v = lines('המחיר:' + s)[0].p; return v ? { p: v, cp: g('קופון'), scp: g('קופון חנות') } : null;
};
// העדכון של האנטר מגיע לפוסט של הדיל. d כבר אחרי העדכון, was לפניו. מחזיר משפט להאנטר
async function toPost(db, p, d, was, o, all, now) {
  const K = d.s === 'ksp', N = (p.n || []).map(Number), i = N.indexOf(d.n), m = v => K ? v + ' ₪' : v + '$', old = String(p.text || ''), L = lines(old);
  const busy = p.sch || (await db.prepare("SELECT 1 x FROM docs WHERE c='reqs' AND json_extract(data,'$.st') IN ('sent','working') AND json_extract(data,'$.t')>? AND json_extract(data,'$.key') LIKE 'sched:%' AND instr(json_extract(data,'$.key'),?)>0").bind(now - 27e5, p.id).first());
  const at = inPost(p, d.n), a = at?.p || 0, b = o[K ? 'nis' : 'u'] !== undefined || !a ? K ? d.ils : d.u : a, price = b !== a, f = {}, up = [];
  if (price) { f.u = d.u; f.ils = d.ils; } for (const k of ['cp', 'scp']) if (o[k] !== undefined && (d[k] || '') !== (at ? at[k] : was[k] || '')) f[k] = d[k] || '';
  if (o.gone === true) up.push('המוצר או הדגם אזל');
  if (price) up.push(`המחיר ${a ? `${b > a ? 'עלה' : 'ירד'} מ-${m(a)} ל-${m(b)}` : 'עכשיו ' + m(b)}`);
  for (const [k, w] of [['cp', 'הקופון'], ['scp', 'קופון החנות']]) if (f[k] !== undefined) up.push(f[k] ? `${w} עכשיו ${f[k]}` : `${w} ${at?.[k] || was[k] || ''} ירד`);
  const name = N.length > 1 ? d.t.slice(0, 40) + ': ' : '', say = name + up.join(', ');
  const fixed = x => [p.fix, x].filter(Boolean).join('. ').slice(0, 500);
  if (busy) {
    if (!up.length) return 'נרשם שנבדק';
    await db.prepare("UPDATE docs SET data=json_set(data,'$.fix',?1) WHERE c='posts' AND id=?2").bind(fixed(`האנטר בדק. ${say}. הפוסט כבר מתוזמן בוואטסאפ עם הטקסט הישן`), p.id).run();
    return 'הפוסט כבר מתוזמן, אז הטקסט לא השתנה. אולג קיבל סימון';
  }
  const ch = ['u', 'ils', 'cp', 'scp'].some(k => f[k] !== undefined), text = ch ? L.length === N.length && reline(old, i, f, K) || '' : old, warn = [];
  if (o.gone === true) warn.push(say); else if (ch && !text) warn.push(`האנטר בדק. ${say}. את הטקסט צריך לעדכן ידנית`);
  else if (ch) {
    if (price && a && b > a * 1.15) warn.push(`${name}המחיר עלה מ-${m(a)} ל-${m(b)}. להחליט אם עדיין שווה`);
    if (price && N.length > 1) warn.push(`${name}המחיר בטקסט עודכן. לבדוק שהמחיר בכרטיס תואם`);
    if (f.cp === '' && /אחרי (?:ה|שני ה)?קופון/.test(text) || f.scp === '' && /את קופון החנות/.test(text)) warn.push(`${name}קופון ירד, והטקסט עוד מזכיר אותו`);
  }
  const t2 = text || old, k = hcK(t2), M = lines(t2), c = p.hc?.k === hcK(old) && now - p.hc.at < FRESH ? { ...p.hc.c } : {};
  c[d.n] = { p: o.gone === true ? 0 : b, cp: (String(o.cp !== undefined || !at ? d.cp || '' : at.cp).match(/^[A-Za-z0-9_-]+/) || [''])[0], ...(o.gone === true && { gone: true }) };
  const X = N.map((n, j) => ({ n, K: all.find(z => z.n === n)?.s === 'ksp', p: M.length === N.length ? M[j].p : 0, cp: M.length === N.length ? M[j].cp : '' })), W = X.filter(x => c[x.n]).map(x => [x, verdict(x, c[x.n])]).filter(v => v[1]), miss = X.filter(x => !c[x.n]).map(x => x.n);
  const hc = { at: now, k, bad: W.length > 0, ...(miss.length && { miss }), msg: W.map(([x, v]) => (N.length > 1 ? 'דיל ' + x.n + ': ' : '') + v).join('. '), c, ...(text && text !== old && { upd: say }) };
  const add = { hc, ...(warn.length && { fix: fixed(warn.join('. ')) }), ...(text && text !== old && { text, pe: { text: old, fix: p.fix || null, d: { [d.n]: Object.fromEntries(['u', 'ils', 'cp', 'scp'].map(k => [k, was[k] ?? ''])) } } }) };
  // hc נכתב מחדש כולו ולא ממוזג, כדי שלא יישארו בו שדות מבדיקה קודמת
  const r = await db.prepare(`UPDATE docs SET data=json_patch(json_remove(data,'$.hc'${add.pe ? ",'$.pe'" : ''}),?1) WHERE c='posts' AND id=?2 AND json_extract(data,'$.st') IN ('ready','box') AND json_extract(data,'$.sch') IS NULL AND json_extract(data,'$.text')=?3`).bind(JSON.stringify(add), p.id, old).run();
  if (!r.meta.changes) return 'הדיל עודכן, אבל הפוסט השתנה תוך כדי. לשלוח שוב';
  Object.assign(p, add); return text && text !== old ? 'עודכן גם בטקסט הפוסט' + (warn.length ? '. אולג קיבל סימון: ' + warn.join('. ') : '') : warn.length ? 'אולג קיבל סימון: ' + warn.join('. ') : 'נרשם שנבדק';
}

// מצב הדיל כמו שאולג רואה אותו, כולל הפוסט שלו
const hm = t => isoDay(t) + ' ' + clock(t);
function state(d, posts) {
  if (d.st === 'sent') return 'פורסם' + (d.sent ? ' ' + d.sent : '');
  if (d.st === 'off') return 'הוסר';
  const p = posts.filter(p => ['ready', 'box'].includes(p.st) && (p.n || []).map(Number).includes(d.n)).sort((a, b) => (b.sch || 0) - (a.sch || 0))[0];
  return p ? p.st === 'box' ? 'בתיבת האוצר' : p.sch ? 'מתוזמן ל-' + hm(p.sch) : 'פוסט מוכן' : d.st === 'hold' ? 'בצד' : 'חדש';
}
const view = (d, all, posts, full) => ({ n: d.n, daily: d.n - Math.min(...all.filter(x => x.day === d.day).map(x => x.n)) + 1, t: d.t, u: d.u, ...(d.s === 'ksp' && { nis: d.ils }), s: d.s, day: d.day, link: d.link || '', status: state(d, posts), cp: d.cp || '', scp: d.scp || '', src: d.src || '', item: d.item || (asin(d.my) ? 'https://www.amazon.com/dp/' + asin(d.my) : ''), ...(d.ck?.at && { checked: hm(d.ck.at) }), ...(d.ck?.gone && { gone: true }), ...(d.dr && { delAsked: d.dr.why || true }), ...(full && { h: d.h, ils: d.ils, img: d.img || '', more: d.more || '', why: d.why || '', ship: d.ship || '', free: !!d.free, fit: d.fit, by: d.by || '', ...(x => x && { inPost: x })(d.st === 'sent' ? null : inPost(posts.find(p => ['ready', 'box'].includes(p.st) && (p.n || []).map(Number).includes(d.n)), d.n)) }) });
// לוח הפרסום ושורת השיתוף (🪎), לקריאה בלבד. אותו חישוב כמו since ו-shOn בסטודיו
const hasS = t => /DealHuntersIL\.com\/join\b/i.test(t || '');
function board(all, posts, slots, now) {
  const info = p => { const L = (p.n || []).map(n => all.find(d => d.n === Number(n))).filter(Boolean); return { post: p.id, n: (p.n || []).map(Number), t: L.map(d => d.t).join(' + ') }; };
  const L = posts.filter(p => p.st === 'sent' || p.st === 'ready' && p.sch).sort((a, b) => (b.sa || b.sch || 0) - (a.sa || a.sch || 0) || String(b.at).localeCompare(String(a.at)));
  const i = L.findIndex(p => hasS(p.text) || p.st === 'ready' && p.sh === 1), since = i < 0 ? L.length : i;
  const R = posts.filter(p => p.st === 'ready' && !(p.n || []).some(n => all.find(d => d.n === Number(n))?.s === 'amz'));
  return {
    now: hm(now), slots,
    scheduled: R.filter(p => p.sch).sort((a, b) => a.sch - b.sch).map(p => ({ ...info(p), at: hm(p.sch), share: p.sh === 1 })),
    ready: R.filter(p => !p.sch).sort((a, b) => (a.ord ?? 1e9) - (b.ord ?? 1e9) || String(b.at).localeCompare(String(a.at))).map(p => ({ ...info(p), share: p.sh === 1 || p.sh !== 0 && (since >= 4 || hasS(p.text)) })),
    sent: posts.filter(p => p.st === 'sent' && p.sa > now - 7 * 864e5).sort((a, b) => b.sa - a.sa).map(p => ({ ...info(p), at: hm(p.sa), share: hasS(p.text) })),
    share: { since, next: since >= 4, line: '🪎 לשיתוף הקבוצה עם חברים\nhttps://DealHuntersIL.com/join', note: 'השורה נוספת לבד בכל דיל חמישי, בזמן השליחה. לא כותבים אותה בפוסט' }
  };
}

export async function onRequest({ request: rq, env }) {
  const url = new URL(rq.url), db = env.DB, now = Date.now();
  const me = !!db && await hunterAuth(rq, db, now);
  if (rq.method === 'GET' || rq.method === 'HEAD') return me && !url.searchParams.has('json') ? new Response(hunterPage(SRC), { headers: { 'Content-Type': 'text/html; charset=utf-8', ...SEC } }) : html();
  if (rq.method !== 'POST' || !db) return json({ error: 'הבקשה נדחתה' }, 405);
  const or = rq.headers.get('Origin'); if (or ? or !== url.origin : me) return json({ error: 'הבקשה נדחתה' }, 403);
  if (Number(rq.headers.get('Content-Length') || 0) > 60000) return json({ error: 'יותר מדי טקסט בבת אחת' }, 413);
  const who = 'h' + (await sha('ip' + (rq.headers.get('CF-Connecting-IP') || ''))).slice(0, 19);
  await db.prepare('DELETE FROM tries WHERE at<?').bind(now - 15 * 60000).run();
  if (!me && (await db.prepare('SELECT COUNT(*) m FROM tries WHERE who=?').bind(who).first()).m >= 10) return json({ error: 'יותר מדי ניסיונות עם קוד שגוי. אפשר לנסות שוב בעוד רבע שעה.' }, 429);
  const b = await rq.json().catch(() => null); if (!b || typeof b !== 'object') return json({ error: 'הטקסט לא תקין' }, 400);
  const saved = me ? '' : (await db.prepare("SELECT v FROM cfg WHERE k='hunter'").first())?.v || '';
  if (!me && (!saved || !same(await sha(String(b.key || '').trim()), saved))) { await db.prepare('INSERT INTO tries VALUES(?,?)').bind(who, now).run(); return json({ error: 'הקוד לא נכון. צריך לבקש מאולג קוד חדש.' }, 401); }

  const all = (await db.prepare("SELECT data FROM docs WHERE c='deals'").all()).results.map(x => JSON.parse(x.data));
  const bump = db.prepare("UPDATE cfg SET v=CAST(CAST(v AS INTEGER)+1 AS TEXT) WHERE k='rev'");
  if (b.do === 'logout') { const t = hunterToken(rq); if (t) await db.prepare('DELETE FROM hsess WHERE h=?').bind(await sha(t)).run(); return new Response('{"ok":true}', { headers: { 'Content-Type': 'application/json; charset=utf-8', ...SEC, 'Set-Cookie': `${HCOOKIE}=; Path=/studio; Max-Age=0; HttpOnly; Secure; SameSite=Lax` } }); }
  const posts = ['list', 'get', 'find', 'board', 'edit', 'add', 'check'].includes(b.do) ? (await db.prepare("SELECT id,data FROM docs WHERE c='posts'").all()).results.map(r => ({ id: r.id, ...JSON.parse(r.data) })) : [];
  const conf = JSON.parse((await db.prepare("SELECT data FROM docs WHERE c='meta' AND id='settings'").first())?.data || '{}');
  if (b.do === 'board') return json(board(all, posts, Array.isArray(conf.slots) ? conf.slots : [], now));
  if (b.do === 'get') { const d = all.find(x => x.n === Number(b.n)); return d ? json({ deal: view(d, all, posts, true) }) : json({ error: 'אין דיל כזה' }, 404); }
  // התמונה עצמה, כי הכתובת /studio/i/ דורשת כניסה לסטודיו
  if (b.do === 'img') {
    const m = String(all.find(x => x.n === Number(b.n))?.img || '').match(/^\/studio\/i\/([0-9a-f]{24})$/), r = m && await db.prepare('SELECT type,b FROM imgs WHERE id=?').bind(m[1]).first();
    return r ? new Response(new Uint8Array(r.b), { headers: { ...SEC, 'Content-Type': r.type } }) : json({ error: 'אין תמונה שמורה לדיל הזה' }, 404);
  }
  // האם המוצר כבר בלוח, לפי מזהה המוצר ובלי הגבלת זמן
  if (b.do === 'find') {
    const v = String(b.item || b.asin || '').trim(), k = ksp(v);
    const key = k ? 'ksp' + k : /^\d{8,20}$/.test(v) ? v : /^[A-Z0-9]{10}$/i.test(v) ? v.toUpperCase() : asin(v) || (v.match(/\/item\/(?:[^/?#]+\/)?(\d{8,})/) || [])[1];
    if (!key) return json({ error: 'שולחים item: כתובת דף המוצר או המספר שלו. באמזון asin' }, 400);
    return json({ key, found: all.filter(d => ids(d).includes(key)).sort((x, y) => y.n - x.n).map(d => view(d, all, posts)) });
  }
  if (['edit', 'del', 'undel'].includes(b.do)) {
    if (!me && !(await db.prepare("SELECT 1 x FROM cfg WHERE k='hpw'").first())) return json({ error: 'אולג עוד לא הפעיל להאנטר כניסה ועריכה. מפעילים בסטודיו, בכפתור "קוד להאנטר"' }, 403);
    const L = b.do === 'edit' && Array.isArray(b.edits) ? b.edits : [b], out = [], rate = Number(conf.rate) || 3.3;
    if (!L.length || L.length > 15) return json({ error: 'שולחים ב-edits בין עדכון אחד ל-15' }, 400);
    for (const o of L) {
      const n = Number(o?.n), d = all.find(x => x.n === n), bad = e => out.push({ n: o?.n, ok: false, error: e });
      if (!d) { bad('אין דיל כזה'); continue; }
      const was = { ...d }, pub = d.st === 'sent';
      if (d.st === 'off' || pub && b.do !== 'edit') { bad(pub ? 'הדיל כבר פורסם, אי אפשר למחוק אותו' : 'הדיל הוסר מהלוח'); continue; }
      if (pub && o.src !== undefined) { bad('בדיל שפורסם מעדכנים רק מחיר, קופונים ו-gone'); continue; }
      let f = {}, note = '';
      if (b.do === 'del') { const why = str(o.why, 200); if (why.length < 3) { bad('חסר why: למה למחוק'); continue; } f = { dr: { at: now, why } }; note = 'נרשמה בקשה. הדיל נשאר בלוח עד שאולג מאשר'; }
      else if (b.do === 'undel') { if (!d.dr) { bad('אין בקשת מחיקה לדיל הזה'); continue; } f = { dr: null }; note = 'בקשת המחיקה בוטלה'; }
      else {
        const K = d.s === 'ksp', pr = K ? 'nis' : 'u';
        if (K ? o.u !== undefined && o.nis === undefined : o.nis !== undefined) { bad(K ? 'ב-KSP המחיר הוא nis, בשקלים' : 'בחנות הזאת המחיר הוא u, בדולרים'); continue; }
        if (o[pr] !== undefined) { const v = typeof o[pr] === 'number' || typeof o[pr] === 'string' && o[pr].trim() ? Number(o[pr]) : NaN; if (!(v >= (K ? 1 : .2) && v <= (K ? 20000 : 9000))) { bad('המחיר לא תקין. כותבים רק מספר'); continue; } if (K) { f.ils = Math.round(v); f.u = Math.round(v / rate * 100) / 100; } else { f.u = Math.round(v * 100) / 100; f.ils = Math.round(v * rate); } if (f[K ? 'ils' : 'u'] === d[K ? 'ils' : 'u']) { delete f.u; delete f.ils; } }
        if (['cp', 'scp', 'src'].some(k => o[k] !== undefined && typeof o[k] !== 'string')) { bad('קופון ומקור הם טקסט. כדי למחוק קופון שולחים ""'); continue; }
        for (const k of ['cp', 'scp']) if (o[k] !== undefined && str(o[k], 60) !== (d[k] || '')) f[k] = str(o[k], 60);
        if (o.src !== undefined && str(o.src, 30) !== d.src) { if (!SRC.includes(str(o.src, 30))) { bad('קבוצת מקור (src) חייבת להיות אחת מאלה: ' + SRC.join(', ')); continue; } f.src = str(o.src, 30); }
        if (['cp', 'scp'].some(k => f[k] && /[\u0590-\u05ff]/.test(f[k].replace(/ ואז /g, '')))) { bad('בקופון כותבים רק קוד, או שני קודים: A ואז B'); continue; }
        const same = !Object.keys(f).length; if (same && o.same !== true && o.gone !== true && !(!pub && ['u', 'nis', 'cp', 'scp'].some(k => o[k] !== undefined))) { out.push({ n, ok: true, note: 'בלי שינוי. אם בדקת והכול נכון, לשלוח same: true' }); continue; }
        // הערכים הקודמים נשמרים, כדי שאפשר יהיה לחזור
        if (!same) f.ed = [...(Array.isArray(d.ed) ? d.ed : []), { at: now, by: 'hunter', ...Object.fromEntries(Object.keys(f).map(k => [k, d[k] ?? ''])) }].slice(-10);
        if (!same && Object.keys(f).every(k => k === 'src' || k === 'ed')) note = 'עודכן'; else { f.ck = { at: now, gone: o.gone === true ? true : null }; note = same ? 'נרשם שנבדק' : 'עודכן'; }
      }
      const r = await db.prepare("UPDATE docs SET data=json_patch(data,?1) WHERE c='deals' AND id=?2 AND json_extract(data,'$.st')=?3").bind(JSON.stringify(f), String(n), d.st).run();
      if (!r.meta.changes) { bad('הדיל השתנה תוך כדי. לקחת אותו שוב עם get'); continue; }
      Object.assign(d, f); if (f.dr === null) delete d.dr;
      if (b.do === 'edit' && f.ck) { if (pub) note += '. הפוסט שיצא והדף באתר לא השתנו'; else for (const p of posts.filter(p => ['ready', 'box'].includes(p.st) && (p.n || []).map(Number).includes(n))) note = await toPost(db, p, d, was, o, all, now); }
      out.push({ n, ok: true, note, u: d.u, ils: d.ils, cp: d.cp || '', scp: d.scp || '' });
    }
    if (out.some(x => x.ok)) await bump.run();
    return json({ saved: out.filter(x => x.ok).length, results: out });
  }
  if (b.do === 'list') {
    const from = isoDay(now - Math.min(60, Math.max(1, Math.round(Number(b.days)) || 7)) * 864e5), scan = await db.prepare("SELECT MAX(t) t FROM (SELECT json_extract(data,'$.at') t FROM docs WHERE c='meta' AND id='scan' UNION ALL SELECT json_extract(data,'$.end') FROM docs WHERE c='reqs' AND json_extract(data,'$.kind')='scan' AND json_extract(data,'$.st')='done')").first();
    return json({ lastScan: scan?.t ? isoDay(scan.t) + ' ' + clock(scan.t) : 'לא ידוע', deals: all.filter(d => d.day >= from).sort((x, y) => y.n - x.n).map(d => view(d, all, posts, b.full === true)) });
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
  // פוסטים שמוכנים לשליחה: האנטר בודק מחיר, קופון ומלאי, וקלוד מתקן רק מה שהשתנה (אולג ביקש, 27.12.2026)
  if (b.do === 'posts') return json({ posts: (await ready(db, all)).map(p => ({ post: p.id, checked: p.hc?.k === p.k && p.hc.at ? isoDay(p.hc.at) + ' ' + clock(p.hc.at) : '', deals: p.D.map(x => ({ n: x.n, t: x.d.t, s: x.d.s, page: x.d.item || x.d.link || '', [x.K ? 'nis' : 'u']: x.p, cp: x.cp })), text: p.text })) });
  if (b.do === 'report') {
    const L = Array.isArray(b.checks) ? b.checks : b.checks ? [b.checks] : [], P = await ready(db, all), out = [], H = {};
    if (!L.length || L.length > 30) return json({ error: 'שולחים ב-checks בין בדיקה אחת ל-30' }, 400);
    for (const o of L) {
      const n = Number(o?.n), p = P.find(x => x.id === o?.post), x = p?.D.find(y => y.n === n), bad = e => out.push({ post: str(o?.post, 40), n: o?.n, ok: false, error: e });
      if (!p) { bad('הפוסט לא נמצא, או שהוא כבר לא מחכה לשליחה. לקחת את הרשימה שוב עם posts'); continue; }
      if (!x) { bad('הדיל הזה לא בפוסט'); continue; }
      const gone = o.gone === true, v = Number(o[x.K ? 'nis' : 'u']);
      if (!gone && !(v >= (x.K ? 1 : .2) && v <= 20000)) { bad(x.K ? 'חסר nis, המחיר בשקלים, רק מספר' : 'חסר u, המחיר הסופי בדולרים אחרי הקופון, רק מספר'); continue; }
      if (!gone && typeof o.cp !== 'string') { bad('חסר cp: הקוד שמוצג בדף, או ריק ("") אם אין'); continue; }
      const c = { p: gone ? 0 : Math.round(v * 100) / 100, cp: gone ? '' : (o.cp.trim().match(/^[A-Za-z0-9_-]{1,30}$/) || [''])[0], ...(gone && { gone: true }), ...(Number(o.left) > 0 && { left: Math.round(Number(o.left)) }), ...(str(o.note, 1) && { note: str(o.note, 140) }) };
      if (!gone && o.cp.trim() && !c.cp) { bad('cp הוא רק הקוד עצמו, למשל ILRD1'); continue; }
      const h = H[p.id] ||= { p, c: p.hc?.k === p.k && now - p.hc.at < FRESH ? { ...p.hc.c } : {} }; h.c[n] = c;
      out.push({ post: p.id, n, ok: true, note: verdict(x, c) || 'בלי שינוי' });
    }
    for (const { p, c } of Object.values(H)) {
      const V = p.D.filter(x => c[x.n]).map(x => [x, verdict(x, c[x.n])]), W = V.filter(v => v[1]), miss = p.D.filter(x => !c[x.n]).map(x => x.n);
      const hc = { at: now, k: p.k, bad: W.length > 0, ...(miss.length && { miss }), msg: W.map(([x, t]) => (p.D.length > 1 ? 'דיל ' + x.n + ': ' : '') + t).join('. '), c };
      const r = await db.prepare("UPDATE docs SET data=json_set(data,'$.hc',json(?1)) WHERE c='posts' AND id=?2 AND json_extract(data,'$.st')='ready' AND json_extract(data,'$.sch') IS NULL AND json_extract(data,'$.text')=?3").bind(JSON.stringify(hc), p.id, p.text).run();
      if (!r.meta.changes) out.filter(x => x.post === p.id && x.ok).forEach(x => { x.ok = false; delete x.note; x.error = 'הפוסט השתנה תוך כדי. לקחת את הרשימה שוב עם posts'; });
    }
    if (out.some(x => x.ok)) await bump.run();
    return json({ saved: out.filter(x => x.ok).length, results: out });
  }
  const dry = b.do === 'check'; // ניסיון: אותן בדיקות, בלי לשמור
  if (!dry && b.do !== 'add') return json({ error: 'פעולה לא מוכרת. אפשר list, get, img, find, board, check, add, edit, del, undel, done, rate, members, posts או report' }, 400);
  const L = Array.isArray(b.deals) ? b.deals : b.deals ? [b.deals] : [];
  if (!L.length || L.length > 15) return json({ error: 'שולחים בין דיל אחד ל-15 דילים בפעם' }, 400);
  let left = DAILY - all.filter(d => d.by === 'hunter' && d.added > now - 864e5).length;
  const rate = Number(JSON.parse((await db.prepare("SELECT data FROM docs WHERE c='meta' AND id='settings'").first())?.data || '{}').rate) || 3.3;
  // כפילות נבדקת לפי מזהה המוצר מול כל הלוח. מוצר ישן מ-14 יום יכול לחזור עם הסבר ב-back, וחדש מזה רק במחיר נמוך יותר
  const pool = [...all].sort((x, y) => y.n - x.n), young = isoDay(now - 14 * 864e5), out = []; let fixed = false;
  for (const o of L) {
    const { d, error } = check(o, now, rate), name = str(o?.t, 60);
    if (error) { out.push({ t: name, ok: false, error }); continue; }
    if (left <= 0) { out.push({ t: name, ok: false, error: 'הגענו למגבלה היומית. לכתוב לאולג' }); continue; }
    const k = ids(d), old = pool.find(x => ids(x).some(i => k.includes(i))), again = old && d.back && (d.u < old.u || old.day < young);
    // דיל שהאנטר הכניס וחסר בו זיהוי או תמונה: שליחה חוזרת משלימה רק את מה שריק
    if (old?.n && old.by === 'hunter' && old.st !== 'sent' && old.s === d.s && !again) {
      const f = {}; if (d.s === 'amz' && !old.my && d.my) f.my = d.my; if (d.s === 'ali' && !old.item && d.item) f.item = d.item;
      if (!old.img && link(o.img)) { if (dry) f.img = 'x'; else { const im = await picture(db, o.img); if (im) f.img = im; } }
      const done = [];
      for (const [x, v] of Object.entries(f)) if (dry || (await db.prepare(`UPDATE docs SET data=json_set(data,'$.${x}',?1) WHERE c='deals' AND id=?2 AND COALESCE(json_extract(data,'$.${x}'),'')='' AND json_extract(data,'$.st')<>'sent'`).bind(v, String(old.n)).run()).meta.changes) { done.push({ my: 'מספר המוצר', item: 'דף המוצר', img: 'התמונה' }[x]); if (!dry) old[x] = v; }
      if (done.length) { fixed = fixed || !dry; out.push({ t: name, ok: true, n: old.n, done: true, note: (dry ? 'תקין, לא נשמר. יושלם: ' : 'הושלם: ') + done.join(', ') }); continue; }
    }
    if (old && !again) { out.push({ t: name, ok: false, error: `כבר בלוח, דיל ${old.n} ב-${old.s === 'ksp' ? old.ils + ' ₪' : old.u + '$'} (${old.n ? state(old, posts) : 'ברשימה הזאת'}). ${old.n && !['sent', 'off'].includes(old.st) ? `לשינוי מחיר או קופון: edit עם n ${old.n}. ` : ''}מוסיפים שוב רק ${old.day < young ? '' : 'אם המחיר ירד, '}עם הסבר בשדה back` }); continue; }
    if (dry) { pool.unshift({ ...d, n: 0 }); out.push({ t: name, ok: true, note: ['תקין, לא נשמר', lacks(d)].filter(Boolean).join('. ') }); continue; }
    d.img = await picture(db, o.img);
    // המספר נקבע כאן, באותה פעולה, כדי ששני דילים לא יקבלו אותו מספר
    const r = await db.prepare("INSERT INTO docs SELECT 'deals',CAST(n AS TEXT),json_set(?1,'$.n',n) FROM (SELECT COALESCE(MAX(CAST(id AS INTEGER)),0)+1 n FROM docs WHERE c='deals') RETURNING id").bind(JSON.stringify(d)).first();
    d.n = Number(r.id); pool.unshift(d); left--;
    const miss = [!d.img && 'התמונה לא נשמרה', lacks(d)].filter(Boolean).join('. ');
    out.push({ t: name, ok: true, n: d.n, ...(miss ? { note: miss } : {}) });
  }
  if (!dry && out.some(x => x.ok)) await bump.run();
  return json({ added: dry ? 0 : out.filter(x => x.ok && !x.done).length, results: out });
}

const SAMPLE = [{ t: 'משענת רגליים לשולחן HUANUO מבמבוק', u: 23.19, s: 'amz', src: 'דילז', day: '2026-12-24', h: '08:57', link: 'https://dlz.co.il/...', asin: 'B0HGLDZZW2', item: '', cp: '65R1EPCH', scp: '', ship: 'חינם בסל מעל 49$', free: false, fit: 'm', rec: true, why: 'שימושי למי שעובד מהבית', more: 'גובה 8 עד 17.5 ס״מ, דורש הרכבה', img: 'https://.../product.jpg', back: '' }];
const html = () => new Response(`<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>הכנסת דילים לסטודיו</title><link rel="icon" href="data:,"><style>*{box-sizing:border-box}body{margin:0;padding:24px 16px;background:#0c0a07;color:#f8f3e8;font:17px/1.55 system-ui,sans-serif}main{max-width:760px;margin:auto;display:grid;gap:16px}h1{margin:0;color:#ffd766;font-size:27px}h2{margin:8px 0 0;font-size:20px}p,ul{margin:0}label{display:grid;gap:6px;font-weight:700}input,textarea{font:inherit;font-size:16px;padding:12px;border-radius:12px;border:1px solid #57462a;background:#17130d;color:#fff;width:100%}textarea,pre{direction:ltr;text-align:left;font-family:ui-monospace,monospace;font-size:14px}pre{margin:0;padding:12px;border-radius:12px;background:#17130d;white-space:pre-wrap;overflow-wrap:anywhere}.r{display:flex;flex-wrap:wrap;gap:10px}button{font:inherit;font-weight:800;min-height:48px;padding:0 18px;border:1px solid #8d6d1e;border-radius:12px;background:#241b0e;color:#fff;cursor:pointer}.g{background:#f2b51d;color:#1b1204}button:disabled{opacity:.5}:focus-visible{outline:3px solid #fff;outline-offset:2px}code{direction:ltr;unicode-bidi:isolate;color:#ffd766}</style></head><body><main>
<h1>הכנסת דילים לסטודיו</h1><p>הדף של האנטר. דורש קוד מאולג.</p>
<label>קוד<input id="key" dir="ltr" autocomplete="off" spellcheck="false"></label>
<label>דילים, כרשימת JSON<textarea id="deals" rows="14" spellcheck="false"></textarea></label>
<div class="r"><button id="list">1. מה כבר בלוח</button><button id="check">ניסיון בלי לשמור</button><button id="add" class="g">2. הוספת הדילים</button><button id="done">3. הסריקה הסתיימה</button></div>
<label>שער הדולר היום, כמה שקלים שווה דולר אחד<input id="rt" dir="ltr" inputmode="decimal" autocomplete="off" placeholder="3.31"></label>
<div class="r"><button id="rate">עדכון שער הדולר</button></div>
<div class="r"><label>כמה חברים בקבוצה<input id="mn" inputmode="numeric" autocomplete="off"></label><label>הצטרפו אתמול<input id="mi" inputmode="numeric" autocomplete="off"></label><label>עזבו אתמול<input id="mo" inputmode="numeric" autocomplete="off"></label></div>
<div class="r"><button id="members">עדכון מספרי הקבוצה</button></div>
<h2>בדיקת פוסטים מוכנים</h2><p>כשאולג כותב "בדוק פוסטים". לוקחים את הרשימה, פותחים כל <code>page</code>, ומדווחים מה כתוב שם עכשיו.</p>
<div class="r"><button id="posts">א. הפוסטים לבדיקה</button></div>
<label>תוצאות, כרשימת JSON<textarea id="checks" rows="7" spellcheck="false" placeholder='[{"post":"p155-v9kd","n":155,"u":23.05,"cp":"","left":10,"gone":false,"note":""}]'></textarea></label>
<div class="r"><button id="report" class="g">ב. שליחת התוצאות</button></div>
<ul><li><code>post</code> ו-<code>n</code> מהרשימה, שורה לכל מוצר</li><li><code>u</code> המחיר הסופי בדולרים אחרי הקופון, לדגם שכתוב בפוסט. ב-KSP <code>nis</code> בשקלים</li><li><code>cp</code> הקוד שמוצג בדף המוצר, או ריק. חובה לכתוב גם כשאין</li><li><code>gone</code> true אם המוצר ירד או שהדגם אזל. אז לא צריך מחיר</li><li><code>left</code> כמה נשארו, אם כתוב. <code>note</code> הערה קצרה, רק אם צריך</li></ul>
<h2>צפייה, עדכון ובקשת מחיקה</h2><p>בקשת JSON אחת, בלי הקוד. למשל <code>{"do":"edit","n":299,"u":28.5,"cp":"ILNY03","scp":"STORE2"}</code></p>
<label>בקשה<textarea id="raw" rows="3" spellcheck="false" placeholder='{"do":"get","n":299}'></textarea></label><div class="r"><button id="send">שליחת הבקשה</button></div>
<ul><li><code>get</code> עם <code>n</code>: כל הפרטים של דיל, כולל <code>img</code>, <code>more</code>, <code>cp</code>, <code>scp</code> ו-<code>status</code>. <code>img</code> עם <code>n</code>: קובץ התמונה עצמו, ב-POST ישיר</li><li><code>list</code> עם <code>days</code> עד 60, ו-<code>full</code> true לכל הפרטים</li><li><code>find</code> עם <code>item</code> או <code>asin</code>: האם המוצר כבר בלוח, מכל הזמנים</li><li><code>edit</code>: מחיר, קופון, קופון חנות או מקור על דיל קיים. שולחים רק מה שמשתנה, ו-<code>edits</code> לכמה ביחד. עובד גם על דיל עם פוסט מוכן לשליחה, ואז שורות המחיר והקופון בפוסט מתעדכנות לבד, וגם על דיל שכבר פורסם, ואז רק הדיל מתעדכן. המחיר הוא הסופי, אחרי הקופון, לדגם שבפוסט. שני קופונים כותבים <code>A ואז B</code></li><li>בדקת והכול נכון: <code>{"do":"edit","n":299,"same":true}</code>. המוצר או הדגם אזל: <code>"gone":true</code></li><li><code>del</code> עם <code>n</code> ו-<code>why</code>: בקשה בלבד, אולג מאשר. <code>undel</code> מבטל אותה</li><li><code>board</code>: לוח הפרסום ושורת השיתוף</li></ul>
<h2>תשובה</h2><pre id="out" role="status">עוד לא נשלח כלום</pre>
<h2>דוגמה</h2><pre>${JSON.stringify(SAMPLE, null, 1).replace(/</g, '&lt;')}</pre>
<h2>השדות</h2><ul>
<li><code>t</code> שם המוצר, <code>u</code> מחיר סופי בדולרים, רק מספר</li>
<li><code>s</code> חנות: <code>ali</code>, <code>amz</code> או <code>ksp</code></li>
<li>ב-KSP: <code>nis</code> מחיר בשקלים, רק מספר, במקום <code>u</code>. <code>item</code> כתובת דף המוצר, חובה. <code>src</code> הוא KSP. לינק השותפים של אולג נוסף לבד. ב-<code>ship</code> עלות משלוח ואיסוף, וב-<code>more</code> מק"ט, צבעים והשוואת מחיר בזאפ</li>
<li><code>src</code> המקור האמיתי של הדיל: ${SRC.join(', ')}. לא כותבים קבוצה שהדיל לא הגיע ממנה</li>
<li><code>day</code> ו-<code>h</code> מתי הדיל פורסם, שעון ישראל</li>
<li><code>link</code> קישור לדיל המקורי</li>
<li><code>asin</code> באמזון, חובה להשלים: 10 התווים שאחרי <code>/dp/</code> בכתובת דף המוצר. פותחים את לינק הקנייה כדי להגיע אליה</li>
<li><code>item</code> בעלי אקספרס, חובה להשלים: כתובת דף המוצר, עם <code>/item/</code> ומספר. לא לינק שותפים</li>
<li>חזרה הערה שחסר משהו? שולחים שוב את אותו דיל עם מה שחסר, והוא מתעדכן בלי להיכנס פעמיים</li>
<li><code>fit</code> התאמה לקהל: <code>h</code> גבוהה, <code>m</code> בינונית, <code>l</code> נמוכה. <code>rec</code> מומלץ</li>
<li><code>cp</code> קופון, <code>scp</code> קופון חנות, <code>ship</code> תנאי משלוח, <code>why</code> למה זה שווה, <code>more</code> עוד פרטים</li>
<li><code>free</code> רק אם כתוב במפורש שהמשלוח לישראל חינם על המוצר הזה</li>
<li><code>img</code> קישור ישיר לתמונת המוצר, <code>back</code> רק לדיל שחוזר במחיר נמוך יותר</li></ul>
</main><script>const $=i=>document.getElementById(i),B=[...document.querySelectorAll('button')];
B.forEach(b=>b.onclick=async()=>{let o={do:b.id,key:$('key').value.trim()};if(b.id=='send')try{o={...JSON.parse($('raw').value),key:o.key}}catch(x){return $('out').textContent='ה-JSON לא תקין: '+x.message}if(b.id=='rate')o.rate=$('rt').value.trim();if(b.id=='members')Object.assign(o,{n:$('mn').value.trim(),in:$('mi').value.trim(),out:$('mo').value.trim()});if(b.id=='report')try{o.checks=JSON.parse($('checks').value)}catch(x){return $('out').textContent='ה-JSON לא תקין: '+x.message}if(b.id=='add'||b.id=='check')try{o.deals=JSON.parse($('deals').value)}catch(x){return $('out').textContent='ה-JSON לא תקין: '+x.message}
B.forEach(x=>x.disabled=true);$('out').textContent='שולח';try{const r=await fetch('/studio/hunter',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(o)});if(/^image/.test(r.headers.get('Content-Type'))){const im=new Image();im.src=URL.createObjectURL(await r.blob());im.alt='תמונת הדיל';im.style.maxWidth='100%';$('out').replaceChildren(im)}else $('out').textContent=JSON.stringify(await r.json(),null,1)}catch(x){$('out').textContent='אין חיבור. לפני ששולחים שוב, לבדוק עם כפתור 1 מה כבר נכנס'}B.forEach(x=>x.disabled=false)})</script></body></html>`, { headers: { 'Content-Type': 'text/html; charset=utf-8', ...SEC } });
