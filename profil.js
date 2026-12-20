/* Même profil sur tous les appareils (facultatif, désactivé au départ). Style, présentation, photo de profil, image de fond.
   Compte : biblio/{uid}/photos/profil = {f:1, theme, bio, photo, fond} où photo et fond sont des empreintes ; les images sont dans photos/profil-photo et photos/profil-fond.
   Mêmes droits d'accès que la bibliothèque : seul le titulaire du compte peut lire ou écrire.
   Repère local : bf3_profil {uid, b = dernier état commun, t, pb}. Langue, nom et forfait restent propres à l'appareil. */
(function(){
const A=BFS.api,LOC='bf3_profil',CL=['theme','bio','photo','fond'],IM=['photo','fond'],MAXI=700000,MAXB=20000,RYTHME=60000;
const err=c=>Object.assign(new Error(c),{c}),pj=r=>{try{const d=JSON.parse(r);return d&&typeof d==='object'&&!Array.isArray(d)?d:null}catch(e){return null}};
const nom=p=>A.racine()+'/biblio/'+A.uid()+'/photos/'+p;
const marque=()=>{let m=null;try{m=pj(localStorage.getItem(LOC))}catch(e){}return m&&m.uid&&m.uid===A.uid()?m:null};
const garde=m=>{try{localStorage.setItem(LOC,JSON.stringify(m))}catch(e){throw err('plein')}},oublie=()=>{try{localStorage.removeItem(LOC)}catch(e){}};
const image=s=>typeof s==='string'&&s.length<=MAXI&&/^data:image\/(?:jpeg|png|webp|gif);base64,[A-Za-z0-9+\/]+=*$/.test(s);
const vu=new Map(),emp=s=>{if(!s)return'';let h=vu.get(s);if(!h){if(vu.size>8)vu.clear();vu.set(s,h=A.h96(s))}return h};
const sig=o=>({theme:o.theme,bio:o.bio,photo:emp(o.photo),fond:emp(o.fond)}),vide=(k,v)=>k==='theme'?v==='auto':v==='';
const pareil=(a,b)=>CL.every(k=>a[k]===b[k]);
let app=null,choix=null,encours=null,der=0,pause=0;
async function lire(p){const r=await A.fs(nom(p));if(r.s===404)return null;if(r.s!==200)throw err('panne');return{v:r.j.updateTime,d:r.j.fields&&r.j.fields.d&&r.j.fields.d.stringValue}}
async function compte(){const x=await lire('profil');if(!x)return null;const d=pj(x.d);if(d&&d.f>1)throw err('version');if(!d||!CL.every(k=>typeof d[k]==='string'))throw err('abime');return{v:x.v,d}}
/* vrai = écrit ; faux = un autre appareil est passé avant */
async function commit(W){const r=await A.fs(A.racine()+':commit',{method:'POST',body:JSON.stringify({writes:W})});if(r.s===200)return true;const c=r.j.error&&r.j.error.status;if(r.s===409||c==='FAILED_PRECONDITION'||c==='NOT_FOUND')return false;throw err('panne')}
const champ=s=>({d:{stringValue:s}});
async function passe(rep){
 for(let n=0;n<5;n++){const m=marque();if(!m||!app)return'arret';const L=app.lit();if(!L)return'arret';const l=sig(L),R=await compte(),b=m.b||null;
  if(!marque())return'arret';
  /* copie en ligne effacée depuis un autre appareil : on s'arrête, sans rien changer ici */
  if(!R&&b){oublie();choix=null;return'efface'}
  const r=R?R.d:null,M={},conf=[];
  CL.forEach(k=>{if(!r||l[k]===r[k])M[k]=l[k];else if(b?l[k]===b[k]:vide(k,l[k]))M[k]=r[k];else if(b?r[k]===b[k]:vide(k,r[k]))M[k]=l[k];else conf.push(k)});
  if(conf.length){const q=JSON.stringify(conf.map(k=>[k,l[k],r[k]]));if(!rep||rep.q!==q){choix={q,k:conf,ici:l,la:r};return'choix'}conf.forEach(k=>{M[k]=rep.ici?l[k]:r[k]})}
  choix=null;
  /* ce qui arrive du compte : tout est lu et contrôlé avant d'écrire quoi que ce soit */
  const neuf={};let relire=false;
  for(const k of CL){if(M[k]===l[k])continue;if(IM.includes(k)&&M[k]){const x=await lire('profil-'+k);if(!x||typeof x.d!=='string'||A.h96(x.d)!==M[k]){relire=true;break}if(!image(x.d))throw err('abime');neuf[k]=x.d}else if(k==='theme'&&!app.style(M[k]))continue;else neuf[k]=M[k]}
  if(relire){if(n===4)throw err('abime');continue}
  if(!r||!pareil(M,r)){if(M.bio.length>MAXB)throw err('gros');const W=[{update:{name:nom('profil'),fields:champ(JSON.stringify({f:1,theme:M.theme,bio:M.bio,photo:M.photo,fond:M.fond}))},currentDocument:R?{updateTime:R.v}:{exists:false}}];
   for(const k of IM){if(r&&M[k]===r[k])continue;if(!M[k]){if(r)W.push({delete:nom('profil-'+k)});continue}if(!image(L[k]))throw err('gros');W.push({update:{name:nom('profil-'+k),fields:champ(L[k])}})}
   if(!await commit(W))continue}
  if(!marque())return'arret';
  const t=app.lit();if(!t||!pareil(sig(t),l))continue;
  if(Object.keys(neuf).length&&!app.pose(neuf))throw err('plein');
  /* un style inconnu de cette version n'est pas appliqué, et celui d'ici n'écrase pas celui du compte */
  if(M.theme!==l.theme&&!('theme'in neuf))M.theme=l.theme;
  garde({uid:m.uid,b:M,t:new Date().toISOString(),pb:''});return'ok'}
 throw err('panne')}
const seul=f=>navigator.locks&&navigator.locks.request?navigator.locks.request('bf3_profil',f):f();
function lance(rep){if(encours)return rep?encours.then(()=>lance(rep)):encours;if(!marque())return Promise.resolve('arret');
 encours=seul(()=>passe(rep)).catch(x=>{const c=x&&x.c||'panne',m=marque();pause=Date.now()+RYTHME;if(m){m.pb=c;try{garde(m)}catch(e){}}return c}).then(r=>{encours=null;der=Date.now();if(r==='ok'||r==='choix')pause=0;if(app)app.dit(r);return r});return encours}
/* après une synchronisation réussie : tout de suite si quelque chose a changé ici, sinon une fois par minute */
function suit(){const m=marque();if(!m||!app||encours||Date.now()<pause)return;const L=app.lit();if(!L)return;const l=sig(L);
 if(choix&&pareil(l,choix.ici)&&Date.now()-der<RYTHME)return;if(!choix&&m.b&&pareil(l,m.b)&&Date.now()-der<RYTHME)return;lance()}
function active(){const u=A.uid();if(!u)return Promise.resolve('session');pause=0;choix=null;try{garde({uid:u})}catch(e){return Promise.resolve('plein')}return lance()}
async function arrete(tout){if(encours)await encours;if(tout)try{if(!await commit(['profil','profil-photo','profil-fond'].map(p=>({delete:nom(p)}))))return'panne'}catch(x){return x.c||'panne'}oublie();choix=null;return'ok'}
window.BR={brancher:a=>{app=a},etat:()=>{const m=marque();return{on:!!m,t:m&&m.t||'',pb:m&&m.pb||'',choix,encours:!!encours}},active,arrete,lance,suit,choisit:ici=>choix?lance({q:choix.q,ici}):Promise.resolve('arret')};
})();
