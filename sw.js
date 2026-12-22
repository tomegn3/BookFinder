/* Bookfinder hors connexion. Toujours Internet d'abord : la copie locale ne sert que sans réseau.
   Ne lit et n'écrit aucune donnée de la bibliothèque. Le numéro doit suivre version.json. */
const V='bookfinder-2026-12-22-55';
const F=['./','index.html','app.html','recherche.html','tarifs.html','aide.html','liste.html','site.css','site.js','offres.json','storage.js','fiches.js','synchro.js','scan.js','qr.js','pdf.js','partage.js','amis.js','foyer.js','vitrine.js','vitrine.html','messages.js','questions.js','profil.js','proches.js','nouveautes.js','carte.js','auto-refresh.js','manifest.webmanifest','icone-180.png','icone-192.png','icone-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('bookfinder-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
/* Couvertures d'Open Library : chaque image passe par deux détours (2 à 3 s). Une fois vue, elle est gardée ici.
   « Pas d'image » est retenu 7 jours ; une image est relue en arrière-plan après 30 jours. Les autres sites ont leurs propres règles de conservation. */
const C='couvertures-1',MAXC=4000,J=864e5,enC=new Map();
const prend=k=>{let p=enC.get(k);if(!p){p=prend1(k).finally(()=>enC.delete(k));enC.set(k,p)}return p.then(x=>x.clone())};
async function prend1(k){const p=await fetch(k,{mode:'cors',credentials:'omit'}),c=await caches.open(C),x={'x-d':String(Date.now())};
 const garde=async n=>{try{await c.put(k,n.clone());if(Math.random()<.02){const L=await c.keys();await Promise.all(L.slice(0,Math.max(0,L.length-MAXC)).map(q=>c.delete(q)))}}catch(e){}return n};
 if(p.status===404)return garde(new Response('',{status:200,headers:{...x,'x-n':'1'}})).then(()=>new Response('',{status:404}));
 const t=p.headers.get('content-type')||'';if(!p.ok||!/^image\//.test(t))return p;
 return garde(new Response(await p.blob(),{headers:{...x,'content-type':t}}))}
async function couv(e,r){try{const m=await (await caches.open(C)).match(r.url);
  if(m){const age=Date.now()-(+m.headers.get('x-d')||0);if(!m.headers.get('x-n')){if(age>30*J)e.waitUntil(prend(r.url).catch(()=>{}));return m}if(age<7*J)return new Response('',{status:404})}
  return await prend(r.url)}catch(x){return fetch(r)}}
/* Couvertures réduites de la BnF (nouveautés) : gardées 30 jours, 40 au plus, pour ne pas la solliciter à chaque ouverture.
   La réponse est opaque : l'appli efface elle-même une image illisible. */
const CB='couvertures-bnf-1',DB='couvertures-bnf-dates';
async function couvB(r){const c=await caches.open(CB),d=await caches.open(DB),m=await c.match(r.url),t=m&&await d.match(r.url),age=t?Date.now()-(+await t.text()):1/0;if(m&&age<30*J)return m;
 const p=await fetch(r);try{await c.put(r.url,p.clone());await d.put(r.url,new Response(String(Date.now())));const L=await c.keys();for(const q of L.slice(0,Math.max(0,L.length-40))){await c.delete(q);await d.delete(q)}}catch(e){}return p}
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);
 if(r.method==='GET'&&u.hostname==='catalogue.bnf.fr'&&u.pathname==='/couverture'&&u.searchParams.has('largeur')){e.respondWith(couvB(r).catch(()=>fetch(r)));return}
 if(r.method==='GET'&&u.hostname==='covers.openlibrary.org'&&u.protocol==='https:'){e.respondWith(couv(e,r));return}
 if(r.method!=='GET'||u.origin!==location.origin||/\/version\.json$/.test(u.pathname))return;
 const cle=u.origin+u.pathname,garde=F.some(x=>new URL(x,location).href===cle);
 e.respondWith(fetch(r).then(p=>{if(garde&&p.ok&&!p.redirected){const q=p.clone();e.waitUntil(caches.open(V).then(c=>c.put(cle,q)).catch(()=>{}))}return p}).catch(async x=>{const c=await caches.open(V),m=await c.match(r,{ignoreSearch:true})||(r.mode==='navigate'?await c.match('app.html'):null);if(m)return m;throw x}))});
