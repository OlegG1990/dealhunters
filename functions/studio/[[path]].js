// סטודיו הדילים: כניסה בסיסמה, שמירה ב-D1 (binding: DB). כל מה שתחת /studio עובר כאן.
import { keys, okEp, sendAll, sweep } from '../push-lib.js';
import { HCOOKIE, hunterAuth } from './hunter.js';
import { LOG, dayOf, meCookie, settle } from '../hits-lib.js';
const COOKIE = '__Secure-dhstudio', DAYS = 180, COLS = new Set(['deals', 'posts', 'meta', 'reqs']);
const enc = new TextEncoder();
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const sha = async s => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
const rnd = n => hex(crypto.getRandomValues(new Uint8Array(n)));
const same = (a, b) => { if (a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; };
async function derive(pw, salt) {
  const k = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: 100000 }, k, 256));
}
const SEC = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow', 'X-Frame-Options': 'DENY', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' };
const json = (o, status = 200, h = {}) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...SEC, ...h } });
let ready = false;
async function init(db) {
  if (ready) return;
  await db.batch([
    'CREATE TABLE IF NOT EXISTS docs(c TEXT NOT NULL,id TEXT NOT NULL,data TEXT NOT NULL,PRIMARY KEY(c,id))',
    'CREATE TABLE IF NOT EXISTS cfg(k TEXT PRIMARY KEY,v TEXT NOT NULL)',
    'CREATE TABLE IF NOT EXISTS sess(h TEXT PRIMARY KEY,exp INTEGER NOT NULL)',
    'CREATE TABLE IF NOT EXISTS hsess(h TEXT PRIMARY KEY,exp INTEGER NOT NULL)', // כניסות של האנטר, בנפרד מאלה של אולג
    'CREATE TABLE IF NOT EXISTS tries(who TEXT NOT NULL,at INTEGER NOT NULL)',
    'CREATE TABLE IF NOT EXISTS imgs(id TEXT PRIMARY KEY,type TEXT NOT NULL,b BLOB NOT NULL)',
    'CREATE TABLE IF NOT EXISTS hits(slug TEXT NOT NULL,day TEXT NOT NULL,n INTEGER NOT NULL,PRIMARY KEY(slug,day))',
    LOG,
    'CREATE TABLE IF NOT EXISTS joins(src TEXT NOT NULL,day TEXT NOT NULL,n INTEGER NOT NULL,PRIMARY KEY(src,day))',
    // שעת הסיום של בקשה נרשמת לבד, גם כשהכתיבה מגיעה ישר למסד
    "CREATE TRIGGER IF NOT EXISTS reqs_end AFTER UPDATE ON docs WHEN NEW.c='reqs' AND json_extract(NEW.data,'$.st') IN ('done','failed') AND json_extract(NEW.data,'$.end') IS NULL BEGIN UPDATE docs SET data=json_set(data,'$.end',CAST(strftime('%s','now') AS INTEGER)*1000) WHERE c=NEW.c AND id=NEW.id; END",
    "INSERT OR IGNORE INTO cfg VALUES('rev','1')"
  ].map(q => db.prepare(q)));
  ready = true;
}
const cfg = async (db, k) => (await db.prepare('SELECT v FROM cfg WHERE k=?').bind(k).first())?.v;
const bump = db => db.prepare("UPDATE cfg SET v=CAST(CAST(v AS INTEGER)+1 AS TEXT) WHERE k='rev'");
const put = (db, c, id, d) => db.prepare('INSERT INTO docs VALUES(?1,?2,?3) ON CONFLICT(c,id) DO UPDATE SET data=?3').bind(c, id, JSON.stringify(d));
const patch = (db, c, id, d) => db.prepare('UPDATE docs SET data=json_patch(data,?3) WHERE c=?1 AND id=?2').bind(c, id, JSON.stringify(d));
const okId = (c, id) => COLS.has(c) && /^[\w-]{1,60}$/.test(id || '');
const plain = d => d && typeof d === 'object' && !Array.isArray(d);

