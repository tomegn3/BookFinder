/* Synchronisation facultative entre appareils (Firebase, appels directs, sans bibliothèque externe).
   Sans réglage (CFG vide) ou sans connexion, ce fichier ne fait rien : Bookfinder reste comme avant.
   Compte : biblio/{uid} = toute la bibliothèque en un document ; biblio/{uid}/photos/{id} = photos prises par l’utilisateur. */
(function(){
const CFG=Object.assign({key:'',project:'',auth:'https://identitytoolkit.googleapis.com/v1',tok:'https://securetoken.googleapis.com/v1',fs:'https://firestore.googleapis.com/v1'},{key:'AIzaSyD-S3rX6bV8V13TFS_JLgtv1fxTLxlLYOg',project:'bookfinder-synchro'});
const K='bf3',ST='bf3_synchro',AV='bf3_avant_synchro',PARTS=['fu','sh','it','ev','wi'],FMT=1,MAXO=1000000;
const get=k=>{try{return localStorage.getItem(k)}catch(e){return null}},set=(k,v)=>{try{localStorage.setItem(k,v);return true}catch(e){return false}},del=k=>{try{localStorage.removeItem(k)}catch(e){}};
const pj=r=>{try{const d=JSON.parse(r);return d&&typeof d==='object'&&!Array.isArray(d)?d:null}catch(e){return null}};
const etat=()=>pj(get(ST))||{},garde=e=>{if(!set(ST,JSON.stringify(e)))throw err('plein')};
const err=(c,m)=>Object.assign(new Error(m||c),{c});
const canon=v=>JSON.stringify(v,(k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(y=>[y,x[y]])):x);
const same=(a,b)=>canon(a)===canon(b);
const cle=x=>x&&x.id!==undefined?x.id:canon(x),carte=a=>new Map((a||[]).map(x=>[cle(x),x]));
/* même contenu, quel que soit l’ordre */
const pareil=(a,b)=>PARTS.every(p=>{const A=carte(a[p]),B=carte(b[p]);return A.size===B.size&&[...A].every(([k,v])=>B.has(k)&&same(v,B.get(k)))})&&same([...(a.favs||[])].sort(),[...(b.favs||[])].sort());
const copie=x=>JSON.parse(JSON.stringify(x));

/* ----- photos : remplacées par une référence courte, envoyées à part ----- */
const refs=new Map(),phs=new Map();
function empr(s){let r=refs.get(s);if(r)return r;let a=0xdeadbeef,b=0x41c6ce57,c=0x9e3779b9;for(let i=0;i<s.length;i++){const x=s.charCodeAt(i);a=Math.imul(a^x,2654435761);b=Math.imul(b^x,1597334677);c=Math.imul(c^x,3266489909)}
 const h=x=>((x^x>>>15)>>>0).toString(36);r='ph:'+s.length.toString(36)+'x'+h(a)+'x'+h(b)+'x'+h(c);refs.set(s,r);phs.set(r,s);return r}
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
const pli=s=>String(s==null?'':s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
function premier(L,R){L=copie(L);const idm=new Map(),num=x=>String(x||'').replace(/[^0-9Xx]/g,'').toUpperCase();
 const paires=(a,b,f)=>{const libres=new Set(b.filter(x=>!a.some(y=>y.id===x.id)));const m=new Map(a.filter(x=>b.some(y=>y.id===x.id)).map(x=>[x,x.id]));f.forEach(g=>a.forEach(x=>{if(m.has(x))return;for(const y of libres)if(g(x,y)){m.set(x,y.id);libres.delete(y);return}}));return m};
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
 M.it=R.it.map(r=>{const l=li.get(r.id);if(!l)return r;const moi=dern(L,l.id)>dern(R,r.id),a=moi?l:r,b=moi?r:l,o=Object.assign({},b,a);Object.keys(b).forEach(k=>{if(!LIEU.includes(k)&&(o[k]===''||o[k]===0||o[k]==null))o[k]=b[k]});LIEU.forEach(k=>{if(a[k]===undefined)delete o[k];else o[k]=a[k]});return o}).concat(L.it.filter(i=>!R.it.some(r=>r.id===i.id)));
 const ev=new Map();R.ev.concat(L.ev).forEach(e=>{const k=e.item+'|'+e.k+'|'+e.d;if(!ev.has(k))ev.set(k,e)});const ie=new Set();M.ev=[...ev.values()].filter(e=>e.id===undefined||!ie.has(e.id)&&ie.add(e.id));
 M.favs=[...new Set(R.favs.concat(L.favs))];
 const m=range(M,[L,R],R);m.memes=mi.size;return m}

/* ----- service ----- */
let jeton=null;
async function appel(u,o){const c=new AbortController(),t=setTimeout(()=>c.abort(),12000);let r;try{r=await fetch(u,Object.assign({signal:c.signal,cache:'no-store'},o));const x=await r.text();return{s:r.status,j:pj(x)||{}}}catch(e){throw err('reseau')}finally{clearTimeout(t)}}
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
async function fs(path,o){for(let k=0;;k++){const t=await clef(k>0),r=await appel(CFG.fs+'/'+path,Object.assign({},o,{headers:Object.assign({Authorization:'Bearer '+t},o&&o.body?{'Content-Type':'application/json'}:{})}));
 if(r.s===401&&!k)continue;if(r.s===401)throw err('session');if(r.s===403)throw err('acces');if(r.s===429)throw err('quota');if(r.s>=500)throw err('panne');return r}}
async function lire(uid){const r=await fs(doc(uid));if(r.s===404)return null;if(r.s!==200)throw err('panne');const f=r.j.fields||{},d=pj(f.d&&f.d.stringValue);if(d&&d.f>FMT)throw err('version');if(!d||!window.BF.check(JSON.stringify(part(d))))throw err('abime');return{d:part(d),v:r.j.updateTime}}
async function ecrire(uid,d,v){const s=JSON.stringify(Object.assign({f:FMT},part(d)));if(new Blob([s]).size>MAXO)throw err('gros');
 const r=await fs('projects/'+CFG.project+'/databases/(default)/documents:commit',{method:'POST',body:JSON.stringify({writes:[{update:{name:doc(uid),fields:{d:{stringValue:s},n:{integerValue:String(d.it.length)}}},currentDocument:v?{updateTime:v}:{exists:false}}]})});
 if(r.s===200)return true;const c=r.j.error&&r.j.error.status;if(r.s===409||c==='FAILED_PRECONDITION'||c==='NOT_FOUND'&&v)return false;throw err('panne')}
async function envoiePhotos(uid,M,R){const la=R?photos(R):new Set();for(const p of photos(M)){if(la.has(p)||!phs.has(p))continue;const n=doc(uid)+'/photos/'+p.slice(3),r=await fs('projects/'+CFG.project+'/databases/(default)/documents:commit',{method:'POST',body:JSON.stringify({writes:[{update:{name:n,fields:{d:{stringValue:phs.get(p)}}}}]})});if(r.s!==200)throw err('panne')}}
async function prendPhotos(uid,R){for(const p of photos(R)){if(phs.has(p))continue;const r=await fs(doc(uid)+'/photos/'+p.slice(3));const v=r.s===200&&r.j.fields&&r.j.fields.d&&r.j.fields.d.stringValue;if(v&&v.startsWith('data:image/')){phs.set(p,v);refs.set(v,p)}else if(r.s!==404&&r.s!==200)throw err('panne')}}

/* ----- un passage complet ----- */
let choix=null,encours=null,encore=false,etape='';
const local=()=>{const raw=get(K),d=raw===null?{}:pj(raw);if(!d||window.BF.unreadable()||raw!==null&&!window.BF.check(JSON.stringify(Object.assign({},part(d)))))throw err('local');return{raw,d,c:serre(d)}};
const perdus=(a,b)=>{const s=new Set(b.it.map(i=>i.id));return a.it.filter(i=>!s.has(i.id)).length},masse=(n,t)=>n>=5&&n*2>=t||n>=2&&n===t;
const sauve=raw=>{if(raw!==null&&!set(AV,JSON.stringify({d:new Date().toISOString(),raw})))throw err('plein')};
/* écrit ici sans jamais toucher au reste (thème, langue, profil, forfait) */
function pose(L,M){const d=Object.assign({},L.d,ouvre(part(M)));if(get(K)!==L.raw)return false;if(!set(K,JSON.stringify(d)))throw err('plein');try{if(typeof S!=='undefined'&&typeof tab!=='undefined'){window.BF.sync(S);vue(1)}}catch(e){}return true}
async function passe(ok){const id=etat().uid;if(!id)return'arret';
 for(let k=0;k<6;k++){const R=await lire(id);if(R)await prendPhotos(id,R.d);let e=etat();if(e.uid!==id)return'arret';const L=local();let M;
  if(!e.base||!R){/* première fois sur cet appareil, ou compte vide */
   const n=L.c.it.length,r=R?R.d.it.length:0;M=R?premier(L.c,copie(R.d)):Object.assign(L.c,{bouge:[],memes:0});const q={t:R?n?'reunir':'prendre':'envoyer',n,r,m:M.memes,tot:M.it.length};
   if(!ok||!same(ok,q)){choix=q;return'choix'}
   sauve(L.raw);if(R)e.base=R.d;else delete e.base}
  else{if((masse(perdus(e.base,L.c),e.base.it.length)||L.raw===null&&e.base.it.length)&&!(ok&&ok.t==='vider')){const q={t:'vider',n:L.c.it.length,r:R.d.it.length};if(ok&&ok.t==='rendre'){e=Object.assign(e,{base:{}});const b=etat().base,vu={};PARTS.forEach(p=>{const s=new Set(L.c[p].map(cle));vu[p]=b[p].filter(x=>s.has(cle(x)))});vu.favs=b.favs.filter(f=>L.c.favs.includes(f));e.base=vu}else{choix=q;return'choix'}}
   M=reunir3(e.base,L.c,R.d)}
  choix=null;
  if(masse(perdus(L.c,M),L.c.it.length))sauve(L.raw);
  if(!pareil(M,L.c)){if(!pose(L,M))continue;if(R)e.base=R.d}
  if(M.bouge&&M.bouge.length)e.notes=(e.notes||[]).concat(M.bouge).slice(-20);
  /* cet appareil contient maintenant le compte + ses propres changements */
  garde(e);
  if(!R||!pareil(M,R.d)){await envoiePhotos(id,M,R&&R.d);if(!await ecrire(id,M,R&&R.v)){ok=ok&&ok.t==='vider'?ok:null;if(!R)ok=null;continue}}
  const f=etat();if(f.uid!==id)return'arret';f.base=part(M);f.last=new Date().toISOString();f.pb='';garde(f);return'ok'}
 throw err('panne')}
const seul=f=>navigator.locks&&navigator.locks.request?navigator.locks.request('bf3_synchro',f):f();
function lance(ok){if(!CFG.key||!etat().rt)return Promise.resolve('arret');if(encours){encore=true;return ok?encours.then(()=>lance(ok)):encours}
 etape='encours';affiche();
 encours=seul(()=>passe(ok)).catch(x=>{const c=x&&x.c||'panne';if(c!=='arret'){const e=etat();if(e.uid){e.pb=c;if(c==='session')delete e.rt;try{garde(e)}catch(y){}}}return c}).then(r=>{encours=null;etape='';affiche();if(r==='choix')demande();else if(r==='ok')notes();/* réseau pas encore revenu : quelques essais rapprochés avant le rythme normal */
 if(r==='ok')rate=0;if(encore){encore=false;plus(500)}else if((r==='reseau'||r==='panne')&&rate<4)plus([2000,4000,8000,15000][rate++]);return r});return encours}
let minu=null,rate=0;const plus=ms=>{clearTimeout(minu);minu=setTimeout(()=>{if(choix)return;const e=etat();if(!e.rt)return;lance()},ms)};
const change=()=>{try{const e=etat();return!!(e.rt&&e.base&&!pareil(e.base,serre(pj(get(K))||{})))}catch(e){return false}};
function sortir(){const e=etat();jeton=null;choix=null;del(ST);return e}
function avant(){const a=pj(get(AV));if(!a||typeof a.raw!=='string')return false;sortir();if(!set(K,a.raw))return false;location.reload();return true}
window.BFS={on:()=>!!CFG.key,etat:()=>{const e=etat();return{email:e.email||'',ok:!!e.rt,pb:e.pb||'',last:e.last||'',etape,choix,attente:change(),avant:(pj(get(AV))||{}).d||''}},connecte,oubli,lance,sortir,avant,notes:()=>etat().notes||[],lu:()=>{const e=etat();delete e.notes;if(e.uid)garde(e)},reunir3,premier,serre,pareil};

/* ----- écran (app.html seulement) ----- */
let affiche=()=>{},demande=()=>{},notes=()=>{},vue=()=>{};
window.BFS.ecran=o=>{affiche=o.affiche;demande=o.demande;notes=o.notes;vue=o.vue};
if(CFG.key){const s0=window.BF.save;window.BF.save=function(S){const r=s0.call(window.BF,S);if(r&&etat().rt)plus(2500);return r};
 addEventListener('online',()=>{rate=0;plus(300)});addEventListener('pageshow',e=>{if(e.persisted)plus(200)});document.addEventListener('visibilitychange',()=>{if(!etat().rt)return;if(!document.hidden){rate=0;plus(200)}else if(change()&&!choix)lance()});
 setInterval(()=>{if(!document.hidden&&!encours)plus(0)},20000);addEventListener('load',()=>plus(400))}
})();
