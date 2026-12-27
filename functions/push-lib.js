// התראות לטלפון (Web Push) ובדיקת מה חדש. אין כאן onRequest, ולכן זה לא נתיב באתר.
const te = new TextEncoder(), cat = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
const b64 = u => btoa(String.fromCharCode(...new Uint8Array(u))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const un = s => Uint8Array.from(atob(String(s).replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const hmac = async (k, d) => new Uint8Array(await crypto.subtle.sign('HMAC', await crypto.subtle.importKey('raw', k, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']), d));
export const okEp = s => { try { const u = new URL(s); return u.protocol === 'https:' && s.length < 1200 && /(^|\.)(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/.test(u.hostname); } catch (e) { return false; } };
const TABLE = 'CREATE TABLE IF NOT EXISTS push(ep TEXT PRIMARY KEY,p TEXT NOT NULL,a TEXT NOT NULL,at INTEGER NOT NULL)';

// זוג המפתחות נוצר פעם אחת ונשמר ב-cfg. החלק הפרטי לא יוצא מהשרת
export async function keys(db, make) {
  let v = (await db.prepare("SELECT v FROM cfg WHERE k='vapid'").first())?.v;
  if (!v && make) {
    const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
    v = JSON.stringify({ pub: b64(await crypto.subtle.exportKey('raw', k.publicKey)), jwk: await crypto.subtle.exportKey('jwk', k.privateKey) });
    await db.batch([db.prepare(TABLE), db.prepare("INSERT OR IGNORE INTO cfg VALUES('vapid',?)").bind(v)]);
    v = (await db.prepare("SELECT v FROM cfg WHERE k='vapid'").first()).v;
  }
  return v ? JSON.parse(v) : null;
}
export async function seal(text, p, a) {
  const ua = un(p), as = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']), pub = new Uint8Array(await crypto.subtle.exportKey('raw', as.publicKey));
  const dh = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: await crypto.subtle.importKey('raw', ua, { name: 'ECDH', namedCurve: 'P-256' }, false, []) }, as.privateKey, 256));
  const ikm = await hmac(await hmac(un(a), dh), cat(te.encode('WebPush: info\0'), ua, pub, [1])), salt = crypto.getRandomValues(new Uint8Array(16)), prk = await hmac(salt, ikm);
  const cek = (await hmac(prk, cat(te.encode('Content-Encoding: aes128gcm\0'), [1]))).slice(0, 16), iv = (await hmac(prk, cat(te.encode('Content-Encoding: nonce\0'), [1]))).slice(0, 12);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']), cat(te.encode(text), [2])));
  return cat(salt, [0, 0, 16, 0], [65], pub, ct);
}
export async function sendAll(db, msg) {
  const k = await keys(db); if (!k) return { sent: 0, of: 0 };
  const L = (await db.prepare('SELECT ep,p,a FROM push').all()).results, sk = await crypto.subtle.importKey('jwk', k.jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  let sent = 0; const bad = [];
  await Promise.all(L.map(async s => {
    try {
      const h = b64(te.encode('{"typ":"JWT","alg":"ES256"}')) + '.' + b64(te.encode(JSON.stringify({ aud: new URL(s.ep).origin, exp: Math.floor(Date.now() / 1000) + 43200, sub: 'https://dealhuntersil.com' })));
      const jwt = h + '.' + b64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, sk, te.encode(h)));
      const r = await fetch(s.ep, { method: 'POST', headers: { Authorization: `vapid t=${jwt}, k=${k.pub}`, 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: '43200', Urgency: 'high' }, body: await seal(JSON.stringify(msg), s.p, s.a) });
      if (r.status === 404 || r.status === 410) await db.prepare('DELETE FROM push WHERE ep=?').bind(s.ep).run(); else if (r.ok) sent++;
      if (!r.ok) bad.push(r.status);
    } catch (e) { bad.push(0); }
  }));
  return { sent, of: L.length, bad };
}
const day = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem' }).format(new Date());
// תאריך תוקף מתוך "בתוקף עד 28.12", ביחס להיום
export function daysLeft(text) {
  const m = String(text || '').match(/בתוקף עד (\d{1,2})\.(\d{1,2})/); if (!m) return null;
  const t = day(), y = +t.slice(0, 4), d0 = Date.parse(t + 'T12:00Z'); let x = Date.UTC(y, m[2] - 1, +m[1], 12);
  if (x - d0 < -15e9) x = Date.UTC(y + 1, m[2] - 1, +m[1], 12); else if (x - d0 > 15e9) x = Date.UTC(y - 1, m[2] - 1, +m[1], 12);
  return Math.round((x - d0) / 864e5);
}
// מה השתנה מאז הבדיקה האחרונה. כל דבר נשלח פעם אחת בלבד, גם אם שתי בדיקות רצות יחד
export async function sweep(db, gap = 60000) {
  const now = Date.now(); if (!await keys(db)) return 0;
  if (gap && !(await db.prepare("INSERT INTO cfg VALUES('tick',?1) ON CONFLICT(k) DO UPDATE SET v=?1 WHERE CAST(v AS INTEGER)<?2").bind(String(now), now - gap).run()).meta.changes) return 0;
  if (!(await db.prepare('SELECT COUNT(*) n FROM push').first()).n) return 0;
  const mark = async (id, f) => (await db.prepare(`UPDATE docs SET data=json_set(data,'$.${f}',1) WHERE c='reqs' AND id=? AND json_extract(data,'$.${f}') IS NULL`).bind(id).run()).meta.changes;
  const out = [];
  for (const r of (await db.prepare("SELECT id,data FROM docs WHERE c='reqs'").all()).results) {
    const d = JSON.parse(r.data), name = String(d.key || '').startsWith('price:') ? 'בדיקת המחירים והתיקונים' : /^sched:/.test(d.key || '') ? 'התזמון' : { post: 'הפוסט', scan: 'הסריקה', fix: 'התיקון' }[d.kind] || 'הבקשה', f = d.kind === 'scan' || name === 'בדיקת המחירים והתיקונים';
    if ((d.st === 'done' || d.st === 'failed') && !d.ntf) { if (await mark(r.id, 'ntf') && !d.hide && (d.end || d.t) > now - 216e5) out.push({ t: d.st === 'done' ? name + (f ? ' הסתיימה' : ' מוכן') : name + (f ? ' לא הושלמה' : ' לא הושלם'), b: d.msg || 'אפשר לראות בסטודיו', g: r.id }); }
    else if ((d.st === 'sent' || d.st === 'working') && !d.hide && !d.ntfs && d.t < now - 27e5 && d.t > now - 432e5 && await mark(r.id, 'ntfs')) out.push({ t: name + (f ? ' נתקעה' : ' נתקע'), b: `עברו 45 דקות בלי תשובה ${d.by === 'hunter' ? 'מהאנטר' : 'מקלוד'}. כדאי להציץ.`, g: r.id });
  }
  const hr = +new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jerusalem', hour: '2-digit' }).format(new Date()), t = day();
  if (hr >= 9 && hr < 22 && (await db.prepare("INSERT INTO cfg VALUES('ntfd',?1) ON CONFLICT(k) DO UPDATE SET v=?1 WHERE v<>?1").bind(t).run()).meta.changes) {
    const n = (await db.prepare("SELECT data FROM docs WHERE c='posts' AND json_extract(data,'$.st')='ready'").all()).results.filter(x => daysLeft(JSON.parse(x.data).text) === 0).length;
    if (n) out.push({ t: 'קופון נגמר היום', b: n === 1 ? 'יש פוסט מוכן שהקופון שלו נגמר היום.' : `יש ${n} פוסטים מוכנים שהקופון שלהם נגמר היום.`, g: 'cp' + t });
  }
  // פוסט מתוזמן שמסומן שצריך תיקון (fix): תזכורת 3 שעות לפני ושעה לפני, פעם אחת כל אחת, מ-7 בבוקר
  if (hr >= 7) for (const r of (await db.prepare("SELECT id,data FROM docs WHERE c='posts' AND json_extract(data,'$.st')='ready' AND json_extract(data,'$.sch')>? AND json_extract(data,'$.sch')<=? AND COALESCE(json_extract(data,'$.fix'),'')<>''").bind(now, now + 108e5).all()).results) {
    const d = JSON.parse(r.data), f = d.sch - now <= 36e5 ? 'f1' : 'f3', at = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jerusalem', hour: '2-digit', minute: '2-digit' }).format(new Date(d.sch));
    if ((await db.prepare(`UPDATE docs SET data=json_set(data,'$.${f}',?2) WHERE c='posts' AND id=?1 AND json_extract(data,'$.${f}') IS NOT ?2`).bind(r.id, d.sch).run()).meta.changes) out.push({ t: `הפוסט של ${at} צריך תיקון`, b: String(d.fix).slice(0, 200), g: 'fix' + r.id });
  }
  for (const m of out) await sendAll(db, m);
  return out.length;
}
// הטקסט שיוצא לקבוצה: בלי שורת שיתוף ישנה, ועם חדשה אם sh=1. כמו outT בסטודיו
export const outText = (text, sh) => { const t = String(text || '').replace(/\s*🪎[^\n]*\n\S*\/join\s*$/i, '').replace(/\s+$/, ''); return sh ? t + '\n\n🪎 לשיתוף הקבוצה עם חברים\nhttps://DealHuntersIL.com/join' : t; };
