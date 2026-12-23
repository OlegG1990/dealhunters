// סטודיו הדילים: כניסה בסיסמה, שמירה ב-D1 (binding: DB). כל מה שתחת /studio עובר כאן.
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
    'CREATE TABLE IF NOT EXISTS tries(who TEXT NOT NULL,at INTEGER NOT NULL)',
    'CREATE TABLE IF NOT EXISTS imgs(id TEXT PRIMARY KEY,type TEXT NOT NULL,b BLOB NOT NULL)',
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

const page = (title, body, script) => new Response(`<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>${title}</title><link rel="icon" href="data:,"><style>*{box-sizing:border-box}body{margin:0;min-height:100svh;display:grid;place-items:center;padding:20px;background:radial-gradient(ellipse at 50% 0,#3a2508,#0c0a07 65%);color:#f8f3e8;font:17px/1.5 system-ui,sans-serif}form{width:min(380px,100%);background:#191510;border:1px solid #8d6d1e;border-radius:22px;padding:26px 22px;display:grid;gap:14px}h1{margin:0;font-size:27px;color:#ffd766}p{margin:0;color:#cfc4ad;font-size:15.5px}label{display:grid;gap:6px;font-size:15px;font-weight:700}input{font:inherit;font-size:17px;padding:12px;border-radius:12px;border:1px solid #57462a;background:#0f0c08;color:#fff;width:100%}button{font:inherit;font-weight:800;min-height:50px;border:0;border-radius:12px;background:#f2b51d;color:#1b1204;cursor:pointer}:focus-visible{outline:3px solid #fff;outline-offset:2px}#e{color:#ffb09c;min-height:1.4em}a{color:#ffd766}</style></head><body>${body}<script>${script}</script></body></html>`, { headers: { 'Content-Type': 'text/html; charset=utf-8', ...SEC } });
const SUB = `const f=document.querySelector('form'),e=document.getElementById('e');f.onsubmit=async v=>{v.preventDefault();e.textContent='';const b=f.querySelector('button');b.disabled=true;try{const r=await fetch('/studio/api/'+f.dataset.a,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.fromEntries(new FormData(f)))}),j=await r.json();if(r.ok)return location.replace('/studio/');e.textContent=j.error}catch(x){e.textContent='אין חיבור. כדאי לנסות שוב.'}b.disabled=false}`;
const loginPage = () => page('כניסה לסטודיו', `<form data-a="login"><h1>סטודיו הדילים</h1><input name="u" value="oleg" autocomplete="username" hidden><label>סיסמה<input name="pw" type="password" autocomplete="current-password" required autofocus></label><p id="e" role="alert"></p><button>כניסה</button><p><a href="/studio/setup">שכחתי את הסיסמה</a></p></form>`, SUB);
const setupPage = () => page('הגדרת סיסמה', `<form data-a="setup"><h1>הגדרת סיסמה</h1><p>מזינים את קוד ההקמה, ובוחרים סיסמה לסטודיו.</p><label>קוד הקמה<input name="code" dir="ltr" autocomplete="off" autocapitalize="characters" required></label><input name="u" value="oleg" autocomplete="username" hidden><label>סיסמה חדשה, לפחות 10 תווים<input name="pw" type="password" minlength="10" maxlength="200" autocomplete="new-password" required></label><p id="e" role="alert"></p><button>שמירה וכניסה</button></form>`, SUB);

