/* Chantier 55 : vitrine. Un lien vers toute la bibliothèque, un meuble ou une collection, lisible sans compte par qui a le lien.
   vitrines/{code} = {de: compte, t: titre, s: ce qui est montré ('a' tout, 'f<id>' un meuble, 'c<id>' une collection), d: [1, lignes]}.
   Une ligne = celle de partage.js (titre, auteur, type, ISBN, couverture de catalogue) + le genre.
   Ne partent jamais : place, étagère, lectures, notes, prêts, photos, e-mail. Le code (22 caractères tirés au hasard) est le seul moyen d'y arriver. */
(function(){
const MAXV=10,MAXL=5000,TAILLE=900000;
/* lecture publique, sans compte : seulement vitrines/{code}, autorisé par les règles Firebase */
const PUB='https://firestore.googleapis.com/v1/projects/bookfinder-synchro/databases/(default)/documents';
const err=c=>Object.assign(new Error(c),{c});
const txt=v=>({stringValue:String(v)});
const val=(d,k)=>{const f=d&&d.fields&&d.fields[k];return f&&'stringValue'in f?f.stringValue:''};
const net=(s,n)=>[...String(s==null?'':s).replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]+/g,' ').replace(/\s+/g,' ').trim()].slice(0,n).join('');
const titre=s=>net(s,60);
const okCode=c=>/^[A-Za-z0-9_-]{22}$/.test(String(c||''));
const nouveau=()=>{const b=crypto.getRandomValues(new Uint8Array(16));return btoa(String.fromCharCode(...b)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
const parti=i=>i.status==='given'||i.status==='sold';

/* ----- ce que montre une vitrine ----- */
const existe=(S,s)=>s==='a'||(s[0]==='f'?(S.fu||[]).some(f=>f.id===+s.slice(1)):s[0]==='c'?(S.ev||[]).some(e=>e&&e.item===0&&e.k==='col'&&e.id===+s.slice(1)&&String(e.who||'').trim()):false);
function livres(S,s){let L=(S.it||[]).filter(i=>i&&!parti(i)&&String(i.title||'').trim());
 if(s[0]==='f'){const f=+s.slice(1),sh=new Set((S.sh||[]).filter(x=>x.f===f).map(x=>x.id));L=L.filter(i=>sh.has(i.shelf))}
 else if(s[0]==='c'){const k='c_'+s.slice(1);L=L.filter(i=>i[k]===1)}
 else if(s!=='a')L=[];
 return L.slice().sort((a,b)=>String(a.title).localeCompare(String(b.title),undefined,{sensitivity:'base',numeric:true})||a.id-b.id)}
const ligne=i=>{const r=BP.rang(i),g=net(i.genre,40);if(g){while(r.length<5)r.push('');r.push(g)}return r};
/* au plus 5 000 livres et 900 000 caractères : les premiers par ordre alphabétique */
function contenu(S,s){const L=existe(S,s)?livres(S,s):[],R=[];let n=8;
 for(const i of L){if(R.length>=MAXL)break;const r=ligne(i);if(!r[0])continue;const j=JSON.stringify(r).length+1;if(n+j>TAILLE)break;n+=j;R.push(r)}
 return{d:JSON.stringify([1,R]),n:R.length,tous:L.length}}
const compte=d=>{try{const l=JSON.parse(d);return Array.isArray(l)&&Array.isArray(l[1])?l[1].length:0}catch(e){return 0}};
/* lignes reçues : rien n'est cru, tout est revérifié par partage.js */
const lis=l=>(Array.isArray(l)?l:[]).slice(0,MAXL).filter(Array.isArray).map(r=>{const o=BP.lis([r],1)[0];if(o)o.genre=net(r[5],40);return o}).filter(Boolean);

/* ----- côté propriétaire : même connexion que la synchronisation ----- */
const A=()=>BFS.api,nom=p=>A().racine()+'/'+p;
const moi=()=>{const u=A().uid();if(!u)throw err('session');return u};
async function ecrit(W){const r=await A().fs(A().racine()+':commit',{method:'POST',body:JSON.stringify({writes:W})});if(r.s===200)return;
 const c=r.j&&r.j.error&&r.j.error.status;throw err(r.s===409||c==='FAILED_PRECONDITION'||c==='NOT_FOUND'||c==='ALREADY_EXISTS'?'conflit':'panne')}
let M=null,vif=null,pause=0;
const forme=d=>({code:d.name.split('/').pop(),t:val(d,'t'),s:val(d,'s'),d:val(d,'d'),v:d.updateTime||''});
async function mes(){const u=moi(),r=await A().fs(A().racine()+':runQuery',{method:'POST',body:JSON.stringify({structuredQuery:{from:[{collectionId:'vitrines'}],where:{fieldFilter:{field:{fieldPath:'de'},op:'EQUAL',value:txt(u)}},limit:50}})});
 let l=null;try{l=JSON.parse(r.x)}catch(x){}if(r.s!==200||!Array.isArray(l))throw err('panne');
 M={uid:u,l:l.filter(x=>x&&x.document).map(x=>forme(x.document)).filter(V=>okCode(V.code)).sort((a,b)=>a.t.localeCompare(b.t,undefined,{sensitivity:'base',numeric:true})||(a.code<b.code?-1:1))};return M.l}
async function cree(S,s,t){const u=moi();if(!M||M.uid!==u)await mes();if(M.l.length>=MAXV)throw err('trop');if(!existe(S,s))throw err('portee');
 const c=nouveau(),C=contenu(S,s),T=titre(t);
 await ecrit([{update:{name:nom('vitrines/'+c),fields:{de:txt(u),t:txt(T),s:txt(s),d:txt(C.d)}},currentDocument:{exists:false}}]);
 M.l.push({code:c,t:T,s,d:C.d,v:'~'});return c}
async function renomme(V,t){const T=titre(t);await ecrit([{update:{name:nom('vitrines/'+V.code),fields:{t:txt(T)}},updateMask:{fieldPaths:['t']},currentDocument:{exists:true}}]);V.t=T}
async function coupe(V){await ecrit([{delete:nom('vitrines/'+V.code)}]);if(M)M.l=M.l.filter(x=>x.code!==V.code)}
/* après une synchronisation réussie : chaque vitrine dont le contenu a changé est réécrite (rien ne part si rien n'a changé) */
async function suit(S){if(vif)return vif;if(Date.now()<pause)return false;
 /* la promesse est gardée avant de commencer : un second appel attend la même */
 const p=(async()=>{let ch=false;const u=A().uid();if(!u)return false;if(!M||M.uid!==u)await mes();
  for(const V of M.l.slice()){const C=contenu(S,V.s);if(C.d===V.d)continue;
   await ecrit([{update:{name:nom('vitrines/'+V.code),fields:{d:txt(C.d)}},updateMask:{fieldPaths:['d']},currentDocument:{exists:true}}]);V.d=C.d;ch=true}
  return ch})().catch(x=>{M=null;pause=Date.now()+6e5;return false});
 vif=p;p.then(()=>{if(vif===p)vif=null});return p}
/* avant la suppression du compte : toutes ses vitrines ; un service sans vitrines (règles anciennes) ne bloque rien */
async function efface(){try{const l=await mes();if(l.length)await ecrit(l.map(V=>({delete:nom('vitrines/'+V.code)})));M=null}catch(x){if(x.c!=='acces')throw x}}

/* ----- côté visiteur : vitrine.html ----- */
async function lit(c){if(!okCode(c))throw err('lien');let r;
 try{r=await fetch(PUB+'/vitrines/'+c,{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'})}catch(x){throw err('reseau')}
 if(r.status===404)throw err('coupe');if(r.status===403)throw err('indispo');if(r.status===429)throw err('quota');if(!r.ok)throw err('panne');
 let d=null;try{d=await r.json()}catch(x){throw err('panne')}
 let l=null;try{l=JSON.parse(val(d,'d'))}catch(x){}
 return{t:titre(val(d,'t')),it:Array.isArray(l)&&l[0]===1?lis(l[1]):[]}}

window.BFV={MAXV,MAXL,okCode,existe,livres,contenu,compte,lis,mes,cree,renomme,coupe,suit,efface,lit,liste:()=>M&&typeof BFS!=='undefined'&&M.uid===A().uid()?M.l:null};
})();
