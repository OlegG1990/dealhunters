// ספירת כניסות לדפי הדילים. שומרים רק דף, זמן וסוג, בלי שום פרט על הגולש.
// hits(slug,day,n): כניסות מאז הפרסום, המספר שהסטודיו מציג. hitlog: כל אירוע עם שעה. k: open כניסה לדף, go לחיצה לחנות. pre=1: לפני הפרסום, לא נספר ב-hits
export const ME = 'dhme', GRACE = 20 * 60000;
export const meCookie = on => `${ME}=${on ? 1 : ''}; Path=/; Max-Age=${on ? 34560000 : 0}; HttpOnly; Secure; SameSite=Lax`;
export const isMe = rq => /(?:^|;\s*)dhme=1(?:;|$)/.test(rq.headers.get('Cookie') || '');
export const BOT = /bot\b|crawl|spider|facebookexternalhit|facebookcatalog|facebot|meta-external|telegram|slack|discord|preview|lighthouse|headless|curl|wget|python|axios|node-fetch|go-http/i;
export const dayOf = t => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem' }).format(new Date(t));
export const LOG = 'CREATE TABLE IF NOT EXISTS hitlog(slug TEXT NOT NULL,at INTEGER NOT NULL,k TEXT NOT NULL,pre INTEGER NOT NULL)';
const HITS = 'CREATE TABLE IF NOT EXISTS hits(slug TEXT NOT NULL,day TEXT NOT NULL,n INTEGER NOT NULL,PRIMARY KEY(slug,day))';
const add = (db, slug, at) => db.prepare('INSERT INTO hits VALUES(?1,?2,1) ON CONFLICT(slug,day) DO UPDATE SET n=n+1').bind(slug, dayOf(at));
// מתי הדף פורסם לראשונה. 0: פורסם בלי שעה רשומה, או דף שהסטודיו לא מכיר, ואז סופרים. Infinity: עוד לא פורסם
export async function pubAt(db, slug) {
  const { results } = await db.prepare("SELECT data FROM docs WHERE c='posts' AND instr(lower(data),?1)>0").bind('dealhuntersil.com/' + slug).all();
  const re = new RegExp('dealhuntersil\\.com/' + slug + '(?![a-z0-9-])', 'i'), L = results.map(r => JSON.parse(r.data)).filter(d => re.test(String(d.text || '')));
  if (!L.length) return 0;
  return Math.min(...L.map(d => d.hist?.length ? 0 : d.st === 'sent' ? Number(d.sa) || 0 : d.st === 'ready' && Number(d.sch) > 0 ? Number(d.sch) : Infinity));
}
export async function count(db, slug, k, now) {
  const pre = now < await pubAt(db, slug) ? 1 : 0, q = [db.prepare('INSERT INTO hitlog VALUES(?1,?2,?3,?4)').bind(slug, now, k, pre)];
  if (!pre && k === 'open') q.push(add(db, slug, now));
  try { await db.batch(q); } catch (e) { await db.batch([db.prepare(LOG), db.prepare(HITS)]); await db.batch(q); }
}
// פוסט שסומן כפורסם כמה דקות אחרי ששלחו אותו: הכניסות מ-20 הדקות שלפני הסימון עוברות לספירה
export async function settle(db, now) {
  const { results } = await db.prepare('SELECT rowid r,slug,at,k FROM hitlog WHERE pre=1 AND at>?').bind(now - 864e5).all(), P = {};
  for (const x of results) {
    P[x.slug] ??= await pubAt(db, x.slug);
    if (P[x.slug] > now || x.at < P[x.slug] - GRACE) continue;
    const u = await db.prepare('UPDATE hitlog SET pre=0 WHERE rowid=? AND pre=1').bind(x.r).run();
    if (u.meta.changes && x.k === 'open') await add(db, x.slug, x.at).run();
  }
}
// נכנס לתוך הדף עצמו ולא כקובץ נפרד: דף שעובר לבד לחנות אחרי 0.6 שניות לא חיכה לקובץ בקליטה חלשה, והכניסה אבדה
export const SNIP = `<script>(function(){var s=(location.pathname.match(/^\\/([a-z0-9-]+)\\/?$/)||[])[1],g=document.getElementById('go');if(!s||!g||navigator.webdriver)return;function h(k){try{var n='dh-'+k+'-'+s,d=new Date().toDateString(),u='/hit/'+s+(k=='go'?'?k=go':'');try{if(localStorage.getItem(n)===d)return;localStorage.setItem(n,d)}catch(e){}if(!navigator.sendBeacon||!navigator.sendBeacon(u))fetch(u,{method:'POST',keepalive:true}).catch(function(){})}catch(e){}}h('open');g.addEventListener('click',function(){h('go')},true)})()</script>`;
