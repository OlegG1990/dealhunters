// כניסה לדף דיל (open) או לחיצה לחנות (go). המכשירים של אולג ובוטים לא נספרים. הלוגיקה ב-hits-lib.js
import { BOT, count, isMe } from '../hits-lib.js';
export async function onRequestPost({ request, env, params }) {
  const url = new URL(request.url), slug = String(params.slug || ''), no = new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
  if (request.headers.get('Origin') !== url.origin || !/^[a-z0-9-]{1,40}$/.test(slug) || !env.DB || isMe(request) || BOT.test(request.headers.get('User-Agent') || '')) return no;
  const page = await env.ASSETS.fetch(new Request(url.origin + '/' + slug + '/card.jpg'));
  if (!page.ok || !/^image\//.test(page.headers.get('Content-Type') || '')) return no;
  await count(env.DB, slug, url.searchParams.get('k') === 'go' ? 'go' : 'open', Date.now());
  return no;
}