// פוסט מתוזמן (sch) שהשעה שלו עברה: וואטסאפ שלח אותו, אז הוא מסומן כפורסם, יחד עם הדילים שלו
const SHR = '🪎 לשיתוף הקבוצה עם חברים\nhttps://DealHuntersIL.com/join';
export async function promote(db, now) {
  const { results } = await db.prepare("SELECT id,data FROM docs WHERE c='posts' AND json_extract(data,'$.st')='ready' AND json_extract(data,'$.sch')<=?").bind(now).all();
  for (const r of results) {
    const d = JSON.parse(r.data), t = String(d.text || '').replace(/\s*🪎[^\n]*\n\S*\/join\s*$/i, '').replace(/\s+$/, ''), sent = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jerusalem', hour: '2-digit', minute: '2-digit' }).format(new Date(d.sch));
    const up = db.prepare("UPDATE docs SET data=json_patch(data,?3) WHERE c=?1 AND id=?2 AND json_extract(data,'$.st')<>'sent'");
    await db.batch([up.bind('posts', r.id, JSON.stringify({ st: 'sent', sa: d.sch, sch: null, ord: null, sh: null, fix: null, text: d.sh === 1 ? t + '\n\n' + SHR : t })), ...(d.n || []).map(n => up.bind('deals', String(n), JSON.stringify({ st: 'sent', sent }))), bump(db)]);
  }
}

// up: הפוסטים שמתוזמנים קדימה. done: מה שיצא היום. week: כמה יצאו בכל אחד משבעת הימים האחרונים, והיום אחרון
export async function upcoming(db, now) {
  const day = x => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem' }).format(new Date(x)), today = day(now), noon = Date.parse(today + 'T12:00Z');
  const { results } = await db.prepare("SELECT json_extract(data,'$.st') st,json_extract(data,'$.sch') sch,json_extract(data,'$.sa') sa FROM docs WHERE c='posts' AND (json_extract(data,'$.st')='ready' AND json_extract(data,'$.sch') IS NOT NULL OR json_extract(data,'$.st')='sent' AND json_extract(data,'$.sa')>?)").bind(now - 9 * 864e5).all();
  const at = results.map(r => Number(r.st === 'sent' ? r.sa : r.sch)).filter(x => x > 0).sort((a, b) => a - b), past = at.filter(x => x <= now);
  // סך הקליקים לחנות היום, מספר אחד. אולג אישר רק את זה, 27.12.2026
  const hits = (await db.prepare('SELECT COALESCE(SUM(n),0) n FROM hits WHERE day=? AND slug<>\'raffle\'').bind(today).first())?.n || 0;
  return { hits: [today, hits], up: at.filter(x => x > now).slice(0, 20), done: past.filter(x => day(x) === today).slice(-20), week: Array.from({ length: 7 }, (_, i) => new Date(noon - (6 - i) * 864e5).toISOString().slice(0, 10)).map(d => [d, past.filter(x => day(x) === d).length]) };
}

