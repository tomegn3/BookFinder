/* Librairies et bibliothèques autour d'un point. Module seul : aucun affichage, aucune clé, rien d'enregistré.
   - La position n'est demandée que par BL.position({accord:true}), à appeler quand la personne touche le bouton.
   - Au service part un point arrondi à 2 décimales : un carré d'environ 1 km, jamais l'adresse. La position exacte
     reste en mémoire vive et ne sert qu'à calculer les distances ici. Rayon demandé : 1 km de plus, pour compenser l'arrondi.
   - Le service ne reçoit ni le livre cherché, ni le nom, ni un identifiant. Il voit l'adresse IP et l'adresse du site.
   - Tout ce qu'il renvoie est douteux : nettoyé ici, et À ÉCHAPPER à l'affichage.
   Erreurs : e.code = accord, absent, refus, indispo, delaipos (position) ; ville (saisie non valide) ;
   reseau, delai, limite, panne (service) ; vide (aucun résultat) ; arret (recherche annulée). */
(function(){
const DEF={lieux:'https://photon.komoot.io/reverse',villes:'https://photon.komoot.io/api',delai:15000,delaiPos:10000,pause:60000,fetch:null,geo:null};
let C={...DEF},ctl=null,bloc=0,vu=null;
/* MAX : le service ne renvoie jamais plus de 50 lieux, les plus proches du point arrondi */
const RAYONS=[2,5,20],MAX=50,LONG=1e6;
const err=(code,x)=>{const e=new Error('BL_'+code);e.code=code;if(x)e.detail=String(x).slice(0,200);return e};
/* ----- texte reçu ----- */
const net=(s,n)=>typeof s==='string'||typeof s==='number'?[...String(s).replace(/[\u0000-\u001f\u007f-\u009f\u061c\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]+/g,' ').replace(/\s+/g,' ').trim()].slice(0,n).join(''):'';
/* liens : http et https seulement, sans identifiant caché avant un @ */
const site=s=>{let u=net(s,400).split(/;\s*(?=https?:|www\.)/i)[0].trim();if(/^www\./i.test(u))u='https://'+u;const m=/^https?:\/\/([a-z0-9.-]+\.[a-z0-9-]{2,})(:\d{1,5})?([\/?#][^\s<>"'`\\]*)?$/i.exec(u);return m&&u.length<=300?u:''};
const tel=s=>{const t=net(s,80).split(/[;,\/]/)[0],n=t.replace(/\(0\)/g,'').replace(/[\s.()-]/g,'');return/^\+?\d{6,15}$/.test(n)?n:''};
/* ----- distances ----- */
const bon=(a,o)=>typeof a==='number'&&typeof o==='number'&&isFinite(a)&&isFinite(o)&&Math.abs(a)<=90&&Math.abs(o)<=180;
const rond=p=>({lat:Math.round(p.lat*100)/100+0,lon:Math.round(p.lon*100)/100+0});
function dist(a,b){const r=Math.PI/180,x=Math.sin((b.lat-a.lat)*r/2),y=Math.sin((b.lon-a.lon)*r/2),h=x*x+Math.cos(a.lat*r)*Math.cos(b.lat*r)*y*y;return 12742e3*Math.asin(Math.min(1,Math.sqrt(h)))}
const texteD=(m,lg)=>{if(m<975)return Math.max(50,Math.round(m/50)*50)+' m';const k=m<9950?(m/1000).toFixed(1):String(Math.round(m/1000));return(lg==='en'?k:k.replace('.',','))+' km'};
/* ----- position : jamais au chargement, jamais gardée ----- */
function position(o){return new Promise((ok,non)=>{if(!o||o.accord!==true)return non(err('accord'));
 const g=C.geo||(typeof navigator!=='undefined'&&navigator.geolocation);if(!g||typeof isSecureContext!=='undefined'&&!isSecureContext&&!C.geo)return non(err('absent'));
 /* garde-fou : certains navigateurs ne répondent jamais. Long, car la personne lit la question de son téléphone. */
 let fini=0;const t=setTimeout(()=>fin(()=>non(err('delaipos'))),C.delaiPos+50000),fin=f=>{if(fini)return;fini=1;clearTimeout(t);f()};
 try{g.getCurrentPosition(p=>fin(()=>{const c=p&&p.coords;if(!c||!bon(c.latitude,c.longitude))return non(err('indispo'));ok({lat:c.latitude,lon:c.longitude,prec:c.accuracy>0?Math.round(c.accuracy):0})}),
  e=>fin(()=>non(err(e&&e.code===1?'refus':e&&e.code===3?'delaipos':'indispo'))),{enableHighAccuracy:false,timeout:C.delaiPos,maximumAge:60000})}catch(e){fin(()=>non(err('indispo',e)))}})}
/* ----- appel d'un service : une recherche à la fois, délai limite, pause après un refus pour excès ----- */
async function appel(url){if(!/^https:\/\//.test(url)&&!/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?\//.test(url))throw err('panne','adresse');
 if(Date.now()<bloc)throw err('limite');
 if(ctl)ctl.stop('arret');const a=typeof AbortController!=='undefined'?new AbortController():null;let coupe;
 const arret=new Promise((_,non)=>{coupe=c=>{non(err(c));if(a)a.abort()}}),moi={stop:coupe};ctl=moi;const t=setTimeout(()=>coupe('delai'),C.delai),f=C.fetch||((u,x)=>fetch(u,x));
 const va=async()=>{let r;try{r=await f(url,{credentials:'omit',cache:'no-store',referrerPolicy:'origin',signal:a?a.signal:undefined})}catch(e){throw err('reseau',e)}
  if(r.status===429){bloc=Date.now()+C.pause;throw err('limite')}
  if(!r.ok)throw err('panne',r.status);
  let s,d;try{s=await r.text()}catch(e){throw err('reseau',e)}
  if(s.length>LONG)throw err('panne','taille');try{d=JSON.parse(s)}catch(e){throw err('panne','format')}
  if(!d||!Array.isArray(d.features))throw err('panne','format');return d.features};
 try{return await Promise.race([va(),arret])}finally{clearTimeout(t);if(ctl===moi)ctl=null}}
/* ----- ville ou code postal, sans position. Une adresse avec un numéro de rue est refusée : elle n'a pas à partir. ----- */
const PUR=/^\d{4,5}$/,VIL=[PUR,/^\d{4,5} [^\d@]{2,60}$/,/^[^\d@]{2,60}( \d{1,5}(er|e|ème|eme)?)?$/i,/^[a-z]{1,2}\d[a-z\d]?( ?\d[a-z]{2})?$/i];
const villeOk=s=>{const t=net(s,80);return VIL.some(r=>r.test(t))&&!/[<>{}\\]/.test(t)&&/[\p{L}\d]/u.test(t)?t:''};
/* un code postal existe souvent dans plusieurs pays : ceux de la langue d'abord, et la personne choisit */
const PAYS={fr:['FR','BE','CH','LU','CA'],en:['GB','IE','US','CA','AU'],es:['ES','MX','AR','CO','CL'],de:['DE','AT','CH']};
async function ville(s,lg){const t=villeOk(s);if(!t)throw err('ville');
 const F=await appel(C.villes+'?q='+encodeURIComponent(t)+'&limit=10'+(['fr','en','de'].includes(lg)?'&lang='+lg:'')+(/\d/.test(t)?'':'&layer=city&layer=locality&layer=district'));
 const deja=new Set(),L=[],pr=PAYS[lg]||PAYS.fr;
 for(const f of F.slice(0,MAX)){const p=f&&f.properties,c=f&&f.geometry&&f.geometry.coordinates;if(!p||!Array.isArray(c)||!bon(c[1],c[0]))continue;
  if(PUR.test(t)&&net(p.postcode,12)!==t&&net(p.name,12)!==t)continue;
  const lieu=/^(place|boundary)$/.test(p.osm_key)&&!/^(postcode|postal_code)$/.test(p.osm_value),n=net(lieu&&p.name||p.city||p.name,80);if(!n)continue;
  const x=[...new Set([PUR.test(t)?t:'',net(p.state,60),net(p.country,60)])].filter(z=>z&&z!==n),k=(n+'|'+x.join('|')).toLowerCase(),r=pr.indexOf(p.countrycode);if(deja.has(k))continue;deja.add(k);L.push({nom:n,plus:x.join(', '),lat:c[1],lon:c[0],r:r<0?9:r})}
 if(!L.length)throw err('vide');return L.sort((a,b)=>a.r-b.r).slice(0,5).map(({r,...x})=>x)}
/* ----- librairies (et bibliothèques si bib) ----- */
const demande=(p,km,bib,lg)=>'?lat='+p.lat.toFixed(2)+'&lon='+p.lon.toFixed(2)+'&radius='+(km+1)+'&limit='+MAX+(['fr','en','de'].includes(lg)?'&lang='+lg:'')+'&include=osm.shop.books'+(bib?',osm.amenity.library':'');
const cle=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'');
function lieu(f,moi){const p=f&&f.properties,c=f&&f.geometry&&f.geometry.coordinates;if(!p||!Array.isArray(c)||!bon(c[1],c[0]))return null;
 const lib=p.osm_key==='shop'&&p.osm_value==='books';if(!lib&&!(p.osm_key==='amenity'&&p.osm_value==='library'))return null;
 const o={lat:c[1],lon:c[0]},g=p.extra&&typeof p.extra==='object'?p.extra:{};
 return{id:/^[NWR]$/.test(p.osm_type)&&Number.isSafeInteger(p.osm_id)?p.osm_type+p.osm_id:'',t:lib?'lib':'bib',nom:net(p.name,90),
  adr:[[net(p.housenumber,12),net(p.street||p.locality,80)].filter(Boolean).join(' '),[net(p.postcode,12),net(p.city,60)].filter(Boolean).join(' ')].filter(Boolean).join(', '),
  /* téléphone et site : le service public ne les donne pas aujourd'hui ; prêts s'il les ajoute */
  tel:tel(g.phone||g['contact:phone']),site:site(g.website||g['contact:website']),...o,d:dist(moi,o)}}
/* même nom et même sorte à moins de 150 m : un point et un bâtiment pour un seul commerce. On garde le plus proche, complété par l'autre. */
function unique(L){const R=[],M=new Map(),ids=new Set();for(const x of L.slice().sort((a,b)=>a.d-b.d||(a.id<b.id?-1:1))){if(x.id){if(ids.has(x.id))continue;ids.add(x.id)}const n=cle(x.nom),k=x.t+n,m=n&&(M.get(k)||[]).find(y=>dist(x,y)<150);
  if(m){for(const c of['adr','tel','site'])if(!m[c])m[c]=x[c];continue}const y={...x};R.push(y);if(n)M.set(k,(M.get(k)||[]).concat(y))}return R}
async function cherche(moi,o){o=o||{};if(!moi||!bon(moi.lat,moi.lon))throw err('indispo');const km=RAYONS.includes(o.rayon)?o.rayon:5,u=C.lieux+demande(rond(moi),km,!!o.bib,o.lg);
 /* même demande dans les 10 minutes : pas de nouvel appel */
 let F=vu&&vu.u===u&&Date.now()-vu.t<6e5?vu.F:null;if(!F){F=await appel(u);vu={u,t:Date.now(),F}}
 const L=unique(F.slice(0,MAX).map(f=>lieu(f,moi)).filter(x=>x&&x.d<=km*1000));
 if(!L.length)throw err('vide');return{L,rayon:km,partiel:F.length>=MAX}}
/* lien vers un plan : il porte le lieu choisi, jamais la position de la personne */
const plan=x=>'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(x.nom&&x.adr?x.nom+', '+x.adr:x.lat.toFixed(5)+','+x.lon.toFixed(5));
window.BL={RAYONS,position,ville,villeOk,cherche,texteD,plan,rond,dist,unique,
 /* annule la recherche en cours et vide la mémoire vive : à appeler en quittant l'écran */
 oublie(){if(ctl)ctl.stop('arret');ctl=null;vu=null},
 /* réglages, surtout pour les essais : {lieux, villes, delai, fetch, geo…}. Sans argument : retour à l'origine. */
 regle(o){C=o?{...C,...o}:{...DEF};bloc=0;vu=null}};
})();
