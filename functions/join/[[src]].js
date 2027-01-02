// לינק ההצטרפות לקבוצה, עם מקור: /join, /join/fb, /join/yishuv ועוד. נספר רק מקור ויום, בלי שום פרט על הגולש.
// הספירה אף פעם לא מעכבת את המעבר: אם המסד לא זמין, פשוט עוברים לקבוצה.
const TO = 'https://chat.whatsapp.com/BZwiMUGvLBdBdOTWv5JAiq';
const SRC = new Set(['fb', 'yishuv', 'story', 'friends', 'reels', 'post']);
const BOT = /bot\b|crawl|spider|facebookexternalhit|facebookcatalog|facebot|meta-external|whatsapp|telegram|slack|discord|preview|lighthouse|headless|curl|wget|python|axios|node-fetch|go-http/i;
export async function onRequest({ request, env, params, waitUntil }) {
  const src = String((params.src || [])[0] || '').toLowerCase(), key = !src ? 'link' : SRC.has(src) ? src : 'other';
  const ua = request.headers.get('User-Agent') || '', pre = request.headers.get('Sec-Purpose') || request.headers.get('Purpose') || '';
  if (request.method === 'GET' && ua && !BOT.test(ua) && !/prefetch|preview/.test(pre) && env.DB) {
    const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem' }).format(new Date());
    const add = () => env.DB.prepare('INSERT INTO joins VALUES(?1,?2,1) ON CONFLICT(src,day) DO UPDATE SET n=n+1').bind(key, day).run();
    waitUntil(add().catch(async () => { await env.DB.prepare('CREATE TABLE IF NOT EXISTS joins(src TEXT NOT NULL,day TEXT NOT NULL,n INTEGER NOT NULL,PRIMARY KEY(src,day))').run(); await add(); }).catch(() => {}));
  }
  return new Response(null, { status: 302, headers: { Location: TO, 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });
}
