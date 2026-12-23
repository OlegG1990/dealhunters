// מוסיף את hit.js לכל דף דיל, גם לדפים חדשים. כל תקלה: הדף עולה כרגיל.
export async function onRequest(ctx) {
  const { request, next } = ctx;
  ctx.passThroughOnException();
  const p = new URL(request.url).pathname;
  const res = await next();
  if (request.method !== 'GET' || res.status !== 200 || p.startsWith('/studio') || !/^\/[a-z0-9-]+\/?$/.test(p) || !/text\/html/.test(res.headers.get('Content-Type') || '')) return res;
  return new HTMLRewriter().on('body', { element(e) { e.append('<script src="/hit.js" defer></script>', { html: true }); } }).transform(res);
}
