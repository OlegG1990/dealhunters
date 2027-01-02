// הקוד של הדף של האנטר (functions/studio/hunter-page.js). כל הפעולות עוברות דרך /studio/hunter, ושם נאכפות ההרשאות. אין כאן שום פעולה של פרסום
(() => {
  const SRC = JSON.parse(document.body.dataset.src);
  const $ = i => document.getElementById(i), e = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const url = u => /^https:\/\//.test(u || '') ? u : '', SHOP = { ali: 'עלי אקספרס', amz: 'אמזון', ksp: 'KSP' }, open = new Set();
  let D = [], B = null, F = 'live', tab = 'deals';
  const call = async o => {
    const r = await fetch('/studio/hunter', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(o) });
    if (r.status === 401) { location.replace('/studio/'); throw Error('צריך להיכנס מחדש'); }
    const j = await r.json(); if (!r.ok) throw Error(j.error || 'לא הצליח'); return j;
  };
  let tt; const toast = m => { $('toast').textContent = m; $('toast').hidden = false; clearTimeout(tt); tt = setTimeout(() => $('toast').hidden = true, 5000); };
  const can = d => !/^הוסר/.test(d.status), live = d => !/^(פורסם|הוסר)/.test(d.status), price = d => d.s === 'ksp' ? d.nis + ' ₪' : d.u + '$ (כ-' + d.ils + ' ₪)', cur = d => d.inPost || { p: d.s === 'ksp' ? d.nis : d.u, cp: d.cp, scp: d.scp };
  const card = d => {
    const x = open.has(d.n), im = /^\/studio\/i\/[0-9a-f]{24}$/.test(d.img) ? d.img : /^img\/[\w.-]+$/.test(d.img) ? '/studio/' + d.img : '';
    return `<article data-n="${d.n}">${im ? `<a href="${im}" target="_blank" aria-label="התמונה בגודל מלא"><img src="${im}" alt="" loading="lazy"></a>` : '<div class="no">אין תמונה</div>'}
<div class="b"><h3>${e(d.t)}</h3><p class="pr">${e(price(d))}</p><p class="tg"><b>${e(d.status)}</b><span>${e(SHOP[d.s] || d.s)}</span><span>מקור: ${e(d.src || 'לא נרשם')}</span><span>מספר ${d.n}</span></p>
<p class="cps"><span>קופון: <bdi>${e(d.cp || 'אין')}</bdi></span><span>קופון חנות: <bdi>${e(d.scp || 'אין')}</bdi></span></p>${d.checked ? `<p class="tg"><span>נבדק: ${e(d.checked)}${d.gone ? ', אזל' : ''}</span></p>` : ''}${d.delAsked ? `<p class="del">מחכה לאישור מחיקה של אולג${d.delAsked === true ? '' : ': ' + e(d.delAsked)}</p>` : ''}</div>
<div class="row"><button data-a="more" aria-expanded="${x}">${x ? 'סגירה' : can(d) ? 'פרטים ועריכה' : 'פרטים'}</button>${url(d.item) ? `<a class="btn" href="${e(d.item)}" target="_blank" rel="noopener noreferrer">דף המוצר</a>` : ''}${url(d.link) && d.link !== d.item ? `<a class="btn" href="${e(d.link)}" target="_blank" rel="noopener noreferrer">המקור</a>` : ''}</div>
${x ? `<div class="x">${[['why', 'למה זה שווה'], ['more', 'עוד פרטים'], ['ship', 'משלוח']].filter(k => d[k[0]]).map(k => `<p><b>${k[1]}:</b> ${e(d[k[0]])}</p>`).join('')}<p>${e(d.day)} ${e(d.h)}</p>
${can(d) ? `<p>${/^פורסם/.test(d.status) ? 'הדיל כבר פורסם. העדכון נשמר בדיל, והפוסט שיצא לא משתנה.' : /^מתוזמן/.test(d.status) ? 'הפוסט מתוזמן. שינוי לא נכנס לטקסט, ואולג מקבל סימון.' : /^(פוסט מוכן|בתיבת)/.test(d.status) ? 'לדיל יש פוסט. המחיר והקופון מתעדכנים גם בטקסט שלו.' : 'המחיר הסופי, אחרי הקופון.'}</p><form><label>${d.s === 'ksp' ? 'מחיר בשקלים' : 'מחיר בדולר'}<input name="p" inputmode="decimal" dir="ltr" required value="${e(cur(d).p)}"></label><label>קופון<input name="cp" dir="ltr" autocomplete="off" maxlength="60" value="${e(cur(d).cp)}"></label><label>קופון חנות<input name="scp" dir="ltr" autocomplete="off" maxlength="60" value="${e(cur(d).scp)}"></label><label${live(d) ? '' : ' hidden'}>מקור<select name="src">${[...new Set([d.src, ...SRC])].map(s => `<option${s === d.src ? ' selected' : ''}>${e(s)}</option>`).join('')}</select></label><button class="g">שמירה</button></form>
<div class="row"><button data-a="same">בדקתי, אין שינוי</button><button data-a="gone">המוצר אזל</button></div>
${!live(d) ? '' : d.delAsked ? '<button data-a="undel">ביטול בקשת המחיקה</button>' : '<div class="dl"><label>למה למחוק?<input name="why" maxlength="200"></label><button data-a="del">בקשת מחיקה מאולג</button></div>'}` : ''}</div>` : ''}</article>`;
  };
  const draw = () => {
    const q = $('q').value.trim().toLowerCase(), L = D.filter(d => (q ? true : F === 'live' ? live(d) : F === 'sent' ? /^פורסם/.test(d.status) : true) && (!q || String(d.n) === q || [d.t, d.cp, d.scp, d.src, d.item].join(' ').toLowerCase().includes(q)));
    document.querySelectorAll('[data-f]').forEach(b => b.setAttribute('aria-pressed', b.dataset.f === F)); $('cnt').textContent = L.length === 1 ? 'דיל אחד' : L.length + ' דילים';
    $('g').innerHTML = L.map(card).join('') || '<p>אין דילים להצגה.</p>';
  };
  const boardDraw = () => {
    if (!B) return; const li = (p, t) => `<li>${t ? `<time>${e(t)}</time>` : ''}<span>${e(p.t || 'דיל ' + p.n.join(', '))}</span>${p.share ? '<em>🪎 עם שורת שיתוף</em>' : ''}</li>`, sec = (h, L, f, no) => `<section><h2>${h} <small>${L.length}</small></h2>${L.length ? `<ul>${L.map(f).join('')}</ul>` : `<p>${no}</p>`}</section>`;
    $('bd').innerHTML = sec('מתוזמנים', B.scheduled, p => li(p, p.at), 'אין פוסט מתוזמן.') + sec('מוכנים לשליחה', B.ready, p => li(p), 'אין פוסט שמחכה.') + sec('יצאו בשבוע האחרון', B.sent, p => li(p, p.at), 'לא יצא כלום השבוע.')
      + `<section><h2>שורת השיתוף</h2><p>${B.share.next ? 'הפוסט הבא יוצא עם שורת השיתוף.' : `מאז הפעם האחרונה: ${B.share.since} פוסטים. השורה חוזרת בכל פוסט חמישי.`}</p><pre>${e(B.share.line)}</pre></section>${B.slots.length ? `<section><h2>שעות קבועות</h2><p dir="ltr">${B.slots.map(e).join(' · ')}</p></section>` : ''}<p>לקריאה בלבד. אולג מפרסם ומתזמן.</p>`;
  };
  const load = async () => { const [l, b] = await Promise.all([call({ do: 'list', days: 60, full: true }), call({ do: 'board' })]); D = l.deals; B = b; $('sub').textContent = 'סריקה אחרונה: ' + l.lastScan; draw(); boardDraw(); };
  const act = async (o, el) => { el.disabled = true; try { const r = (await call(o)).results[0]; if (!r.ok) throw Error(r.error); toast(r.note); await load(); } catch (x) { toast(x.message || 'אין חיבור'); el.disabled = false; } };
  document.querySelector('nav').onclick = v => { const t = v.target.closest('[data-t]')?.dataset.t; if (!t) return; tab = t; document.querySelectorAll('[data-t]').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === t)); $('deals').hidden = t !== 'deals'; $('bd').hidden = t !== 'board'; };
  $('fl').onclick = v => { const f = v.target.closest('[data-f]')?.dataset.f; if (f) { F = f; draw(); } }; $('q').oninput = draw;
  $('g').onclick = v => {
    const b = v.target.closest('[data-a]'); if (!b) return; const c = b.closest('[data-n]'), n = +c.dataset.n, a = b.dataset.a;
    if (a === 'more') { open.has(n) ? open.delete(n) : open.add(n); draw(); return document.querySelector(`[data-n="${n}"] [data-a=more]`)?.focus(); }
    if (a === 'same') return act({ do: 'edit', n, same: true }, b); if (a === 'gone') return act({ do: 'edit', n, gone: true }, b);
    if (a === 'undel') return act({ do: 'undel', n }, b);
    const w = c.querySelector('[name=why]'); if (w.value.trim().length < 3) { toast('צריך לכתוב סיבה'); return w.focus(); } act({ do: 'del', n, why: w.value }, b);
  };
  $('g').onsubmit = v => {
    v.preventDefault(); const f = v.target, n = +f.closest('[data-n]').dataset.n, d = D.find(x => x.n === n), p = Number(f.p.value.replace(',', '.').replace(/[$₪\s]/g, '')); if (!(p > 0)) return toast('המחיר צריך להיות מספר');
    // רק מה שהשתנה נשלח, כדי לא לדרוס שינוי של אולג בשדה אחר
    const o = { do: 'edit', n }, k = d.s === 'ksp' ? 'nis' : 'u'; if (p !== cur(d).p) o[k] = p; for (const x of live(d) ? ['cp', 'scp', 'src'] : ['cp', 'scp']) if (f[x].value.trim() !== (x === 'src' ? d.src : cur(d)[x])) o[x] = f[x].value.trim();
    if (Object.keys(o).length === 2) return toast('לא השתנה כלום'); act(o, f.querySelector('.g'));
  };
  $('rf').onclick = () => load().then(() => toast('עודכן'), x => toast(x.message)); $('out').onclick = async () => { try { await call({ do: 'logout' }); } catch {} location.replace('/studio/'); };
  load().catch(x => { $('g').textContent = x.message || 'הדילים לא נטענו. כדאי לרענן.'; });
})();
