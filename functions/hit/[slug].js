// ספירת מעברים לחנות: מספר לכל דף ויום, בלי שום פרט על הגולש
export async function onRequestPost({ request, env, params }) {
  const url = new URL(request.url), slug = String(params.slug || ''), no = new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
  if (request.headers.get('Origin') !== url.origin || !/^[a-z0-9-]{1,40}$/.test(slug) || !env.DB) return no;
  const page = await env.ASSETS.fetch(new Request(url.origin + '/' + slug + '/card.jpg'));
  if (!page.ok || !/^image\//.test(page.headers.get('Content-Type') || '')) return no;
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem' }).format(new Date());
  const q = env.DB.prepare('INSERT INTO hits VALUES(?1,?2,1) ON CONFLICT(slug,day) DO UPDATE SET n=n+1').bind(slug, day);
  try { await q.run(); } catch (e) {
    await env.DB.prepare('CREATE TABLE IF NOT EXISTS hits(slug TEXT NOT NULL,day TEXT NOT NULL,n INTEGER NOT NULL,PRIMARY KEY(slug,day))').run();
    await q.run();
  }
  return no;
}
