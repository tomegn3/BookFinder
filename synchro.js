/* Synchronisation facultative entre appareils (Firebase, appels directs, sans bibliothèque externe).
   Sans réglage (CFG vide) ou sans connexion, ce fichier ne fait rien : Bookfinder reste comme avant.
   Compte : biblio/{uid} = toute la bibliothèque en un document ; biblio/{uid}/photos/{id} = photos prises par l’utilisateur.
   Au-delà de 1 Mo, le document devient un sommaire {f:2,b,lots,favs} et les fiches vont dans photos/lot-{empreinte} (mêmes droits d’accès, donc mêmes règles).
   Sommaire, lots nouveaux et lots périmés sont écrits en une seule opération : tout passe ou rien ne passe. */
(function(){
const CFG=Object.assign({key:'',project:'',auth:'https://identitytoolkit.googleapis.com/v1',tok:'https://securetoken.googleapis.com/v1',fs:'https://firestore.googleapis.com/v1'},{key:'AIzaSyD-S3rX6bV8V13TFS_JLgtv1fxTLxlLYOg',project:'bookfinder-synchro'});
const K='bf3',ST='bf3_synchro',AV='bf3_avant_synchro',AVI='bf3_avant_synchro_grand',PARTS=['fu','sh','it','ev','wi'],FMT=2,MAXO=1000000,PETIT=700000,MAXE=9500000;
const get=k=>{try{return localStorage.getItem(k)}catch(e){return null}},set=(k,v)=>{try{localStorage.setItem(k,v);return true}catch(e){return false}},del=k=>{try{localStorage.removeItem(k)}catch(e){}};
const pj=r=>{try{const d=JSON.parse(r);return d&&typeof d==='object'&&!Array.isArray(d)?d:null}catch(e){return null}};
/* dernier état commun : avec les réglages s'il est petit, sinon dans la grande mémoire sous le nom e.bi (copie de travail : mem) */
let mem={};
const etat=()=>{const e=pj(get(ST))||{};if(e.bi&&mem.bi===e.bi)e.base=mem.base;return e},garde=e=>{const o=Object.assign({},e);if(o.bi)delete o.base;if(!set(ST,window.BF.court(JSON.stringify(o))))throw err('plein')};
const grand=window.BF.grand;
async function charge(){const e=etat();if(!e.bi||e.base)return;let b=null;try{b=pj(await grand.lit(e.bi))}catch(x){throw err('panne')}const f=etat();if(f.bi!==e.bi)return;if(b)mem={bi:e.bi,base:part(b)};else{delete f.bi;garde(f)}}
/* le nouvel état est écrit sous un nouveau nom avant que les réglages le désignent : une coupure laisse l'ancien, jamais un mélange */
async function gardeB(id,base,plus){let bi='',d=base||null;const e0=etat();
 if(d){if(e0.bi&&e0.base&&(e0.base===d||pareil(e0.base,d))){bi=e0.bi;d=e0.base}else{const s=JSON.stringify(part(d));if(s.length>window.BF.GROS){bi='commun-'+Date.now().toString(36)+Math.random().toString(36).slice(2,8);try{await grand.met(bi,s)}catch(x){bi=''}}}}
 const f=etat();if(f.uid!==id)return false;const vieux=f.bi;delete f.base;delete f.bi;Object.assign(f,plus);if(bi){mem={bi,base:d};f.bi=bi}else if(d)f.base=d;garde(f);
 if(vieux&&vieux!==bi)grand.ote(vieux).catch(()=>{});return true}
const err=(c,m)=>Object.assign(new Error(m||c),{c});
const canon=v=>JSON.stringify(v,(k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(y=>[y,x[y]])):x);
const same=(a,b)=>canon(a)===canon(b);
const cle=x=>x&&x.id!==undefined?x.id:canon(x),carte=a=>new Map((a||[]).map(x=>[cle(x),x]));
/* même contenu, quel que soit l’ordre */
const pareil=(a,b)=>PARTS.every(p=>{const A=carte(a[p]),B=carte(b[p]);return A.size===B.size&&[...A].every(([k,v])=>B.has(k)&&same(v,B.get(k)))})&&same([...(a.favs||[])].sort(),[...(b.favs||[])].sort());
const copie=x=>JSON.parse(JSON.stringify(x));

/* ----- photos : remplacées par une référence courte, envoyées à part ----- */
const refs=new Map(),phs=new Map();
function h96(s){let a=0xdeadbeef,b=0x41c6ce57,c=0x9e3779b9;for(let i=0;i<s.length;i++){const x=s.charCodeAt(i);a=Math.imul(a^x,2654435761);b=Math.imul(b^x,1597334677);c=Math.imul(c^x,3266489909)}
 const h=x=>((x^x>>>15)>>>0).toString(36);return s.length.toString(36)+'x'+h(a)+'x'+h(b)+'x'+h(c)}
function empr(s){let r=refs.get(s);if(r)return r;r='ph:'+h96(s);refs.set(s,r);phs.set(r,s);return r}
const part=d=>{const o={};PARTS.forEach(p=>{o[p]=Array.isArray(d&&d[p])?d[p]:[]});o.favs=Array.isArray(d&&d.favs)?d.favs:[];return o};
const serre=d=>{const o=copie(part(d));['it','wi'].forEach(p=>o[p].forEach(i=>{if(typeof i.cover==='string'&&i.cover.startsWith('data:'))i.cover=empr(i.cover)}));return o};
const ouvre=d=>{const o=copie(d);['it','wi'].forEach(p=>o[p].forEach(i=>{if(phs.has(i.cover))i.cover=phs.get(i.cover)}));return o};
const photos=d=>new Set(d.it.concat(d.wi).map(i=>i.cover).filter(c=>typeof c==='string'&&c.startsWith('ph:')));

/* ----- réunion : B = dernier état commun, L = cet appareil, R = le compte ----- */
const LIEU=['status','who','since','due','shelf','slot'];
const dern=(d,id)=>d.ev.reduce((m,e)=>e.item===id&&String(e.d||'')>m?String(e.d):m,'');
const pris=(o,ks)=>ks.map(k=>o&&o[k]);
function champs(b,l,r,B,L,R){const o={},ks=new Set([...Object.keys(r),...Object.keys(l)]);b=b||{};
 const lc=!same(pris(l,LIEU),pris(b,LIEU)),rc=!same(pris(r,LIEU),pris(b,LIEU)),moi=lc&&(!rc||dern(L,l.id)>=dern(R,r.id)),grp=B?moi?l:r:null;
 ks.forEach(k=>{let v;if(grp&&LIEU.includes(k)&&'status' in l)v=grp[k];else v=same(l[k],b[k])?r[k]:l[k];if(v!==undefined)o[k]=v});return o}
function reunir3(B,L,R){const M={},garde2=[];
 PARTS.forEach(p=>{const b=carte(B[p]),l=carte(L[p]),r=carte(R[p]),out=[];
  new Set([...l.keys(),...r.keys()]).forEach(k=>{const x=b.get(k),y=l.get(k),z=r.get(k);
   if(y&&z)out.push(same(y,z)?y:champs(x,y,z,p==='it'&&B,L,R));
   else if(y||z){const q=y||z;if(!x)out.push(q);else if(p==='it'){const D=y?L:R,ev=d=>d.ev.filter(e=>e.item===k);if(!same(q,x)||!same(ev(D),ev(B))){out.push(q);garde2.push([k,D])}}else if(!same(q,x))out.push(q)}});
  M[p]=out});
 M.favs=[...new Set([...L.favs,...R.favs])].filter(f=>{const b=B.favs.includes(f),l=L.favs.includes(f),r=R.favs.includes(f);return b?l&&r:l||r});
 garde2.forEach(([k,D])=>{const ids=new Set(M.ev.map(cle));D.ev.forEach(e=>{if(e.item===k&&!ids.has(cle(e)))M.ev.push(e)});if(D.favs.includes(k)&&!M.favs.includes(k))M.favs.push(k)});
 const a=new Set(M.it.map(i=>i.id)),av=new Set(B.it.map(i=>i.id));M.ev=M.ev.filter(e=>a.has(e.item)||!av.has(e.item));M.favs=M.favs.filter(f=>a.has(f));
 return range(M,[L,R,B],R)}
/* étagère disparue mais encore utilisée : rétablie ; deux livres à la même place : le premier arrivé sur le compte la garde */
function range(M,src,R){const bouge=[],sh=new Map(M.sh.map(s=>[s.id,s])),fu=new Set(M.fu.map(f=>f.id));
 const remet=id=>{if(sh.has(id))return;for(const d of src){const s=d.sh.find(x=>x.id===id);if(s){M.sh.push(s);sh.set(id,s);break}}};
 M.it.forEach(i=>{if(i.shelf)remet(i.shelf)});
 M.sh.forEach(s=>{if(fu.has(s.f))return;for(const d of src){const f=d.fu.find(x=>x.id===s.f);if(f){M.fu.push(f);fu.add(f.id);break}}});
 const ici=i=>i.shelf+'/'+i.slot,deja=d=>{const n=new Map();d.it.forEach(i=>{if(i.status==='in')n.set(ici(i),(n.get(ici(i))||[]).concat(i.id))});return n},anc=src.slice(0,2).map(deja),rr=new Map(R.it.map(i=>[i.id,i]));
 const occ=new Map();M.it.filter(i=>i.status==='in'&&i.shelf).sort((a,b)=>{const f=i=>{const x=rr.get(i.id);return x&&x.status==='in'&&ici(x)===ici(i)?0:1};return f(a)-f(b)||(a.id<b.id?-1:1)}).forEach(i=>{const k=ici(i),o=occ.get(k);
  if(!o){occ.set(k,[i.id]);return}
  if(anc.some(n=>{const g=n.get(k)||[];return g.includes(i.id)&&o.some(x=>g.includes(x))})){o.push(i.id);return}
  const s=sh.get(i.shelf),libre=n=>!occ.has(i.shelf+'/'+n)&&!M.it.some(x=>x!==i&&x.shelf===i.shelf&&x.slot===n&&(x.status==='in'||x.status==='lent'||x.status==='reading'));let n=1;while(!libre(n))n++;
  const j=M.it.indexOf(i),c=Object.assign({},i,{slot:n});M.it[j]=c;occ.set(ici(c),[c.id]);bouge.push({t:c.title,id:c.id});
  if(s&&n>s.cap){const q=M.sh.indexOf(s),s2=Object.assign({},s,{cap:n});M.sh[q]=s2;sh.set(s.id,s2)}});
 M.bouge=bouge;return M}
/* première fois : on reconnaît les mêmes meubles et les mêmes livres, même saisis séparément */
const plis=new Map(),pli=s=>{s=String(s==null?'':s);let r=plis.get(s);if(r===undefined){r=s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();if(plis.size>60000)plis.clear();plis.set(s,r)}return r};
function premier(L,R){L=copie(L);const idm=new Map(),nums=new Map(),num=x=>{x=String(x||'');let r=nums.get(x);if(r===undefined)nums.set(x,r=x.replace(/[^0-9Xx]/g,'').toUpperCase());return r};
 const paires=(a,b,f)=>{const ia=new Set(a.map(y=>y.id)),ib=new Set(b.map(y=>y.id)),libres=new Set(b.filter(x=>!ia.has(x.id)));const m=new Map(a.filter(x=>ib.has(x.id)).map(x=>[x,x.id]));f.forEach(g=>a.forEach(x=>{if(m.has(x))return;for(const y of libres)if(g(x,y)){m.set(x,y.id);libres.delete(y);return}}));return m};
 const vide=f=>pli(f.name)==='ma bibliotheque'&&!L.it.some(i=>L.sh.some(s=>s.id===i.shelf&&s.f===f.id));
 const mf=paires(L.fu,R.fu,[(x,y)=>pli(x.name)===pli(y.name)&&pli(x.room)===pli(y.room),(x,y)=>pli(x.name)===pli(y.name)&&(!pli(x.room)||!pli(y.room))]);
 if(R.fu.length)L.fu=L.fu.filter(f=>{if(mf.has(f)||!vide(f))return true;L.sh=L.sh.filter(s=>s.f!==f.id);return false});
 const fid=new Map([...mf].map(([x,v])=>[x.id,v]));L.fu.forEach(f=>{f.id=fid.get(f.id)||f.id});L.sh.forEach(s=>{s.f=fid.get(s.f)||s.f});
 const ms=paires(L.sh,R.sh,[(x,y)=>x.f===y.f&&x.lv===y.lv]),sid=new Map([...ms].map(([x,v])=>[x.id,v]));
 L.sh.forEach(s=>{s.id=sid.get(s.id)||s.id;const r=R.sh.find(y=>y.id===s.id);if(r){s.f=r.f;s.lv=r.lv;s.cap=Math.max(s.cap,r.cap);r.cap=s.cap}});
 L.it.forEach(i=>{i.shelf=sid.get(i.shelf)||i.shelf});
 const id2=(x,y)=>(x.kind||'book')===(y.kind||'book')&&(()=>{const a=num(x.isbn),b=num(y.isbn);if(a&&b)return a===b;return pli(x.title)===pli(y.title)&&(pli(x.author)===pli(y.author)||!pli(x.author)||!pli(y.author))})();
 const ici=(x,y)=>id2(x,y)&&x.shelf===y.shelf&&x.slot===y.slot,mi=paires(L.it,R.it,[ici,id2]);mi.forEach((v,x)=>idm.set(x.id,v));
 L.it.forEach(i=>{i.id=idm.get(i.id)||i.id});L.ev.forEach(e=>{e.item=idm.get(e.item)||e.item});L.favs=L.favs.map(f=>idm.get(f)||f);
 const mw=paires(L.wi,R.wi,[(x,y)=>pli(x.title)===pli(y.title)&&pli(x.author)===pli(y.author)]);mw.forEach((v,x)=>{x.id=v});
 const M=part({});['fu','sh','wi'].forEach(p=>{const r=carte(R[p]);M[p]=R[p].concat(L[p].filter(x=>!r.has(x.id)))});
 const li=new Map(L.it.map(i=>[i.id,i]));
 M.it=R.it.map(r=>{const l=li.get(r.id);if(!l)return r;const moi=dern(L,l.id)>dern(R,r.id),a=moi?l:r,b=moi?r:l,o=Object.assign({},b,a);Object.keys(b).forEach(k=>{if(!LIEU.includes(k)&&(o[k]===''||o[k]===0||o[k]==null))o[k]=b[k]});LIEU.forEach(k=>{if(a[k]===undefined)delete o[k];else o[k]=a[k]});return o}).concat((ir=>L.it.filter(i=>!ir.has(i.id)))(new Set(R.it.map(r=>r.id))));
 const ev=new Map();R.ev.concat(L.ev).forEach(e=>{const k=e.item+'|'+e.k+'|'+e.d;if(!ev.has(k))ev.set(k,e)});const ie=new Set();M.ev=[...ev.values()].filter(e=>e.id===undefined||!ie.has(e.id)&&ie.add(e.id));
 M.favs=[...new Set(R.favs.concat(L.favs))];
 const m=range(M,[L,R],R);m.memes=mi.size;return m}

/* ----- service ----- */
let jeton=null;
async function appel(u,o){const c=new AbortController(),t=setTimeout(()=>c.abort(),12000+Math.min(240000,(o&&o.body?o.body.length:0)/25));let r;try{r=await fetch(u,Object.assign({signal:c.signal,cache:'no-store'},o));const x=await r.text();return{s:r.status,j:pj(x)||{},x}}catch(e){throw err('reseau')}finally{clearTimeout(t)}}
const post=(u,b,h)=>appel(u,{method:'POST',headers:Object.assign({'Content-Type':'application/json'},h),body:JSON.stringify(b)});
async function connecte(email,mdp){const r=await post(CFG.auth+'/accounts:signInWithPassword?key='+CFG.key,{email,password:mdp,returnSecureToken:true});
 if(r.s!==200){const m=String(r.j.error&&r.j.error.message||'');throw err(/INVALID_LOGIN|EMAIL_NOT_FOUND|INVALID_PASSWORD|INVALID_EMAIL|MISSING_/.test(m)?'mdp':/TOO_MANY/.test(m)?'essais':/USER_DISABLED/.test(m)?'acces':'panne')}
 jeton={t:r.j.idToken,f:Date.now()+(+r.j.expiresIn||3600)*1000,uid:r.j.localId};const e=etat();garde(e.uid===r.j.localId?Object.assign(e,{rt:r.j.refreshToken,email:r.j.email||email,pb:''}):{uid:r.j.localId,email:r.j.email||email,rt:r.j.refreshToken})}
async function oubli(email){const r=await post(CFG.auth+'/accounts:sendOobCode?key='+CFG.key,{requestType:'PASSWORD_RESET',email},{'X-Firebase-Locale':'fr'});if(r.s!==200&&!/EMAIL_NOT_FOUND/.test(String(r.j.error&&r.j.error.message)))throw err(/INVALID_EMAIL|MISSING/.test(String(r.j.error&&r.j.error.message))?'mdp':'panne')}
async function clef(neuf){const e=etat();if(!e.rt)throw err('session');if(jeton&&jeton.uid===e.uid&&!neuf&&jeton.f-Date.now()>120000)return jeton.t;
 const r=await appel(CFG.tok+'/token?key='+CFG.key,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'grant_type=refresh_token&refresh_token='+encodeURIComponent(e.rt)});
 if(r.s===400||r.s===401||r.s===403)throw err('session');if(r.s!==200)throw err('panne');
 const f=etat();if(f.uid!==e.uid)throw err('arret');if(r.j.refresh_token&&r.j.refresh_token!==f.rt){f.rt=r.j.refresh_token;garde(f)}
 jeton={t:r.j.id_token,f:Date.now()+(+r.j.expires_in||3600)*1000,uid:e.uid};return jeton.t}
const doc=p=>'projects/'+CFG.project+'/databases/(default)/documents/biblio/'+p;
/* Chantier 50 : foyer partagé. Un membre synchronise la bibliothèque du créateur (biblio/{créateur}) ; e.fo = créateur, e.fn = son prénom */
const cible=()=>{const e=etat();return e.fo||e.uid},RAC=()=>'projects/'+CFG.project+'/databases/(default)/documents';
async function fs(path,o){for(let k=0;;k++){const t=await clef(k>0),r=await appel(CFG.fs+'/'+path,Object.assign({},o,{headers:Object.assign({Authorization:'Bearer '+t},o&&o.body?{'Content-Type':'application/json'}:{})}));
 if(r.s===401&&!k)continue;if(r.s===401)throw err('session');if(r.s===403)throw err('acces');if(r.s===429)throw err('quota');if(r.s>=500)throw err('panne');return r}}
/* ----- lots : les fiches réparties par identifiant ; un lot porte l'empreinte de son contenu, un lot inchangé ne voyage donc jamais ----- */
const TAILLES=[16,32,64,128,240],NL='/photos/lot-';let vus=new Map(),dernier={};
const seau=(k,n)=>{let h=2166136261;k=String(k);for(let i=0;i<k.length;i++)h=Math.imul(h^k.charCodeAt(i),16777619);return((h^h>>>15)>>>0)%n};
const tri=(a,b)=>{const x=cle(a),y=cle(b);return typeof x==='number'&&typeof y==='number'?x-y:String(x)<String(y)?-1:1};
function decoupe(d,n){const B=Array.from({length:n},()=>({}));PARTS.forEach(p=>d[p].forEach(x=>{const b=B[seau(p==='ev'&&x.item!==undefined?x.item:cle(x),n)];(b[p]=b[p]||[]).push(x)}));
 const m=new Map();B.forEach(b=>{if(!Object.keys(b).length)return;Object.values(b).forEach(a=>a.sort(tri));const s=canon(b);m.set(h96(s),s)});return m}
function lots(d,n0){const nb=PARTS.reduce((s,p)=>s+d[p].length,0);let k=n0&&nb/n0<=400&&(nb/n0>=20||n0===16)?TAILLES.indexOf(n0):-1;if(k<0){k=TAILLES.findIndex(n=>nb/n<=150);if(k<0)k=TAILLES.length-1}
 for(;;k++){const n=TAILLES[k],m=decoupe(d,n);if(![...m.values()].some(s=>poids(s)>900000))return{n,m};if(k===TAILLES.length-1)throw err('gros')}}
const poids=s=>new Blob([s]).size;
async function lire(uid,base){const r=await fs(doc(uid));if(r.s===404)return null;if(r.s!==200)throw err('panne');const f=r.j.fields||{},d=pj(f.d&&f.d.stringValue),v=r.j.updateTime;if(d&&d.f>FMT)throw err('version');
 if(d&&d.f===2){if(!Array.isArray(d.lots)||!TAILLES.includes(d.b)||!d.lots.every(x=>/^[a-z0-9]+$/.test(x)))throw err('abime');
  if(dernier.uid===uid&&dernier.v===v&&dernier.raw===get(K)&&base)return{meme:true};
  if(base&&d.lots.some(h=>!vus.has(h)))decoupe(part(base),d.b).forEach((s,h)=>vus.set(h,s));
  const m=new Map(),faut=[];d.lots.forEach(h=>vus.has(h)?m.set(h,vus.get(h)):faut.push(h));let parti=false;
  await Promise.all([0,1,2,3,4,5].map(async()=>{while(faut.length&&!parti){const h=faut.shift(),q=await fs(doc(uid)+NL+h);if(q.s===404){parti=true;return}const s=q.s===200&&q.j.fields&&q.j.fields.d&&q.j.fields.d.stringValue;if(typeof s!=='string')throw err('panne');if(h96(s)!==h)throw err('abime');m.set(h,s)}}));
  if(parti)return{relire:true};
  const o=part({favs:d.favs});d.lots.forEach(h=>{const b=pj(m.get(h));PARTS.forEach(p=>{if(b&&b[p])o[p]=o[p].concat(b[p])})});PARTS.forEach(p=>o[p].sort(tri));vus=m;
  if(o.it.length!==+(f.n&&f.n.integerValue)||!window.BF.check(JSON.stringify(o)))throw err('abime');return{d:o,v,b:d.b,lots:d.lots}}
 if(!d||!window.BF.check(JSON.stringify(part(d))))throw err('abime');return{d:part(d),v}}
async function ecrire(uid,d,R){const P=part(d),s=JSON.stringify(Object.assign({f:1},P)),g=poids(s),av=R&&R.lots||[],col='projects/'+CFG.project+'/databases/(default)/documents:commit';let corps=s,neuf=new Map(),b=0;
 if(g>MAXO||av.length&&g>PETIT){const q=lots(P,R&&R.b);neuf=q.m;b=q.n;corps=JSON.stringify({f:2,b,lots:[...neuf.keys()],favs:P.favs})}
 const la=new Set(av),W=[{update:{name:doc(uid),fields:{d:{stringValue:corps},n:{integerValue:String(P.it.length)}}},currentDocument:R?{updateTime:R.v}:{exists:false}}];
 neuf.forEach((x,h)=>{if(!la.has(h))W.push({update:{name:doc(uid)+NL+h,fields:{d:{stringValue:x}}}})});av.forEach(h=>{if(!neuf.has(h))W.push({delete:doc(uid)+NL+h})});
 const body=JSON.stringify({writes:W});if(b&&poids(body)>MAXE)throw err('gros');
 const r=await fs(col,{method:'POST',body});
 if(r.s===200){if(b)vus=neuf;return true}const c=r.j.error&&r.j.error.status;if(r.s===409||c==='FAILED_PRECONDITION'||c==='NOT_FOUND'&&R)return false;throw err('panne')}
/* compte gratuit : 30 photos au plus sur le compte ; les autres restent sur l'appareil */
const MAXPH=30;
async function envoiePhotos(uid,M,R){const la=R?photos(R):new Set();let nb=la.size;for(const p of photos(M)){if(la.has(p)||!phs.has(p))continue;if(nb>=MAXPH)continue;nb++;const n=doc(uid)+'/photos/'+p.slice(3),r=await fs('projects/'+CFG.project+'/databases/(default)/documents:commit',{method:'POST',body:JSON.stringify({writes:[{update:{name:n,fields:{d:{stringValue:phs.get(p)}}}}]})});if(r.s!==200)throw err('panne')}}
async function prendPhotos(uid,R){for(const p of photos(R)){if(phs.has(p))continue;const r=await fs(doc(uid)+'/photos/'+p.slice(3));const v=r.s===200&&r.j.fields&&r.j.fields.d&&r.j.fields.d.stringValue;if(v&&v.startsWith('data:image/')){phs.set(p,v);refs.set(v,p)}else if(r.s!==404&&r.s!==200)throw err('panne')}}

/* ----- un passage complet ----- */
let choix=null,encours=null,encore=false,etape='';
const local=()=>{const raw=get(K),d=raw===null?{}:pj(raw);if(!d||window.BF.unreadable()||raw!==null&&!window.BF.check(JSON.stringify(Object.assign({},part(d)))))throw err('local');return{raw,d,c:serre(d)}};
const perdus=(a,b)=>{const s=new Set(b.it.map(i=>i.id));return a.it.filter(i=>!s.has(i.id)).length},masse=(n,t)=>n>=5&&n*2>=t||n>=2&&n===t;
const sauve=async raw=>{if(raw===null)return;const d=new Date().toISOString(),s=window.BF.court(JSON.stringify({d,raw}));
 if(s.length<=window.BF.GROS&&set(AV,s)){if(get(AVI)!==null){del(AVI);grand.ote('avant-synchro').catch(()=>{})}return}
 try{await grand.met('avant-synchro',raw);if(await grand.lit('avant-synchro')!==raw)throw 0}catch(x){if(!set(AV,s))throw err('plein');del(AVI);return}
 const p=get(AV);del(AV);if(!set(AVI,JSON.stringify({d}))){if(p!==null)set(AV,p);throw err('plein')}};
/* écrit ici sans jamais toucher au reste (thème, langue, profil, forfait) */
function pose(L,M){const d=Object.assign({},L.d,ouvre(part(M)));if(get(K)!==L.raw)return false;if(!set(K,window.BF.court(JSON.stringify(d))))throw err('plein');try{if(typeof S!=='undefined'&&typeof tab!=='undefined'){window.BF.sync(S);vue(1)}}catch(e){}return true}
async function passe0(ok){const id=etat().uid;if(!id)return'arret';await cherche();const t=cible();
 for(let k=0;k<6;k++){await charge();const R=await lire(t,etat().base);if(R&&R.relire)continue;if(R&&R.meme){const f=etat();if(f.uid!==id||cible()!==t)return'arret';f.last=new Date().toISOString();f.pb='';garde(f);return'ok'}
  if(R)await prendPhotos(t,R.d);await charge();let e=etat();if(e.uid!==id||cible()!==t)return'arret';const L=local();let M,fini=false;
  if(!e.base||!R){/* première fois sur cet appareil, ou compte vide */
   const n=L.c.it.length,r=R?R.d.it.length:0;M=R?premier(L.c,copie(R.d)):Object.assign(L.c,{bouge:[],memes:0});const q=Object.assign({t:R?n?'reunir':'prendre':'envoyer',n,r,m:M.memes,tot:M.it.length},e.fo?{f:'foyer',fn:e.fn||''}:e.exf?{f:'sortie',fn:e.exf}:{});
   if(!ok||!same(Object.assign({},ok,{seul:undefined}),q)){choix=q;return'choix'}
   /* « seulement ceux du foyer » (ou « seulement les miens » en quittant) : ce qui est ici est gardé en copie, puis remplacé */
   if(ok.seul&&R&&q.t==='reunir')M=Object.assign(copie(R.d),{bouge:[],memes:0});fini=true;
   await sauve(L.raw);if(R)e.base=R.d;else delete e.base}
  else{if((masse(perdus(e.base,L.c),e.base.it.length)||L.raw===null&&e.base.it.length)&&!(ok&&ok.t==='vider')){const q={t:'vider',n:L.c.it.length,r:R.d.it.length};if(ok&&ok.t==='rendre'){e=Object.assign(e,{base:{}});const b=etat().base,vu={};PARTS.forEach(p=>{const s=new Set(L.c[p].map(cle));vu[p]=b[p].filter(x=>s.has(cle(x)))});vu.favs=b.favs.filter(f=>L.c.favs.includes(f));e.base=vu}else{choix=q;return'choix'}}
   M=reunir3(e.base,L.c,R.d)}
  choix=null;
  if(masse(perdus(L.c,M),L.c.it.length))await sauve(L.raw);
  if(!pareil(M,L.c)){if(!pose(L,M))continue;if(R)e.base=R.d}
  if(M.bouge&&M.bouge.length)e.notes=(e.notes||[]).concat(M.bouge).slice(-20);
  /* cet appareil contient maintenant le compte + ses propres changements */
  if(cible()!==t)return'arret';if(!await gardeB(id,e.base,Object.assign({notes:e.notes},fini?{exf:undefined}:{})))return'arret';
  if(!R||!pareil(M,R.d)){await envoiePhotos(t,M,R&&R.d);if(!await ecrire(t,M,R)){ok=ok&&ok.t==='vider'?ok:null;if(!R)ok=null;continue}}
  if(!await gardeB(id,part(M),{last:new Date().toISOString(),pb:''}))return'arret';
  if(R&&R.lots&&pareil(M,R.d)&&get(K)===L.raw)dernier={uid:t,v:R.v,raw:L.raw};return'ok'}
 throw err('panne')}
/* changer de bibliothèque (rejoindre, quitter) : on oublie l'état commun, la prochaine fois demande quoi faire ; rien n'est effacé ici */
function vers(fo,fn,ex){const e=etat();if(!e.uid)return;choix=null;vus=new Map();dernier={};const vieux=e.bi;delete e.base;delete e.bi;mem={};delete e.last;e.pb='';e.fc=Date.now();
 if(fo&&fo!==e.uid){e.fo=fo;e.fn=fn||'';delete e.exf}else{delete e.fo;delete e.fn;if(ex)e.exf=ex;else delete e.exf}garde(e);if(vieux)grand.ote(vieux).catch(()=>{})}
const vf=(d,k)=>{const f=d&&d.fields&&d.fields[k];return!f?undefined:f.arrayValue?(f.arrayValue.values||[]).map(v=>v.stringValue):f.mapValue?Object.fromEntries(Object.entries(f.mapValue.fields||{}).map(([a,b])=>[a,b.stringValue])):f.stringValue};
/* rejoint sur un autre appareil ? Vérifié à la connexion puis toutes les 10 minutes, sans gêner si le service refuse */
async function cherche(){const e=etat();if(e.fo||e.fc&&Date.now()-e.fc<600000)return;let l=null;
 try{const r=await fs(RAC()+':runQuery',{method:'POST',body:JSON.stringify({structuredQuery:{from:[{collectionId:'foyers'}],where:{fieldFilter:{field:{fieldPath:'m'},op:'ARRAY_CONTAINS',value:{stringValue:e.uid}}},limit:3}})});if(r.s===200)l=pj('{"a":'+r.x+'}')}catch(x){if(x.c!=='acces')throw x}
 const f=etat();if(f.uid!==e.uid)return;const d=l&&(l.a||[]).map(x=>x.document).find(x=>x&&x.name.split('/').pop()!==e.uid);
 if(d){const fo=d.name.split('/').pop();vers(fo,(vf(d,'n')||{})[fo])}else{f.fc=Date.now();garde(f)}}
/* refus d'accès en étant membre : encore dans le foyer ? Sinon on revient à son propre compte */
async function hors(){const e=etat();let r;try{r=await fs(RAC()+'/foyers/'+e.fo)}catch(x){if(x.c!=='acces')throw x;r={s:403}}
 if(r.s===200&&(vf(r.j,'m')||[]).includes(e.uid))return false;if(r.s!==200&&r.s!==404&&r.s!==403)throw err('panne');vers('','',e.fn||'?');return true}
async function passe(ok){try{return await passe0(ok)}catch(x){if(x&&x.c==='acces'&&etat().fo&&await hors())return'exfoyer';throw x}}
const seul=f=>navigator.locks&&navigator.locks.request?navigator.locks.request('bf3_synchro',f):f();
function lance(ok){if(!CFG.key||!etat().rt)return Promise.resolve('arret');if(!etat().ve){if(!ok&&etat().pb==='mail'&&Date.now()-vm<300000)return Promise.resolve('mail');vm=Date.now();return seul(()=>confirme()).then(v=>{affiche();return v?lance(ok):'mail'},x=>{affiche();return x&&x.c||'panne'})}if(encours){encore=true;return ok?encours.then(()=>lance(ok)):encours}
 etape='encours';affiche();
 encours=seul(()=>passe(ok)).catch(x=>{const c=x&&x.c||'panne';if(c!=='arret'){const e=etat();if(e.uid){e.pb=c;if(c==='session')delete e.rt;try{garde(e)}catch(y){}}}return c}).then(r=>{encours=null;etape='';affiche();if(r==='exfoyer')plus(300);if(r==='choix')demande();else if(r==='ok'){notes();try{window.BFS.apres()}catch(x){}}/* réseau pas encore revenu : quelques essais rapprochés avant le rythme normal */
 if(r==='ok')rate=0;if(encore){encore=false;plus(500)}else if((r==='reseau'||r==='panne')&&rate<4)plus([2000,4000,8000,15000][rate++]);return r});return encours}
let minu=null,rate=0;const plus=ms=>{clearTimeout(minu);minu=setTimeout(()=>{if(choix)return;const e=etat();if(!e.rt)return;lance()},ms)};
const change=()=>{try{const e=etat();if(e.rt&&e.bi&&!e.base)return true;return!!(e.rt&&e.base&&!pareil(e.base,serre(pj(get(K))||{})))}catch(e){return false}};
function sortir(){const e=etat();jeton=null;choix=null;mem={};vus=new Map();dernier={};del(ST);del('bf3_amis');del('bf3_coeur');del('bf3_coeurs');del('bf3_profil');if(e.bi)grand.ote(e.bi).catch(()=>{});return e}
async function grandAvant(){let raw=null;try{raw=await grand.lit('avant-synchro')}catch(x){}if(typeof raw!=='string'||!pj(raw))return false;sortir();if(!set(K,raw))return false;location.reload();return true}
function avant(){const a=pj(get(AV));if(!a&&get(AVI)!==null)return grandAvant();if(!a||typeof a.raw!=='string')return false;sortir();if(!set(K,a.raw))return false;location.reload();return true}

let vm=0;

/* ----- Chantier 48 : se connecter avec Google (sans serveur : Google renvoie une preuve d'identité, Firebase la vérifie) ----- */
const GCID='1090565893619-fdph6v49pppthvejjvp6inrj7h2s77ju.apps.googleusercontent.com';
const hasard=()=>{const a=new Uint8Array(18);crypto.getRandomValues(a);return[...a].map(x=>x.toString(16).padStart(2,'0')).join('')};
function googleVa(but){if(!GCID)return false;const n=hasard(),s=hasard();if(!set('bf3_g',JSON.stringify({n,s,but:but||'in',t:Date.now()})))return false;
 location.href='https://accounts.google.com/o/oauth2/v2/auth?'+new URLSearchParams({client_id:GCID,redirect_uri:location.origin+location.pathname,response_type:'id_token',scope:'openid email',nonce:n,state:s,prompt:'select_account'});return true}
async function googleRetour(){const h=new URLSearchParams(location.hash.slice(1));if(!h.has('id_token')&&!h.has('error'))return null;
 history.replaceState(null,'',location.pathname+location.search);const g=pj(get('bf3_g'));del('bf3_g');
 if(h.has('error'))return{err:'annule',but:g&&g.but};
 if(!g||h.get('state')!==g.s||Date.now()-g.t>15*60000)return{err:'perime'};
 const t=h.get('id_token');let p=null;try{p=JSON.parse(atob(t.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')))}catch(x){}if(!p||p.nonce!==g.n)return{err:'perime'};
 const u=location.origin+location.pathname,va=x=>post(CFG.auth+'/accounts:signInWithIdp?key='+CFG.key,{postBody:'id_token='+encodeURIComponent(t)+'&providerId=google.com'+(x?'&nonce='+encodeURIComponent(g.n):''),requestUri:u,returnSecureToken:true,returnIdpCredential:true});
 let r;try{r=await va(false);if(r.s!==200&&/NONCE/.test(String(r.j.error&&r.j.error.message)))r=await va(true)}catch(x){return{err:x.c||'reseau',but:g.but}}
 if(r.s!==200){const m=String(r.j.error&&r.j.error.message||'');return{err:/OPERATION_NOT_ALLOWED|ADMIN_ONLY/.test(m)?'gferme':/USER_DISABLED/.test(m)?'acces':/TOO_MANY/.test(m)?'essais':'panne',but:g.but}}
 if(r.j.needConfirmation||!r.j.refreshToken)return{err:'lier',but:g.but};
 jeton={t:r.j.idToken,f:Date.now()+(+r.j.expiresIn||3600)*1000,uid:r.j.localId};const e=etat(),em=r.j.email||p.email||'';
 garde(e.uid===r.j.localId?Object.assign(e,{rt:r.j.refreshToken,email:em,pb:'',ve:1,gg:1,ga:Date.now()}):{uid:r.j.localId,email:em,rt:r.j.refreshToken,ve:1,gg:1,ga:Date.now()});
 return{ok:1,but:g.but,neuf:!!r.j.isNewUser}}
/* ----- Chantier 46 : inscription, adresse confirmée, suppression du compte ----- */
const erA=m=>/EMAIL_EXISTS/.test(m)?'existe':/WEAK_PASSWORD/.test(m)?'faible':/INVALID_EMAIL|MISSING_EMAIL/.test(m)?'adresse':/ADMIN_ONLY|OPERATION_NOT_ALLOWED/.test(m)?'ferme':/TOO_MANY/.test(m)?'essais':/QUOTA|LIMIT/.test(m)?'quota':'panne';
async function envoieLien(t){const r=await post(CFG.auth+'/accounts:sendOobCode?key='+CFG.key,{requestType:'VERIFY_EMAIL',idToken:t},{'X-Firebase-Locale':'fr'});if(r.s!==200)throw err(erA(String(r.j.error&&r.j.error.message||'')))}
async function inscrit(email,mdp){const r=await post(CFG.auth+'/accounts:signUp?key='+CFG.key,{email,password:mdp,returnSecureToken:true});
 if(r.s!==200)throw err(erA(String(r.j.error&&r.j.error.message||'')));
 jeton={t:r.j.idToken,f:Date.now()+(+r.j.expiresIn||3600)*1000,uid:r.j.localId};garde({uid:r.j.localId,email:r.j.email||email,rt:r.j.refreshToken,pb:'mail'});
 try{await envoieLien(r.j.idToken)}catch(x){}}
async function verifie(){await envoieLien(await clef())}
/* l'adresse est-elle confirmée ? On redemande un jeton neuf : les règles lisent la confirmation dans le jeton */
async function confirme(){const t=await clef(true),r=await post(CFG.auth+'/accounts:lookup?key='+CFG.key,{idToken:t});if(r.s!==200)throw err('panne');
 const u=(r.j.users||[])[0]||{},v=u.emailVerified===true,e=etat();if(v){e.ve=1;if(e.pb==='mail')e.pb=''}else e.pb='mail';garde(e);return v}
/* tout ce que ce compte a écrit, puis le compte lui-même ; les livres restent sur l'appareil */
async function supprime(mdp){const e0=etat();if(!e0.email)throw err('session');if(mdp===null){if(!e0.gg||Date.now()-(e0.ga||0)>240000)throw err('relogin')}else await connecte(e0.email,mdp);const uid=etat().uid,R='projects/'+CFG.project+'/databases/(default)/documents',N=[];if(window.BFF)await window.BFF.efface();if(window.BFV)await window.BFV.efface();
 for(let tok='',k=0;k<50;k++){const r=await fs(doc(uid)+'/photos?pageSize=300&mask.fieldPaths=n'+(tok?'&pageToken='+encodeURIComponent(tok):''));if(r.s===404)break;if(r.s!==200)throw err('panne');(r.j.documents||[]).forEach(d=>N.push(d.name));tok=r.j.nextPageToken||'';if(!tok)break}
 const cherche=async(chemin,c,champ,op)=>{const q={from:[{collectionId:c}],limit:500};if(champ)q.where={fieldFilter:{field:{fieldPath:champ},op,value:{stringValue:uid}}};const r=await fs(chemin+':runQuery',{method:'POST',body:JSON.stringify({structuredQuery:q})});if(r.s!==200)throw err('panne');let l=[];try{l=JSON.parse(r.x)}catch(y){throw err('panne')}return(Array.isArray(l)?l:[]).filter(x=>x&&x.document).map(x=>x.document.name)};
 for(const d of await cherche(R,'discussions','u','ARRAY_CONTAINS')){const id=d.split('/').pop();for(const c of['messages','prets'])N.push(...await cherche(R+'/discussions/'+id,c));N.push(d)}
 N.push(...await cherche(R,'liens','u','ARRAY_CONTAINS'),...await cherche(R,'invitations','de','EQUAL'));
 N.push(doc(uid),R+'/partages/'+uid,R+'/prives/'+uid,R+'/coeurs/'+uid);
 for(let i=0;i<N.length;i+=400){const r=await fs(R+':commit',{method:'POST',body:JSON.stringify({writes:N.slice(i,i+400).map(n=>({delete:n}))})});if(r.s!==200)throw err('panne')}
 const r=await post(CFG.auth+'/accounts:delete?key='+CFG.key,{idToken:await clef()});if(r.s!==200)throw err('panne');sortir();return N.length}
window.BFS={on:()=>!!CFG.key,etat:()=>{const e=etat();return{email:e.email||'',ok:!!e.rt,gg:!!e.gg,fo:e.fo||'',fn:e.fn||'',exf:e.exf||'',ve:!!e.ve,pb:e.pb||'',last:e.last||'',etape,choix,attente:change(),avant:(pj(get(AV))||pj(get(AVI))||{}).d||''}},connecte,oubli,lance,google:()=>!!GCID,googleVa,googleRetour,inscrit,verifie,confirme,supprime,maxPh:()=>MAXPH,sortir,avant,notes:()=>etat().notes||[],lu:()=>{const e=etat();delete e.notes;if(e.uid)garde(e)},reunir3,premier,serre,pareil,decoupe,lots,apres:()=>{},
 foyer:async(fo,fn,ex)=>{if(encours)try{await encours}catch(x){}await seul(async()=>vers(fo,fn,ex));affiche();plus(300)},vuExf:()=>{const e=etat();if(e.exf){delete e.exf;garde(e)}},
 /* pour amis.js et profil.js : même connexion, mêmes messages d'erreur */
 api:{fs,h96,uid:()=>{const e=etat();return e.rt?e.uid:''},racine:()=>'projects/'+CFG.project+'/databases/(default)/documents'}};

/* ----- écran (app.html seulement) ----- */
let affiche=()=>{},demande=()=>{},notes=()=>{},vue=()=>{};
window.BFS.ecran=o=>{affiche=o.affiche;demande=o.demande;notes=o.notes;vue=o.vue};
if(CFG.key){const s0=window.BF.save;window.BF.save=function(S){const r=s0.call(window.BF,S);if(r&&etat().rt)plus(2500);return r};
 addEventListener('online',()=>{rate=0;plus(300)});addEventListener('pageshow',e=>{if(e.persisted)plus(200)});document.addEventListener('visibilitychange',()=>{if(!etat().rt)return;if(!document.hidden){rate=0;plus(200)}else if(change()&&!choix)lance()});
 setInterval(()=>{if(!document.hidden&&!encours)plus(0)},20000);addEventListener('load',()=>plus(400))}
})();