const page = (title, body, script) => new Response(`<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>${title}</title><link rel="icon" href="data:,"><style>*{box-sizing:border-box}body{margin:0;min-height:100svh;display:grid;place-items:center;padding:20px;background:radial-gradient(ellipse at 50% 0,#3a2508,#0c0a07 65%);color:#f8f3e8;font:17px/1.5 system-ui,sans-serif}form{width:min(380px,100%);background:#191510;border:1px solid #8d6d1e;border-radius:22px;padding:26px 22px;display:grid;gap:14px}h1{margin:0;font-size:27px;color:#ffd766}p{margin:0;color:#cfc4ad;font-size:15.5px}label{display:grid;gap:6px;font-size:15px;font-weight:700}input{font:inherit;font-size:17px;padding:12px;border-radius:12px;border:1px solid #57462a;background:#0f0c08;color:#fff;width:100%}button{font:inherit;font-weight:800;min-height:50px;border:0;border-radius:12px;background:#f2b51d;color:#1b1204;cursor:pointer}:focus-visible{outline:3px solid #fff;outline-offset:2px}#e{color:#ffb09c;min-height:1.4em}a{color:#ffd766}</style></head><body>${body}<script>${script}</script></body></html>`, { headers: { 'Content-Type': 'text/html; charset=utf-8', ...SEC } });
const SUB = `const f=document.querySelector('form'),e=document.getElementById('e');f.onsubmit=async v=>{v.preventDefault();e.textContent='';const b=f.querySelector('button');b.disabled=true;try{const r=await fetch('/studio/api/'+f.dataset.a,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.fromEntries(new FormData(f)))}),j=await r.json();if(r.ok)return location.replace('/studio/');e.textContent=j.error}catch(x){e.textContent='אין חיבור. כדאי לנסות שוב.'}b.disabled=false}`;
const loginPage = () => page('כניסה לסטודיו', `<form data-a="login"><h1 dir="ltr">Deal Hunters Studio</h1><input name="u" value="oleg" autocomplete="username" hidden><label>סיסמה<input name="pw" type="password" autocomplete="current-password" required autofocus></label><p id="e" role="alert"></p><button>כניסה</button><p><a href="/studio/setup">שכחתי את הסיסמה</a></p></form>`, SUB);
const setupPage = () => page('הגדרת סיסמה', `<form data-a="setup"><h1>הגדרת סיסמה</h1><p>מזינים את קוד ההקמה, ובוחרים סיסמה לסטודיו.</p><label>קוד הקמה<input name="code" dir="ltr" autocomplete="off" autocapitalize="characters" required></label><input name="u" value="oleg" autocomplete="username" hidden><label>סיסמה חדשה, לפחות 10 תווים<input name="pw" type="password" minlength="10" maxlength="200" autocomplete="new-password" required></label><p id="e" role="alert"></p><button>שמירה וכניסה</button></form>`, SUB);

