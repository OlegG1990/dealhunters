// התראות בלבד. אין שמירה של דפים, אז הסטודיו תמיד נטען מהרשת
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('push',e=>{let d={};try{d=e.data.json()}catch(x){}
 e.waitUntil(self.registration.showNotification(d.t||'יש עדכון בסטודיו',{body:d.b||'',tag:d.g||'dh',icon:'/studio/icon2.png',lang:'he',dir:'rtl'}))});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(L=>{const c=L.find(x=>new URL(x.url).pathname.startsWith('/studio'));return c?c.focus():self.clients.openWindow('/studio/')}))});
