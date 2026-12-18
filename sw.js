/* Bookfinder hors connexion. Toujours Internet d'abord : la copie locale ne sert que sans réseau.
   Ne lit et n'écrit aucune donnée de la bibliothèque. Le numéro doit suivre version.json. */
const V='bookfinder-2026-12-18-10';
const F=['./','index.html','app.html','recherche.html','storage.js','fiches.js','synchro.js','scan.js','qr.js','auto-refresh.js','manifest.webmanifest','icone-180.png','icone-192.png','icone-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('bookfinder-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);
 if(r.method!=='GET'||u.origin!==location.origin||/\/version\.json$/.test(u.pathname))return;
 const cle=u.origin+u.pathname,garde=F.some(x=>new URL(x,location).href===cle);
 e.respondWith(fetch(r).then(p=>{if(garde&&p.ok&&!p.redirected){const q=p.clone();e.waitUntil(caches.open(V).then(c=>c.put(cle,q)).catch(()=>{}))}return p}).catch(async x=>{const c=await caches.open(V),m=await c.match(r,{ignoreSearch:true})||(r.mode==='navigate'?await c.match('app.html'):null);if(m)return m;throw x}))});
