// פותחים פעם אחת בכל דפדפן של אולג או של מי שבודק דילים, ומשם הכניסות שלו לא נספרות. /me?off מבטל
import { meCookie } from './hits-lib.js';
export function onRequestGet({ request }) {
  const on = !new URL(request.url).searchParams.has('off');
  return new Response(`<!doctype html><html lang="he" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Deal Hunters</title><body style="margin:0;min-height:100svh;display:grid;place-content:center;text-align:center;padding:20px;background:#0c0a07;color:#f6f1e6;font:20px/1.5 system-ui,sans-serif"><h1 style="color:#f2b51d;margin:0">${on ? 'המכשיר הזה לא נספר' : 'המכשיר הזה נספר שוב'}</h1><p>${on ? 'מעכשיו הכניסות שלך לדפי הדילים בדפדפן הזה לא נכנסות לספירה.' : 'הכניסות מהדפדפן הזה חזרו לספירה.'}</p>`, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Set-Cookie': meCookie(on) } });
}
