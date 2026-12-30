// מוסיף את מונה הכניסות (SNIP) לכל דף דיל, ומיישר את הדף עם הפוסט שבסטודיו: מחיר בכותרת, קוד קופון, וקופון שפג. כל תקלה: הדף עולה כרגיל.
import { daysLeft, sweep } from './push-lib.js';
import { SNIP } from './hits-lib.js';
export async function onRequest(ctx) {
  const { request, next, env } = ctx;
  ctx.passThroughOnException();
  const p = new URL(request.url).pathname;
  const res = await next();
  if (request.method !== 'GET' || res.status !== 200 || p.startsWith('/studio') || !/^\/[a-z0-9-]+\/?$/.test(p) || !/text\/html/.test(res.headers.get('Content-Type') || '')) return res;
  const html = await res.text(), h = new Headers(res.headers); h.delete('Content-Length'); h.delete('ETag');
  let out = html;
  try { out = await align(html, p.replace(/\//g, ''), env.DB); } catch (e) { out = html; }
  if (env.DB) ctx.waitUntil(sweep(env.DB, 300000).catch(() => {}));
  return new Response(/id="go"/.test(out) ? out.replace('</body>', () => SNIP + '</body>') : out, { status: 200, headers: h });
}
export async function align(s, slug, db) {
  if (!db || !/og:title/.test(s)) return s;
  const r = await db.prepare("SELECT data FROM docs WHERE c='posts' AND json_extract(data,'$.img')=?1 AND json_extract(data,'$.st') IN ('ready','sent') ORDER BY json_extract(data,'$.at') DESC LIMIT 1").bind(`/${slug}/card.jpg`).first();
  const d = r ? JSON.parse(r.data) : {}, one = (d.n || []).length === 1, text = one ? String(d.text || '') : '', T = /(og:title" content="[^"]*?) ב-[\d,]+ ₪"/;
  const ali = /id="go"[^>]*href="https:\/\/s\.click\.aliexpress\.com\//.test(s), cps = (s.match(/class="cp"/g) || []).length;
  const left = daysLeft(text) ?? daysLeft(s);
  if (ali && cps && left !== null && left < 0) {
    return s.replace(T, '$1"').replace(/<div class="cp".*?<\/div>/gs, '').replace(/<p class="how">.*?<\/p>/s, '').replace(/(<a id="go"[^>]*>)[^<]*/, '$1למוצר ב-ALIEXPRESS')
      .replace(/<script>\(function\(\)\{[\s\S]*?<\/script>/, "<script>setTimeout(function(){location.replace(document.getElementById('go').href)},600)</script>").replace(/<script src="\/how\/[^>]*><\/script>/, '');
  }
  const m = text.match(/כ-(\d[\d,]*)\s*(?:שקל|₪)/) || text.match(/^המחיר: (\d[\d,]*)\s*(?:שקל|₪)/m); if (m) s = s.replace(T, `$1 ב-${m[1]} ₪"`);
  const c = text.match(/^קופון: ([A-Za-z0-9]{3,24})(?=,|\s*$)/m); if (c && cps === 1) s = s.replace(/(<div class="cp"[^>]*>.*?<b>)[^<]*/s, `$1${c[1]}`);
  return s;
}
