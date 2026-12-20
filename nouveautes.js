/* Nouveautés des auteurs de la bibliothèque, d'après le catalogue de la BnF (fiches.js, FI.bnfL). Module seul : aucun affichage.
   - Deux demandes pour 8 auteurs : leurs livres parus depuis le 1er janvier de l'an dernier, puis ceux qui existaient déjà avant.
     Un titre déjà paru avant est une réédition : il n'est pas proposé. Sans la deuxième réponse, on ne propose rien.
   - Part à la BnF : le nom des auteurs et les titres parus. Jamais la bibliothèque ni un identifiant.
   - Résultats gardés 14 jours sur cet appareil (bf3nouv), jamais synchronisés. Textes À ÉCHAPPER à l'affichage. */
(function(){
const CLE='bf3nouv',JOUR=864e5,DUREE=14*JOUR,LOT=24,PAR=6;let cours=null;
const n=s=>FI.norm(s),lit=()=>{try{const c=JSON.parse(localStorage.getItem(CLE));return c&&c.v===2&&c.a&&typeof c.a==='object'&&!Array.isArray(c.a)?c:{v:2,a:{}}}catch(e){return{v:2,a:{}}}},ecrit=c=>{try{localStorage.setItem(CLE,JSON.stringify(c))}catch(e){}};
const depuis=()=>new Date().getFullYear()-1;
/* « Goscinny, Uderzo » : le premier ; « King, Stephen » reste entier */
function nom(a){const P=String(a||'').split(/\s*(?:,|;|&|\/|\bet\b|\band\b)\s*/).filter(Boolean);if(!P.length)return'';return(P.length===2&&/,/.test(a)&&!/\s/.test(P[0])&&!/[\s]/.test(P[1].replace(/-/g,''))?P[1]+' '+P[0]:P[0]).trim()}
const HORS=/^(collectif|anonyme|divers|inconnue?|auteurs?|various|unknown|anonymous|varios|verschiedene)\b/;
/* auteurs préférés d'abord : notes, nombre de livres, puis ajouts récents */
function auteurs(it){const M=new Map();(it||[]).forEach(i=>{if(i.kind!=='book')return;const a=nom(i.author),k=n(a);if(k.length<3||HORS.test(k))return;const x=M.get(k)||{k,a,s:0,id:0};x.s+=1+(+i.rating||0);x.id=Math.max(x.id,+i.id||0);M.set(k,x)});return[...M.values()].sort((x,y)=>y.s-x.s||y.id-x.id)}
const GROS=/^(voir de pres|feryane|gabelire|a vue d oeil|libra diffusio|de la loupe|ed(itions)? de la loupe|ndepend|france loisirs|fl editions|le grand livre du mois)/,REED=/caracteres|^nouv|reimpr|reed|anniversaire|collector|augmentee|revue/;
const complet=b=>[b.title,b.tome,b.part].filter(Boolean).join(' ');
/* un nom seul (« Hergé ») ne doit pas ramener tous ceux qui le portent */
const sien=(a,b)=>{const L=b.list.length?b.list:[b.author];return FI.author(a,L)===2&&(n(a).includes(' ')||L.some(x=>n(x)===n(a)))};
const candidat=(a,b)=>b.isbn&&+b.year>=depuis()&&+b.year<=depuis()+2&&(!b.lang||b.lang==='fre')&&sien(a,b)&&!GROS.test(n(b.publisher))&&!REED.test(n(b.edi))&&!/coffret/i.test(b.forme)&&!FI.adulte(b);
const memeL=(x,y)=>FI.title(complet(x),complet(y))>=2;
/* auteur disparu : la BnF donne ses dates, « 1802-1885 » ; « 1947-.... » pour un vivant. En cas d'homonymes, la majorité l'emporte */
function mort(a,L){let m=0,v=0;L.forEach(b=>(b.vies||[]).forEach(p=>{if(FI.author(a,[p.n])!==2)return;if(/\d{3,4}\??\s*-\s*\d{3,4}/.test(p.f))m++;else if(p.f)v++}));return m>v}
const DOC='bib.doctype any "a" and bib.publicationdate ',quiA=a=>'bib.author all "'+n(a)+'"',GR=8,MAX=150;
/* livres récents à vérifier pour un auteur, parmi des notices qui peuvent en concerner d'autres */
function retenus(a,L){const C=[];L.filter(b=>candidat(a,b)).sort((x,y)=>x.year-y.year).forEach(b=>{if(!C.some(c=>memeL(b,c)||(n(b.title)===n(c.title)&&(!b.tome||!c.tome))))C.push(b)});return C.sort((x,y)=>y.year-x.year).slice(0,12)}
const titres=B=>'('+[...new Set(B.map(b=>FI.mots(b.title).slice(0,6).join(' ')).filter(Boolean))].map(t=>'bib.title all "'+t+'"').join(' or ')+')';
/* « La tour » quand « La tour sombre » existait : réédition au titre abrégé */
const deja=(a,b,V)=>V.some(v=>sien(a,v)&&(memeL(b,v)||n(complet(v)).startsWith(n(complet(b))+' ')));
const fiche=(a,N)=>N.slice(0,PAR).map(b=>({title:b.title.replace(/([’'])\s+/g,'$1')+(b.tome?', tome '+(String(b.tome).replace(/^\s*t(?:ome)?\b\.?\s*0*(?=\d)/i,'')||b.tome):'')+(b.part?' : '+b.part:''),serie:b.serie,author:a,publisher:b.publisher,year:b.year,isbn:b.isbn,ark:b.ark,couv:b.couv,vt:b.title}));
/* un seul auteur, quand la réponse groupée est tronquée (auteur très réédité). null : pas de réponse */
async function unAuteur(a,vif){const an=depuis(),L=await FI.bnfL(quiA(a)+' and '+DOC+'>= "'+an+'"',30,vif);if(!L)return null;if(mort(a,L))return'mort';
 const T=retenus(a,L);if(!T.length)return[];const avant=B=>FI.bnfL(quiA(a)+' and '+DOC+'< "'+an+'" and '+titres(B),50,vif);
 const V=await avant(T);if(!V)return null;let N=T.filter(b=>!deja(a,b,V)).slice(0,PAR+2);
 if(V.total>50&&T.length>1){const G=[];for(const b of N){const U=await avant([b]);if(!U)return null;if(!deja(a,b,U)&&U.total<50)G.push(b)}N=G}
 return fiche(a,N)}
/* plusieurs auteurs en une demande, puis leurs éditions plus anciennes en une autre (adresse limitée à 1 800 signes) : 8 auteurs en 5 s au lieu de 1 à 2 minutes.
   rend(auteur, résultat) est appelée dès qu'un auteur est fini. Rend false si la BnF ne répond pas. */
async function groupe(X,vif,rend){const an=depuis(),seuls=async Y=>{for(const x of Y){const r=await unAuteur(x.a,vif);if(!r)return false;rend(x,r)}return true};if(X.length<2)return seuls(X);
 const L=await FI.bnfL('('+X.map(x=>quiA(x.a)).join(' or ')+') and '+DOC+'>= "'+an+'"',MAX,vif);if(!L)return false;if(L.total>MAX){const m=X.length>>1;return await groupe(X.slice(0,m),vif,rend)&&groupe(X.slice(m),vif,rend)}
 let R=[];X.forEach(x=>{if(mort(x.a,L))return rend(x,'mort');const T=retenus(x.a,L);T.length?R.push({x,T,q:'('+quiA(x.a)+' and '+titres(T)+')'}):rend(x,[])});
 while(R.length){const P=[R.shift()];while(R.length&&P.concat(R[0]).map(p=>p.q).join(' or ').length<1800)P.push(R.shift());
  const V=await FI.bnfL('('+P.map(p=>p.q).join(' or ')+') and '+DOC+'< "'+an+'"',MAX,vif);if(!V)return false;
  if(V.total>MAX){if(!await seuls(P.map(p=>p.x)))return false}else P.forEach(p=>rend(p.x,fiche(p.x.a,p.T.filter(b=>!deja(p.x.a,b,V)))))}
 return true}
/* Vérifie au plus LOT auteurs, par groupes. etape() est appelée après chaque auteur. Rend 'ok', 'panne' ou 'arret'. Une seule recherche à la fois. */
function cherche(it,vif,etape){if(cours)return cours.then(()=>vif()?cherche(it,vif,etape):'arret');
 cours=(async()=>{let c=lit();const A=auteurs(it),K=new Set(A.map(x=>x.k));Object.keys(c.a).forEach(k=>{if(!K.has(k))delete c.a[k]});
  const F=A.filter(x=>perime(c.a[x.k])).slice(0,LOT),rend=(x,L)=>{c.a[x.k]=L==='mort'?{t:Date.now(),l:[],m:1}:{t:Date.now(),l:L.map(b=>{const o=((c.a[x.k]||{}).l||[]).find(o=>o.isbn===b.isbn);return o&&o.cover!=null?{...b,cover:o.cover}:b})};ecrit(c);etape()};
  for(let i=0;i<F.length;i+=GR){if(!vif())return'arret';if(!await groupe(F.slice(i,i+GR),vif,rend))return vif()?'panne':'arret'}return'ok'})().catch(()=>'panne').finally(()=>{cours=null});return cours}
const perime=e=>!e||!Array.isArray(e.l)||!(Date.now()-e.t<(e.m?13:1)*DUREE)||e.t>Date.now()+JOUR;
/* à montrer : les plus récents d'abord, un livre par auteur avant le deuxième du même ; jamais un livre déjà possédé */
function liste(it){const c=lit(),A=auteurs(it),R=[],own=(it||[]).filter(i=>i.kind==='book');let fait=0;A.forEach((x,r)=>{const e=c.a[x.k];if(!e||!Array.isArray(e.l))return;if(!perime(e))fait++;
  e.l.filter(b=>b&&b.title&&+b.year>=depuis()&&!own.some(i=>(i.isbn&&FI.isbn(i.isbn).v===b.isbn)||FI.title(i.title,b.title)>=2)).forEach((b,j)=>R.push({b,r,j}))});
 return{L:R.sort((x,y)=>x.j-y.j||y.b.year-x.b.year||x.r-y.r).map(x=>x.b),fait,total:A.length}}
/* image réduite de la BnF (environ 20 Ko au lieu de 300), affichée sans vérification préalable ; '' si la BnF n'en a pas */
const image=b=>b.couv&&b.ark?'https://catalogue.bnf.fr/couverture?appName=NE&idArk='+b.ark+'&couverture=1&largeur=300&hauteur=450':b.cover||'';
/* autres sources, quand la BnF n'a pas d'image : une adresse, ou '' si aucune ; retenue avec le livre */
async function couv(b){if(b.cover!=null)return b.cover;const u=await FI.couv({title:b.vt||b.title,isbn:b.isbn,ark:b.ark,couv:false,src:'b'}).catch(()=>'');if(!u&&FI.enPause())return'';
 const c=lit();Object.values(c.a).forEach(e=>(e.l||[]).forEach(x=>{if(x.isbn===b.isbn)x.cover=u||''}));ecrit(c);b.cover=u||'';return b.cover}
window.NV={auteurs,cherche,liste,image,couv,depuis,nom,enCours:()=>!!cours};
})();
