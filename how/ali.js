/* סרטון "איך מממשים קופון בעלי אקספרס". נטען רק בלחיצה.
   בכל דף דיל מעלי אקספרס עם קופון מוסיפים לפני </body>: <script src="/how/ali.js" defer></script> */
(function(){
  var V='/how/aliexpress-coupon-1.mp4',P='/how/aliexpress-coupon-1.jpg';
  var st=document.createElement('style');
  st.textContent='.hv-b{background:none;border:1px solid #6b5a2c;color:#f6f1e6;font:700 16px/1.3 system-ui,sans-serif;padding:10px 18px;border-radius:10px;cursor:pointer;-webkit-tap-highlight-color:transparent}.hv-b:active{background:#2a2110}.hv-b i{font-style:normal;color:#f2b51d;margin-inline-end:8px}.hv{width:100%;max-width:340px;aspect-ratio:9/16;border-radius:14px;background:#000;display:block}';
  document.head.appendChild(st);
  var b=document.createElement('button');
  b.type='button';b.className='hv-b';b.innerHTML='<i aria-hidden="true">▶</i>איך מממשים? סרטון קצר';
  var at=document.getElementById('msg')||document.getElementById('go');   // צמוד לכפתור הראשי
  if(at)at.insertAdjacentElement('afterend',b);else document.body.appendChild(b);
  b.addEventListener('click',function(){
    var v=document.createElement('video'),blob=false;
    v.className='hv';v.controls=true;v.playsInline=true;v.setAttribute('playsinline','');v.preload='auto';v.poster=P;
    v.setAttribute('aria-label','סרטון: איך מממשים קופון בעלי אקספרס');
    v.addEventListener('error',function(){            // דפדפן שלא מצליח לנגן ישירות: מורידים את הקובץ ומנגנים מקומית
      if(blob)return;blob=true;
      fetch(V).then(function(r){if(!r.ok)throw 0;return r.blob()}).then(function(x){v.src=URL.createObjectURL(x);return v.play()}).catch(function(){});
    });
    v.src=V;b.replaceWith(v);
    var p=v.play();if(p&&p.catch)p.catch(function(){});
    v.scrollIntoView({behavior:'smooth',block:'center'});
    addEventListener('pagehide',function(){v.pause()});
  });
})();