export async function onRequest(ctx) {
  const { request: rq, env } = ctx, url = new URL(rq.url), path = url.pathname.replace(/^\/studio\/?/, ''), db = env.DB;
  if (url.pathname === '/studio') return Response.redirect(url.origin + '/studio/', 302);
  if (!db) return page('סטודיו', '<form><h1>הסטודיו בהקמה</h1><p>מסד הנתונים עוד לא חובר.</p></form>', '');
  if (path === 'icon.png' || path === 'app.webmanifest') return env.ASSETS.fetch(rq);
  await init(db);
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
    const [salt, h] = (await cfg(db, 'pw') || ':').split(':');
    if (!salt || !same(await derive(pw, salt), h)) return miss('הסיסמה לא נכונה');
    return setSess();
  }
  const tok = (rq.headers.get('Cookie') || '').match(new RegExp(COOKIE + '=([0-9a-f]{64})'))?.[1], th = tok && await sha(tok);
  const auth = th && await db.prepare('SELECT 1 x FROM sess WHERE h=? AND exp>?').bind(th, now).first();
  if (!auth) {
    if (path === 'setup') return setupPage();
    if (path === '') return await cfg(db, 'pw') ? loginPage() : setupPage();
    return json({ error: 'צריך להיכנס מחדש' }, 401);
  }
  if (path === 'setup') return setupPage();
  if (api === 'state' && !write) {
    const rev = await cfg(db, 'rev'); if (url.searchParams.get('rev') === rev) return json({ rev });
    const { results } = await db.prepare('SELECT c,id,data FROM docs').all(), o = { rev, deals: {}, posts: {}, meta: {}, reqs: {}, linked: !!(await cfg(db, 'fire_token') && await cfg(db, 'fire_id')), canlink: !!await cfg(db, 'fire_id') };
    for (const r of results) if (o[r.c]) o[r.c][r.id] = JSON.parse(r.data);
    return json(o);
  }
  if (api === 'doc' && write) {
    const b = await rq.json().catch(() => ({})), id = String(b.id || '');
    if (!okId(b.c, id) || (b.op !== 'delete' && !plain(b.data)) || JSON.stringify(b.data || {}).length > 20000) return json({ error: 'נתונים לא תקינים' }, 400);
    const q = b.op === 'delete' ? db.prepare('DELETE FROM docs WHERE c=? AND id=?').bind(b.c, id) : b.op === 'update' ? patch(db, b.c, id, b.data) : b.op === 'add' ? db.prepare('INSERT OR IGNORE INTO docs VALUES(?,?,?)').bind(b.c, id, JSON.stringify(b.data)) : put(db, b.c, id, b.data);
    const [r] = await db.batch([q, bump(db)]);
    return r.meta.changes ? json({ ok: 1 }) : json({ error: 'לא נשמר' }, 409);
  }
  // חיבור לקלוד: המפתח נשמר רק במסד הפרטי, ולא חוזר אף פעם לדפדפן
  if (api === 'link' && write) {
    const t = String((await rq.json().catch(() => ({}))).token || '').trim();
    if (!/^sk-ant-oat01-[\w-]{20,300}$/.test(t)) return json({ error: 'זה לא נראה כמו המפתח. הוא מתחיל ב-sk-ant-oat01' }, 400);
    await db.batch([db.prepare("INSERT INTO cfg VALUES('fire_token',?1) ON CONFLICT(k) DO UPDATE SET v=?1").bind(t), bump(db)]);
    return json({ ok: 1 });
  }
  if (api === 'ask' && write) {
    const b = await rq.json().catch(() => ({})), token = await cfg(db, 'fire_token'), rid = await cfg(db, 'fire_id');
    if (!token || !/^trig_\w+$/.test(rid || '')) return json({ error: 'קלוד עוד לא מחובר לסטודיו', code: 'unlinked' }, 409);
    if (!['post', 'scan', 'fix'].includes(b.kind) || typeof b.text !== 'string' || !b.text.trim() || b.text.length > 12000) return json({ error: 'הבקשה לא תקינה' }, 400);
    const act = await db.prepare("SELECT COUNT(*) n FROM docs WHERE c='reqs' AND json_extract(data,'$.st') IN ('sent','working') AND json_extract(data,'$.t')>? AND json_extract(data,'$.key')=?").bind(now - 3 * 60000, String(b.key || '')).first();
    if (act.n) return json({ error: 'הבקשה הזאת כבר נשלחה לפני רגע' }, 409);
    const id = 'r' + now.toString(36) + rnd(3), d = { kind: b.kind, text: b.text.trim(), n: (Array.isArray(b.n) ? b.n : []).map(Number).filter(Number.isInteger).slice(0, 20), page: b.page === true, post: okId('posts', b.post) ? b.post : '', key: String(b.key || '').slice(0, 200), t: now, st: 'sent', msg: '' };
    await db.batch([put(db, 'reqs', id, d), bump(db), db.prepare("DELETE FROM docs WHERE c='reqs' AND json_extract(data,'$.t')<?").bind(now - 14 * 864e5)]);
    let err = '', out = {};
    try {
      const f = await fetch((env.FIRE_BASE || 'https://api.anthropic.com') + '/v1/claude_code/routines/' + rid + '/fire', { method: 'POST', headers: { Authorization: 'Bearer ' + token, 'anthropic-version': '2023-06-01', 'Content-Type': 'application/json' }, body: JSON.stringify({ text: 'request_id: ' + id }) });
      if (f.ok) out = await f.json().catch(() => ({}));
      else err = f.status === 401 || f.status === 404 ? 'המפתח של קלוד לא תקף. צריך לחבר מחדש.' : f.status === 429 ? 'קלוד הגיע למגבלה. כדאי לנסות שוב מאוחר יותר.' : f.status === 400 ? 'המשימה של קלוד כבויה כרגע.' : 'קלוד לא זמין כרגע (' + f.status + ').';
    } catch (x) { err = 'לא הצלחתי להגיע לקלוד. כדאי לבדוק בשיחות שלו לפני ששולחים שוב.'; }
    const run = /^https:\/\/claude\.ai\//.test(out.claude_code_session_url || '') ? out.claude_code_session_url : '';
    await db.batch([patch(db, 'reqs', id, err ? { st: 'failed', msg: err } : { run }), bump(db)]);
    return err ? json({ error: err }, 502) : json({ ok: 1, id });
  }
  if (api === 'img' && write) {
    const type = rq.headers.get('Content-Type'); if (!/^image\/(jpeg|png|webp)$/.test(type || '')) return json({ error: 'צריך תמונה' }, 400);
    const buf = await rq.arrayBuffer(); if (buf.byteLength > 1500000) return json({ error: 'התמונה גדולה מדי' }, 413);
    const id = rnd(12); await db.prepare('INSERT INTO imgs VALUES(?,?,?)').bind(id, type, buf).run(); return json({ id });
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
  if (path) h.set('Cache-Control', 'private, max-age=86400');
  return new Response(r.body, { status: r.status, headers: h });
}