export async function onRequest(ctx) {
  const { request: rq, env } = ctx, url = new URL(rq.url), path = url.pathname.replace(/^\/studio\/?/, ''), db = env.DB;
  if (url.pathname === '/studio') return Response.redirect(url.origin + '/studio/', 302);
  if (!db) return page('סטודיו', '<form><h1>הסטודיו בהקמה</h1><p>מסד הנתונים עוד לא חובר.</p></form>', '');
  if (path === 'icon.png' || path === 'icon2.png' || path === 'app.webmanifest' || path === 'hunter-app.js' || path === 'sw.js') return env.ASSETS.fetch(rq);
  await init(db);
  // קלוד פותח את הכתובת הזאת כשהוא מסיים בקשה, כדי שההתראה תצא מיד. לא מחזירה שום מידע
  if (/^tick(\/|$)/.test(path) && rq.method === 'GET') { try { await sweep(db, 5000); } catch (e) {} return new Response('ok', { headers: { ...SEC, 'Content-Type': 'text/plain' } }); }
  // הווידג'ט של מסך הנעילה (27.12.2026): קריאה בלבד ובלי סיסמה, ולכן רק שעות ומספרים. בלי שמות, טקסטים, לינקים או מזהים
  if (path === 'next' && (rq.method === 'GET' || rq.method === 'HEAD')) return json(await upcoming(db, Date.now()));
  const now = Date.now(), api = path.startsWith('api/') ? path.slice(4) : '', write = rq.method !== 'GET' && rq.method !== 'HEAD';
  if (write && (rq.method !== 'POST' || rq.headers.get('Origin') !== url.origin)) return json({ error: 'הבקשה נדחתה' }, 403);
  if (Number(rq.headers.get('Content-Length') || 0) > 1600000) return json({ error: 'הקובץ גדול מדי' }, 413);
  const setSess = async () => {
    const t = rnd(32);
    await db.batch([db.prepare('INSERT INTO sess VALUES(?,?)').bind(await sha(t), now + DAYS * 864e5), db.prepare('DELETE FROM sess WHERE exp<?').bind(now)]);
    return json({ ok: 1 }, 200, { 'Set-Cookie': `${COOKIE}=${t}; Path=/studio; Max-Age=${DAYS * 86400}; HttpOnly; Secure; SameSite=Lax` });
  };
  if (write && (api === 'login' || api === 'setup')) {
    const who = (await sha('ip' + (rq.headers.get('CF-Connecting-IP') || ''))).slice(0, 20), since = now - 15 * 60000;
    await db.prepare('DELETE FROM tries WHERE at<?').bind(since).run();
    const n = await db.prepare('SELECT COUNT(*) a,COALESCE(SUM(who=?),0) m FROM tries').bind(who).first();
    if (n.m >= 8 || n.a >= 80) return json({ error: 'יותר מדי ניסיונות. אפשר לנסות שוב בעוד רבע שעה.' }, 429);
    const b = await rq.json().catch(() => ({})), pw = String(b.pw || '').slice(0, 200), miss = async m => { await db.prepare('INSERT INTO tries VALUES(?,?)').bind(who, now).run(); return json({ error: m }, 401); };
    if (api === 'setup') {
      if (!same(await sha(String(b.code || '').trim().toUpperCase()), await cfg(db, 'setup') || 'x')) return miss('קוד ההקמה לא נכון');
      if (pw.length < 10) return json({ error: 'הסיסמה צריכה להיות לפחות 10 תווים' }, 400);
      const salt = rnd(16);
      await db.batch([db.prepare("INSERT INTO cfg VALUES('pw',?1) ON CONFLICT(k) DO UPDATE SET v=?1").bind(salt + ':' + await derive(pw, salt)), db.prepare('DELETE FROM sess')]);
      return setSess();
    }
    // הסיסמה של האנטר מתחילה תמיד ב-hunter-, נוצרת רק על ידי אולג (api/hpw), ופותחת רק את הדף של האנטר
    if (/^hunter-[0-9a-f]{32}$/.test(pw.trim())) {
      if (!same(await sha(pw.trim()), await cfg(db, 'hpw') || 'x')) return miss('הסיסמה לא נכונה');
      const t = rnd(32);
      await db.batch([db.prepare('INSERT INTO hsess VALUES(?,?)').bind(await sha(t), now + DAYS * 864e5), db.prepare('DELETE FROM hsess WHERE exp<?').bind(now)]);
      return json({ ok: 1 }, 200, { 'Set-Cookie': `${HCOOKIE}=${t}; Path=/studio; Max-Age=${DAYS * 86400}; HttpOnly; Secure; SameSite=Lax` });
    }
    const [salt, h] = (await cfg(db, 'pw') || ':').split(':');
    if (!salt || !same(await derive(pw, salt), h)) return miss('הסיסמה לא נכונה');
    return setSess();
  }
  const tok = (rq.headers.get('Cookie') || '').match(new RegExp(COOKIE + '=([0-9a-f]{64})'))?.[1], th = tok && await sha(tok);
  const auth = th && await db.prepare('SELECT 1 x FROM sess WHERE h=? AND exp>?').bind(th, now).first();
  // האנטר: רק הדף שלו והתמונות. כל שאר הכתובות של הסטודיו נשארות סגורות בפניו
  const hun = !auth && !write && (path === '' || /^i\/[0-9a-f]{24}$/.test(path) || /^img\/[\w.-]+$/.test(path)) && await hunterAuth(rq, db, now);
  if (hun && path === '') return new Response(null, { status: 302, headers: { ...SEC, Location: '/studio/hunter' } });
  if (!auth && !hun) {
    if (path === 'setup') return setupPage();
    if (path === '') return await cfg(db, 'pw') ? loginPage() : setupPage();
    return json({ error: 'צריך להיכנס מחדש' }, 401);
  }
  if (path === 'setup') return setupPage();
  if (api === 'state' && !write) {
    try { await promote(db, now); } catch (e) {}
    try { await settle(db, now); } catch (e) {}
    const rev = await cfg(db, 'rev'), hits = Object.fromEntries((await db.prepare('SELECT slug,SUM(n) n FROM hits GROUP BY slug').all()).results.map(x => [x.slug, x.n]));
    // v: טביעת האצבע של הדף עצמו. כשהיא משתנה, סטודיו שנשאר פתוח מתרענן לבד
    let v = ''; try { v = (await env.ASSETS.fetch(new Request(url.origin + '/studio/', { headers: { Accept: '*/*' } }))).headers.get('ETag') || ''; } catch (e) {}
    if (url.searchParams.get('rev') === rev) return json({ rev, hits, v });
    const { results } = await db.prepare('SELECT c,id,data FROM docs').all(), o = { rev, hits, v, deals: {}, posts: {}, meta: {}, reqs: {} };
    for (const r of results) if (o[r.c]) o[r.c][r.id] = JSON.parse(r.data);
    return json(o);
  }
  // לוח הניהול: כניסות מלינקי ההצטרפות ולחיצות קנייה, לפי יום
  if (api === 'growth' && !write) {
    const from = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem' }).format(new Date(now - 60 * 864e5));
    const [j, h, r] = await db.batch([db.prepare('SELECT src,day,n FROM joins WHERE day>=?').bind(from), db.prepare("SELECT slug,day,n FROM hits WHERE day>=? AND slug<>'raffle'").bind(from), db.prepare("SELECT at,k FROM hitlog WHERE slug='raffle'")]);
    // דף ההגרלה: כניסות (open) ולחיצות הצטרפות (go) לפי יום, מהיומן, גם אם יש בסטודיו פוסט הגרלה שעוד לא יצא
    const raffle = {}; for (const x of r.results) (raffle[dayOf(x.at)] ??= { open: 0, go: 0 })[x.k === 'go' ? 'go' : 'open']++;
    return json({ joins: j.results, hits: h.results, raffle });
  }
  if (api === 'doc' && write) {
    const b = await rq.json().catch(() => ({})), id = String(b.id || '');
    if (!okId(b.c, id) || (b.op !== 'delete' && !plain(b.data)) || JSON.stringify(b.data || {}).length > 20000) return json({ error: 'נתונים לא תקינים' }, 400);
    const q = b.op === 'delete' ? db.prepare('DELETE FROM docs WHERE c=? AND id=?').bind(b.c, id) : b.op === 'update' ? patch(db, b.c, id, b.data) : b.op === 'add' ? db.prepare('INSERT OR IGNORE INTO docs VALUES(?,?,?)').bind(b.c, id, JSON.stringify(b.data)) : put(db, b.c, id, b.data);
    const [r] = await db.batch([q, bump(db)]);
    return r.meta.changes ? json({ ok: 1 }) : json({ error: 'לא נשמר' }, 409);
  }
  // בקשה מהכפתורים: נשמרת כאן, והעמוד הפרטי ב-claude.ai מפעיל עליה את המשימה
  if (api === 'ask' && write) {
    const b = await rq.json().catch(() => ({})), id = String(b.id || '');
    if (!/^r[a-z0-9]{8,38}$/.test(id) || !['post', 'scan', 'fix'].includes(b.kind) || typeof b.text !== 'string' || !b.text.trim() || b.text.length > 12000) return json({ error: 'הבקשה לא תקינה' }, 400);
    // האנטר מעדכן את שער הדולר כל בוקר, ואולג סומך על זה (27.12.2026). שער בן יותר מיומיים: קלוד בודק בעצמו
    const st = JSON.parse((await db.prepare("SELECT data FROM docs WHERE c='meta' AND id='settings'").first())?.data || '{}'), old = (now - Date.parse(st.updated + 'T00:00Z')) / 864e5;
    const fx = b.kind !== 'scan' && !/^(un)?sched:/.test(String(b.key || '')) && Number(st.rate) > 0 && old < 3 ? `\n\nשער הדולר להמרה לשקלים: ${st.rate} (עודכן בסטודיו ב-${st.updated}). אולג ביקש להשתמש בשער הזה כמו שהוא ולא לחפש שער חי, גם אם בהוראות כתוב אחרת.` : '';
    // הכללים הקצרים (27.12.2026). גוברים על שלושה דברים שעוד כתובים בהוראות של המשימה
    const nw = b.kind !== 'scan' && !/^(un)?sched:/.test(String(b.key || '')) ? '\n\nאולג אישר כללים חדשים ב-27.12.2026: לקרוא רק את rules.txt שב"קבועים", בלי workflow.txt. אחרי הציור ולפני בניית הכרטיס עושים את ארבע הבדיקות שכתובות שם, בלי לשאול אותו. סצנה שלא עברה: תיקון אחד, ואם לא הספיק, סצנה חדשה אחת בשיחה חדשה. את הפוסט שומרים רק בסטודיו, בלי post.txt בדרייב. אם ההוראות הקבועות אומרות אחרת בשלושת אלה, הכללים החדשים קובעים.' : '';
    // סימן ₪ במקום המילה שקלים בשורת המחיר (אולג, 2.1.2027)
    const cur = nw ? '\n\nשורת המחיר בפוסט: "המחיר: 12.34$ (כ-41 ₪)". כותבים את הסימן ₪ ולא את המילה "שקלים", ו"כ-" ולא ~, גם אם בהוראות או בדוגמאות כתוב אחרת. ב-KSP: "המחיר: 219 ₪".' : '';
    const d = { kind: b.kind, text: b.text.trim() + nw + cur + fx + `\n\nבסוף, אחרי ששמרת את הסטטוס הסופי (done או failed), לפתוח פעם אחת את הכתובת הזאת בדפדפן שכבר בשימוש, או ב-WebFetch: https://dealhuntersil.com/studio/tick/${id} . זה שולח לאולג את ההתראה מהסטודיו. היא מחזירה רק ok. אם היא נפתחה, לא לשלוח גם PushNotification, כדי שלא תגיע התראה כפולה (אולג ביקש, 26.12). אם היא לא נפתחת, לשלוח PushNotification כרגיל.`, n: (Array.isArray(b.n) ? b.n : []).map(Number).filter(Number.isInteger).slice(0, 20), page: b.page === true, post: okId('posts', b.post) ? b.post : '', key: String(b.key || '').slice(0, 200), t: now, st: 'sent', msg: '' };
    const [r] = await db.batch([db.prepare('INSERT OR IGNORE INTO docs VALUES(?,?,?)').bind('reqs', id, JSON.stringify(d)), bump(db), db.prepare("DELETE FROM docs WHERE c='reqs' AND json_extract(data,'$.t')<?").bind(now - 14 * 864e5)]);
    return r.meta.changes ? json({ ok: 1, id }) : json({ error: 'הבקשה כבר נשלחה' }, 409);
  }
  if (api === 'img' && write) {
    const type = rq.headers.get('Content-Type'); if (!/^image\/(jpeg|png|webp)$/.test(type || '')) return json({ error: 'צריך תמונה' }, 400);
    const buf = await rq.arrayBuffer(); if (buf.byteLength > 1500000) return json({ error: 'התמונה גדולה מדי' }, 413);
    const id = rnd(12); await db.prepare('INSERT INTO imgs VALUES(?,?,?)').bind(id, type, buf).run(); return json({ id });
  }
  // קוד חדש להאנטר (functions/studio/hunter.js). נשמר רק הגיבוב שלו, והקוד הקודם מפסיק לעבוד
  if (api === 'hkey' && write) {
    const key = rnd(16);
    await db.prepare("INSERT INTO cfg VALUES('hunter',?1) ON CONFLICT(k) DO UPDATE SET v=?1").bind(await sha(key)).run();
    return json({ key });
  }
  // הכניסה של האנטר לסטודיו. רק אולג מפעיל, מחליף או מבטל. נשמר רק הגיבוב, וכל שינוי מנתק את האנטר מכל מקום
  if (api === 'hpw') {
    if (!write) return json({ on: !!await cfg(db, 'hpw'), wait: !!await cfg(db, 'hpwv') });
    const b = await rq.json().catch(() => ({})), pw = 'hunter-' + rnd(16);
    // hpwv: סיסמה שהוכנה מראש ומחכה שאולג יעתיק אותה. נמחקת מיד אחרי ההעתקה, ונשאר רק הגיבוב
    if (b.op === 'take') { const v = await cfg(db, 'hpwv'); return v ? json({ pw: v }) : json({ error: 'אין סיסמה שמחכה' }, 404); }
    if (b.op === 'seen') { await db.prepare("DELETE FROM cfg WHERE k='hpwv'").run(); return json({ ok: 1 }); }
    if (b.op !== 'new' && b.op !== 'off') return json({ error: 'הבקשה לא תקינה' }, 400);
    await db.batch([b.op === 'off' ? db.prepare("DELETE FROM cfg WHERE k='hpw'") : db.prepare("INSERT INTO cfg VALUES('hpw',?1) ON CONFLICT(k) DO UPDATE SET v=?1").bind(await sha(pw)), db.prepare("DELETE FROM cfg WHERE k='hpwv'"), db.prepare('DELETE FROM hsess')]);
    return json(b.op === 'off' ? { on: false } : { on: true, pw });
  }
  // התראות לטלפון
  if (api === 'push') {
    if (!write) { const k = await keys(db, true); return json({ key: k.pub, n: (await db.prepare('SELECT COUNT(*) n FROM push').first()).n }); }
    const b = await rq.json().catch(() => ({})), ep = String(b.ep || '');
    if (!okEp(ep)) return json({ error: 'המכשיר הזה לא נתמך' }, 400);
    if (b.op === 'off') { await db.prepare('DELETE FROM push WHERE ep=?').bind(ep).run(); return json({ ok: 1 }); }
    if (b.op === 'test') { const x = await sendAll(db, { t: 'ההתראות עובדות', b: 'מעכשיו תקבל כאן עדכון כשפוסט, תיקון או סריקה מוכנים.', g: 'test' }); return x.sent ? json({ ok: 1 }) : json({ error: 'השליחה נכשלה (' + (x.bad || []).join() + ')' }, 502); }
    if (!/^[\w-]{80,100}$/.test(b.p || '') || !/^[\w-]{16,40}$/.test(b.a || '')) return json({ error: 'הרישום לא תקין' }, 400);
    await keys(db, true);
    await db.batch([db.prepare('INSERT INTO push VALUES(?1,?2,?3,?4) ON CONFLICT(ep) DO UPDATE SET p=?2,a=?3,at=?4').bind(ep, b.p, b.a, now), db.prepare("DELETE FROM push WHERE ep NOT IN (SELECT ep FROM push ORDER BY at DESC LIMIT 6)"), db.prepare("UPDATE docs SET data=json_set(data,'$.ntf',1) WHERE c='reqs' AND json_extract(data,'$.st') IN ('done','failed') AND json_extract(data,'$.ntf') IS NULL")]);
    return json({ ok: 1 });
  }
  if (api === 'logout' && write) { await db.prepare('DELETE FROM sess WHERE h=?').bind(th).run(); return json({ ok: 1 }, 200, { 'Set-Cookie': `${COOKIE}=; Path=/studio; Max-Age=0; HttpOnly; Secure; SameSite=Lax` }); }
  if (/^i\/[0-9a-f]{24}$/.test(path)) {
    const r = await db.prepare('SELECT type,b FROM imgs WHERE id=?').bind(path.slice(2)).first(); if (!r) return new Response('', { status: 404 });
    return new Response(new Uint8Array(r.b), { headers: { ...SEC, 'Content-Type': r.type, 'Cache-Control': 'private, max-age=31536000, immutable' } });
  }
  if (write || api ) return json({ error: 'לא נמצא' }, 404);
  if (path !== '' && !/^img\/[\w.-]+$/.test(path)) return json({ error: 'לא נמצא' }, 404);
  const r = await env.ASSETS.fetch(new Request(url.origin + '/studio/' + path, { headers: { Accept: '*/*' } })), h = new Headers(r.headers);
  for (const [k, v] of Object.entries(SEC)) h.set(k, v);
  if (path === '') h.append('Set-Cookie', meCookie(true)); // מי שנכנס לסטודיו לא נספר בדפי הדילים
  if (path && r.ok) h.set('Cache-Control', 'private, max-age=86400');
  return new Response(r.body, { status: r.status, headers: h });
}
