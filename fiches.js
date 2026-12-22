/* Choix de la bonne fiche : ISBN, titre, auteur. Aucune écriture ici, seulement des décisions.
   Règle : en cas de doute, on demande au lieu de remplir. */
(function(){
const norm=s=>String(s||'').toLowerCase().replace(/œ/g,'oe').replace(/æ/g,'ae').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
/* ----- ISBN : 10 ou 13 chiffres, avec ou sans tirets ----- */
const sum13=d=>[...d.slice(0,12)].reduce((a,c,k)=>a+c*(k%2?3:1),0);
function isbn(s){const raw=String(s||'').trim().replace(/^isbn(-1[03])?\s*:?\s*/i,'');if(!raw)return{v:'',ok:false,bad:false};
 const d=raw.replace(/[\s.\-\u2010-\u2015]/g,'').toUpperCase();
 if(!/^\d{8,14}X?$/.test(d))return{v:'',ok:false,bad:false};/* autre référence : ce n’est pas un ISBN */
 if(/^97[89]\d{10}$/.test(d))return(10-sum13(d)%10)%10===+d[12]?{v:d,ok:true,bad:false}:{v:'',ok:false,bad:true};
 if(/^\d{9}[\dX]$/.test(d)){const t=[...d].reduce((a,c,k)=>a+(c==='X'?10:+c)*(10-k),0);if(t%11)return{v:'',ok:false,bad:true};const b='978'+d.slice(0,9);return{v:b+(10-sum13(b)%10)%10,ok:true,bad:false}}
 return{v:'',ok:false,bad:true}}
/* ----- titres ----- */
const art=/^(le|la|les|l|un|une|des|the|a|an|el|los|las|der|die|das|ein|eine) (?=.)/;
const ttl=s=>norm(s).replace(art,''),main=s=>ttl(String(s||'').split(/\s[-–—]\s|[:;(\[\/]/)[0]);
const nums=s=>(norm(s).match(/\d+/g)||[]).join(' ');
function dist(a,b){if(Math.abs(a.length-b.length)>2)return 9;let p=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){const q=[i];for(let j=1;j<=b.length;j++)q[j]=Math.min(p[j]+1,q[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=q}return p[b.length]}
const typo=(a,b)=>{const n=Math.min(a.length,b.length);return a!==b&&dist(a,b)<=(n>=9?2:n>=5?1:0)};
/* 3 = même titre ; 2 = même titre avec sous-titre ou faute de frappe ; 1 = titre seulement ressemblant ; 0 = autre titre */
function title(a,b){const x=ttl(a),y=ttl(b);if(!x||!y)return 0;if(x===y)return 3;const n=nums(a),m=nums(b);if(n&&m&&n!==m)return 0;
 if(n===m&&((main(a)&&main(a)===main(b)&&(main(a)===x||main(b)===y))||typo(x,y)))return 2;
 return(' '+y+' ').includes(' '+x+' ')||(' '+x+' ').includes(' '+y+' ')?1:0}
/* ----- auteurs : 2 = même auteur ; 1 = proche (faute de frappe) ; 0 = autre auteur ; -1 = inconnu d’un côté ----- */
const part=new Set(['de','du','des','la','le','von','van','d','l','et','and']);
const toks=s=>norm(s).split(' ').filter(w=>w&&!part.has(w));
function one(A,B){const big=w=>w.length>1,like=(u,v)=>u===v||((u.length===1||v.length===1)&&u[0]===v[0]);
 const[S,L]=A.length<=B.length?[A,B]:[B,A];const fit=f=>{const left=L.slice();return S.every(u=>{const k=left.findIndex(v=>f(u,v));if(k<0)return false;left.splice(k,1);return true})};
 const common=S.some(u=>big(u)&&L.includes(u));
 if(common&&fit(like))return 2;
 return fit((u,v)=>like(u,v)||typo(u,v))&&S.some(big)?1:0}
function author(a,list){const A=toks(a),Ls=(Array.isArray(list)?list:String(list||'').split(/,|;/)).map(toks).filter(x=>x.length);if(!A.length||!Ls.length)return-1;
 const m=Math.max(...Ls.map(B=>one(A,B)));if(m===2)return 2;
 /* plusieurs auteurs saisis ensemble : chacun doit être reconnu */
 const P=String(a).split(/,|;|&|\/|\bet\b|\band\b/).map(toks).filter(x=>x.length);if(P.length>1&&P.every(p=>Ls.some(B=>one(p,B)===2)))return 2;
 return m}
const names=c=>c.list&&c.list.length?c.list:c.authors||c.author||'';
/* une adaptation ou un tome porte souvent un sous-titre, ou un autre auteur en premier : on demande */
const plain=c=>!c.sub||/^(roman|romans|nouvelles|recit|poemes|essai|novel|a novel|novela|biographie)$/.test(norm(c.sub));
const lead=(i,c)=>{const L=Array.isArray(names(c))?names(c):[names(c)];return author(i.author,L.slice(0,1))===2};
/* sure : même titre et même auteur ; near : à confirmer ; other : même titre, autre auteur ; far : titre ressemblant */
function level(i,c){const t=Math.max(title(i.title,c.title),c.alt?Math.min(2,title(i.title,c.alt)):0);if(!t)return'';const a=toks(i.author).length?author(i.author,names(c)):-1;
 if(a===0)return t===3?'other':'';if(a===2)return t===3&&plain(c)&&lead(i,c)?'sure':'near';if(a===1)return t>1?'near':'';
 return t===3?'near':t===2?'near':'far'}
const key=c=>toks((c.list&&c.list[0])||c.author||'').sort().join(' ');
/* fiche sûre seulement si tous les résultats sûrs désignent le même auteur */
function choose(i,C){const L=C.map(c=>[level(i,c),c]),of=k=>L.filter(x=>x[0]===k).map(x=>x[1]),sure=of('sure'),near=of('near');
 const solo=sure.every(c=>author((sure[0].list&&sure[0].list[0])||sure[0].author,names(c))===2);
 return{fill:sure.length&&solo?sure[0]:null,show:sure.concat(near),other:of('other').concat(of('far'))}}
/* l’ISBN saisi désigne-t-il bien le livre décrit ? */
function fits(i,c){const t=!norm(i.title)?3:Math.max(title(i.title,c.title),c.alt?title(i.title,c.alt):0);return t>=2&&(!toks(i.author).length||author(i.author,names(c))!==0)}
const has=(c,v)=>(c.isbns||[c.isbn]).some(x=>isbn(x).v===v);
/* ----- Open Library : une édition précise, jamais un mélange d’éditions ----- */
const OLF='key,title,author_name,first_publish_year,cover_i,subject,language,isbn,editions,editions.key,editions.title,editions.subtitle,editions.isbn,editions.publisher,editions.cover_i,editions.language,editions.publish_year,number_of_pages_median';
const img=n=>n>0?'https://covers.openlibrary.org/b/id/'+n+'-L.jpg':'';
function mapOL(d){const e=((d.editions||{}).docs||[])[0],L=d.author_name||[],ids=e?e.isbn||[]:(d.isbn||[]).length<=2?d.isbn||[]:[],s=d.subject||[],ys=e&&e.publish_year;
 return{title:(e&&e.title)||d.title||'',sub:(e&&e.subtitle)||'',alt:e&&e.title&&e.title!==d.title?d.title||'':'',author:L[0]||'',list:L,authors:L.join(', '),publisher:((e?e.publisher:d.publisher)||[])[0]||'',genre:s[0]||'',gAll:s.slice(0,30).join('; '),isbn:ids.find(x=>x.length===13)||ids[0]||'',isbns:ids,
  year:String((ys&&[].concat(ys)[0])||d.first_publish_year||''),cover:img(e&&e.cover_i)||img(d.cover_i),own:!!(e?e.cover_i:d.cover_i),desc:'',lang:((e?e.language:d.language)||[])[0]||'',key:d.key||'',src:'o',pages:+d.number_of_pages_median||0}}
/* résumé utilisable : assez long et dans la langue de l’appli */
const SW={fr:"le la les des une est dans qui que pour avec sur son sa ses au aux du il elle et",en:"the of and is in to a his her with that for on he she was it as by from",es:"el la los las una es en que por con su del al y se un lo para",de:"der die das und ist ein eine in den von mit zu dem auf im des sich er sie"};
function lang(s){const w=norm(s).split(" ");let b="",m=1;Object.keys(SW).forEach(l=>{const S=new Set(SW[l].split(" ")),n=w.filter(x=>S.has(x)).length;if(n>m){m=n;b=l}});return b}
const goodSum=(s,l)=>String(s||"").length>=60&&lang(s)===l;
/* Open Library accepte une requête par seconde et bloque au-delà : on attend son tour. alive() faux = demande abandonnée. */
let next=0,first=0;/* low : recherche de couverture, qui laisse passer ce que l’utilisateur vient de demander */
async function turn(alive,low){if(!low)first++;try{for(;;){if(alive&&!alive())return false;const n=Date.now();if(n>=next&&!(low&&first)){next=n+FI.pas;return true}await new Promise(r=>setTimeout(r,Math.max(next-n,low&&first?60:0)))}}finally{if(!low)first--}}
/* ----- secours par ISBN : BnF (auteur, éditeur) et Inventaire (couverture). Jamais d'erreur : null si rien ou si injoignable.
   La BnF bloque les demandes trop rapprochées : une toutes les 1,5 s, et 10 minutes de pause au premier refus. ----- */
const SEC={b:null,i:null,a:null},memB=new Map(),memI=new Map();let fileB=Promise.resolve(),pauseB=0,pauseI=0;
/* pause de la BnF : gardée d'une page à l'autre, pour ne pas la relancer trop tôt */
try{const t=+localStorage.getItem('bf3bnf');if(t>Date.now()&&t<Date.now()+6e5)pauseB=t}catch(e){}
const repos=()=>{pauseB=Date.now()+6e5;try{localStorage.setItem('bf3bnf',pauseB)}catch(e){}},enPause=()=>Math.max(0,pauseB-Date.now());
async function va(u,ms){const c=new AbortController(),t=setTimeout(()=>c.abort(),ms);try{const r=await fetch(u,{signal:c.signal});return{ok:r.ok,status:r.status,t:r.ok?await r.text():''}}catch(e){return{ok:false,status:'réseau',t:''}}finally{clearTimeout(t)}}
const isbn10=v=>{if(!/^978/.test(v))return'';const d=v.slice(3,12),s=(11-[...d].reduce((a,c,k)=>a+c*(10-k),0)%11)%11;return d+(s===10?'X':s)};
const recs=x=>[...new DOMParser().parseFromString(x,'text/xml').getElementsByTagNameNS('info:lc/xmlns/marcxchange-v2','record')];
/* texte d'une notice : sans signes invisibles, accents recollés */
const net=s=>String(s||'').replace(/[\u0080-\u009f]/g,'').replace(/([A-Za-z])([`´¨¸^])/g,(_,a,b)=>a+{'`':'\u0300','´':'\u0301','¨':'\u0308','¸':'\u0327','^':'\u0302'}[b]).normalize('NFC').replace(/\s+/g,' ').trim();
/* certains résumés de la BnF ont perdu toutes leurs apostrophes : « l hôpital ». Réparé seulement s'il n'en reste aucune et que le cas se répète */
const apo=s=>{const R=/(^|[^\p{L}])(qu|[cdjlmnst]) (?=[aeiouyhàâéèêëîïôûœæ])/giu;return/['’]/.test(s)||(s.match(R)||[]).length<2?s:s.replace(R,'$1$2’')};
/* une notice de la BnF (Unimarc) ; v : l'ISBN demandé, sinon celui de la notice. couv : la BnF dit avoir la couverture */
function recB(r,v){const Z=[...r.children].filter(e=>e.localName==='datafield'),z=t=>Z.filter(e=>t.includes(e.getAttribute('tag'))),c=(e,k)=>e?[...e.children].filter(x=>x.getAttribute('code')===k).map(x=>net(x.textContent)).filter(Boolean):[],un=(t,k)=>c(z([t])[0],k)[0]||'';
 const ids=z(['010']).flatMap(e=>c(e,'a')).map(x=>isbn(x).v).filter(Boolean),T=un('200','a').replace(/\s*\[[^\]]*\]/g,'');if(!T||/@/.test(T))return null;
 const P=z(['700','701','702']),au=P.filter(e=>c(e,'4').includes('070')),L=[...new Set((au.length?au:P.filter(e=>e.getAttribute('tag')!=='702'||!c(e,'4').length)).map(e=>[c(e,'b')[0],c(e,'a')[0]].filter(Boolean).join(' ')).filter(Boolean))],ed=z(['210','214'])[0];
 return{title:T,sub:c(z(['200'])[0],'e').join(' : '),alt:'',author:L[0]||'',list:L,authors:L.join(', '),publisher:(c(ed,'c')[0]||'').replace(/\s*\(.*$/,''),genre:'',gAll:'',isbn:v||ids[0]||'',isbns:v?[v]:ids,year:((c(ed,'d')[0]||'').match(/\d{4}/)||[''])[0],cover:'',own:true,desc:apo(z(['330']).flatMap(e=>c(e,'a')).join(' ')),lang:un('101','a'),key:'',src:'b',ids,ark:((r.getAttribute('id')||'').match(/^ark:\/12148\/cb\w+$/)||[''])[0],couv:z(['856']).some(e=>c(e,'b').some(x=>/couverture/i.test(x))),vies:P.map(e=>({n:[c(e,'b')[0],c(e,'a')[0]].filter(Boolean).join(' '),f:c(e,'f')[0]||''})),dit:un('200','f').split(/ ; |,/)[0].trim(),tome:un('200','h'),part:un('200','i'),edi:un('205','a'),forme:un('010','b')+' '+un('215','a'),serie:z(['225']).filter(e=>/^(?:t(?:ome|\.)?|vol(?:ume|\.)?)?\s*\d{1,3}$/i.test(c(e,'v')[0]||'')).map(e=>c(e,'a')[0]+', '+c(e,'v')[0])[0]||'',pages:+((un('215','a').match(/(\d+)\s*(?:p\b|p\.|pages)/)||[])[1]||0)}}
function lisB(x,v){for(const r of recs(x)){const b=recB(r,v);if(b&&b.ids.includes(v))return nomme(b)}return null}
/* le nom imprimé sur le livre plutôt que la forme savante : Khalil Gibran, et non Jibran Khalil Jibran */
function nomme(b){let n=b.dit;const d=/^(?:sous la dir(?:ection|\.)|préface|présenté) (?:de |d['’]|par )(.+)$/i.exec(n);if(!b.list.length&&d)n=d[1];else if(!b.list.length||/^(par|de|d['’]|sous|trad|préf|texte|ill)/i.test(n))return b;
 const k=toks(n).length;if(k>1&&k<5&&!/[\d\[\]:]/.test(n)&&(!b.list.length||one(toks(n),toks(b.author))))b.author=n,b.list=[n,...b.list.slice(1)],b.authors=b.list.join(', ');return b}
function bnf(v){if(memB.has(v))return Promise.resolve(memB.get(v));
 const p=fileB.then(async()=>{if(memB.has(v))return memB.get(v);if(Date.now()<pauseB)return null;
  const t=isbn10(v),q='bib.isbn adj "'+v+'"'+(t?' or bib.isbn adj "'+t+'"':''),r=await va('https://catalogue.bnf.fr/api/SRU?version=1.2&operation=searchRetrieve&recordSchema=unimarcXchange&maximumRecords=5&query='+encodeURIComponent(q),7000);
  SEC.b={ok:r.ok,status:r.status};if(!r.ok){repos();return null}let b=null;try{b=lisB(r.t,v)}catch(e){}memB.set(v,b);return b});
 fileB=p.catch(()=>{}).then(()=>new Promise(r=>setTimeout(r,Date.now()<pauseB?0:FI.pasB)));return p.catch(()=>null)}
/* ----- BnF par titre : sert seulement à proposer, jamais à remplir d'office ----- */
const VID=new Set('les des une est dans qui que pour avec sur son ses aux ere eme the and par nos vos mes tes'.split(' ')),memT=new Map(),mots=s=>{const w=norm(s).split(' ').filter(Boolean),f=w.filter(x=>x.length>2&&!VID.has(x));return f.length?f:w};
/* 0 à 1 : part des mots importants en commun */
function commun(a,b){const A=[...new Set(mots(a))],B=[...new Set(mots(b))],n=A.filter(x=>B.some(y=>x===y||typo(x,y))).length;return A.length&&B.length?[n/A.length,n/(A.length+B.length-n)]:[0,0]}
function tri(i,L){const N=[],O=[];L.forEach((c,k)=>{const plein=[c.title,c.sub].filter(Boolean).join(' : '),t=Math.max(title(i.title,c.title),title(i.title,plein)),[p,q]=commun(i.title,plein);
  if(t<2&&!(p>=.99&&q>=.5)&&!(p>=.75&&q>=.6))return;const a=toks(i.author).length?author(i.author,names(c)):-1;(a===0?O:N).push([t*2+q+(a>0?3:0)+(c.author?.2:0)+(c.isbn?.3:0)+(norm(c.title)===norm(i.title)?.1:0)-k/1e3,c])});
 /* une édition de chaque livre d'abord, puis les autres */
 const rang=l=>{const vu={};return l.sort((x,y)=>y[0]-x[0]).map(x=>{const c=x[1],k=norm(main(c.title)+' '+key(c));vu[k]=(vu[k]||0)+1;return[vu[k],c]}).sort((x,y)=>x[0]-y[0]).filter(x=>x[0]<4).map(x=>x[1])};const tous=N.map(x=>x[1]);return{near:rang(N),other:rang(O),tous}}
/* null : la BnF n'a pas répondu ; alive() faux : demande abandonnée */
function bnfT(i,alive){const m=mots(i.title).slice(0,8);if(!m.length)return Promise.resolve({near:[],other:[],tous:[]});
 const a=m.length<2?toks(i.author).sort((x,y)=>y.length-x.length)[0]||'':'',c=m.join(' ')+'|'+a,rend=L=>L&&tri(i,L);if(memT.has(c))return Promise.resolve(rend(memT.get(c)));
 let fait=0;const p=fileB.then(async()=>{if(memT.has(c))return memT.get(c);if(Date.now()<pauseB||(alive&&!alive()))return null;fait=1;
  const r=await va('https://catalogue.bnf.fr/api/SRU?version=1.2&operation=searchRetrieve&recordSchema=unimarcXchange&maximumRecords=20&query='+encodeURIComponent('bib.title all "'+m.join(' ')+'"'+(a?' and bib.author all "'+a+'"':'')+' and bib.doctype any "a"'),8000);
  SEC.b={ok:r.ok,status:r.status};if(!r.ok){repos();return null}const L=recs(r.t).map(x=>recB(x)).filter(Boolean).map(nomme);memT.set(c,L);return L});
 fileB=p.catch(()=>{}).then(()=>fait&&Date.now()>=pauseB?new Promise(r=>setTimeout(r,FI.pasB)):0);return p.then(rend).catch(()=>null)}
/* recherche libre dans le catalogue (nouveautes.js) : même file d'attente. null : pas de réponse, ou demande abandonnée (alive() faux).
   .total : nombre de notices au catalogue. Une réponse lente ne retient pas la file plus de 3 s, et seul un vrai refus met la BnF en pause. */
function bnfL(q,max,alive){let fait=0;const p=fileB.then(async()=>{if(Date.now()<pauseB||(alive&&!alive()))return null;fait=1;
  const r=await va('https://catalogue.bnf.fr/api/SRU?version=1.2&operation=searchRetrieve&recordSchema=unimarcXchange&maximumRecords='+max+'&query='+encodeURIComponent(q),20000);
  SEC.b={ok:r.ok,status:r.status};if(!r.ok){if(typeof r.status==='number')repos();return null}const m=/numberOfRecords>(\d+)</.exec(r.t);if(!m)return null;const L=recs(r.t).map(x=>recB(x)).filter(Boolean).map(nomme);L.total=+m[1];return L});
 fileB=Promise.race([p.catch(()=>{}),new Promise(r=>setTimeout(r,3000))]).then(()=>fait&&Date.now()>=pauseB?new Promise(r=>setTimeout(r,FI.pasB)):0);return p.catch(()=>null)}
/* couverture d'une édition précise : BnF, Inventaire, puis Open Library. sur=1 : seulement si le titre a pu être vérifié */
async function couv(b,sur){const v=isbn(b.isbn).v,n=b.src==='b'?b:v?await bnf(v):null;if(n&&(n===b||title(b.title,n.title)>=1)){const u=await imgB(n);if(u)return u}if(!v)return'';
 const c=await inv(v);if(c&&c.cover&&(c.title?title(b.title,c.title)>=1:!sur))return c.cover;if(sur)return'';const u='https://covers.openlibrary.org/b/isbn/'+v+'-L.jpg?default=false';return await FI.voir(u)?u:''}
async function inv(v){if(memI.has(v))return memI.get(v);if(Date.now()<pauseI)return null;
 const r=await va('https://inventaire.io/api/entities?action=by-uris&uris=isbn:'+v,7000);SEC.i={ok:r.ok,status:r.status};if(!r.ok){pauseI=Date.now()+6e5;return null}
 let b=null;try{const e=Object.values(JSON.parse(r.t).entities||{}).find(e=>((e.claims||{})['wdt:P212']||[]).some(s=>isbn(s).v===v)),m=e&&/^\/img\/entities\/([0-9a-f]{20,})$/.exec((e.image||{}).url||'');
  if(m)b={title:String((e.claims['wdt:P1476']||[])[0]||(e.labels||{}).fromclaims||''),cover:'https://inventaire.io/img/entities/'+m[1]}}catch(x){}
 memI.set(v,b);return b}
/* image de la BnF : même file d'attente ; une erreur veut dire « pas de couverture » */
const voir=u=>new Promise(r=>{const im=new Image(),t=setTimeout(()=>r(false),6000);im.onload=()=>{clearTimeout(t);r(im.naturalWidth>1)};im.onerror=()=>{clearTimeout(t);r(false)};im.src=u});
function imgB(n){const a=n&&n.couv&&n.ark;if(!a)return Promise.resolve('');const u='https://catalogue.bnf.fr/couverture?appName=NE&idArk='+a+'&couverture=1',p=fileB.then(async()=>Date.now()<pauseB?'':await FI.voir(u)?u:'');fileB=p.catch(()=>{}).then(()=>new Promise(r=>setTimeout(r,FI.pasB)));return p.catch(()=>'')}
/* complète b (fiche par ISBN, ou null) sans rien remplacer ; au-delà de 9 s, on rend ce qu'on a */
function secours(b,v){return Promise.race([secours2(b,v),new Promise(r=>setTimeout(()=>r(b),9000))])}
async function secours2(b,v){const[n,c]=await Promise.all([!b||!b.author||!b.publisher?bnf(v):null,!b||!b.cover?inv(v):null]);
 if(!b)b=n?Object.assign({},n):c&&c.title?{title:c.title,sub:'',alt:'',author:'',list:[],authors:'',publisher:'',genre:'',gAll:'',isbn:v,isbns:[v],year:'',cover:'',own:true,desc:'',lang:'',key:'',src:'i'}:null;
 else if(n&&fits(b,n)){if(!b.author){b.author=n.author;b.authors=n.authors;b.list=n.list}['publisher','year'].forEach(k=>{if(!b[k])b[k]=n[k]})}
 if(b&&c&&!b.cover&&(!c.title||title(b.title,c.title)>=2))b.cover=c.cover;
 if(b&&!b.cover){const r=n||await bnf(v);if(r&&fits(b,r))b.cover=await imgB(r)}return b}
/* résumé de la BnF : par ISBN ; avec autres=1, une autre édition du même livre (même titre et même auteur). ok : filtre de langue et de longueur */
async function resume(i,ok,autres){const v=isbn(i.isbn).v,n=v?await bnf(v):null;if(n&&title(i.title,n.title)&&(!toks(i.author).length||author(i.author,names(n))!==0)){const x=ok(n.desc);if(x)return x}
 if(!autres||!toks(i.author).length)return'';const T=await bnfT(i);for(const c of T?T.tous:[])if(title(i.title,c.title)>=2&&author(i.author,names(c))>0){const x=ok(c.desc);if(x)return x}return''}
/* ----- où trouver un livre : liens ouverts seulement quand on les touche ----- */
function ou(o){const z=isbn(o.isbn),e=encodeURIComponent,t=[o.title,o.author].map(s=>String(s||'').trim()).filter(Boolean).join(' '),liv=!o.kind||o.kind==='book';
 return(liv?[{n:'Les Libraires',k:'lib',u:'https://www.leslibraires.fr/recherche/?q='+e(z.ok?z.v:t)}]:[]).concat({n:'Leboncoin',k:'occ',u:'https://www.leboncoin.fr/recherche?'+(liv?'category=27&':'')+'text='+e(t)},{n:'Vinted',k:'occ',u:'https://www.vinted.fr/catalog?search_text='+e(t)})}
/* ----- éditions : en français, une édition étrangère passe après, et disparaît si une édition française du même livre est connue ----- */
const etr=b=>{const v=isbn(b.isbn).v;return v?!/^(9782|97910)/.test(v):!!b.lang&&!/^fr/.test(b.lang)};
const fran=L=>L.filter(b=>!etr(b)||!L.some(c=>!etr(c)&&title(b.title,c.title)>=2&&author([].concat(names(b))[0]||'',names(c))>0));
/* ----- Apple Books : reconnaît le livre et son auteur, rien d'autre. Ses images et ses textes sont réservés à sa boutique : jamais repris ici.
   Une demande toutes les 3,2 s, et 10 minutes de pause au premier refus. null : pas de réponse ----- */
const memA=new Map(),GUI=/\bfiches?\b|fichesde|\blecture\b|petit ?litteraire|encyclop|universalis|\banalyses?\b|\banonym|\bcollectif\b/;let fileA=Promise.resolve(),pauseA=0;
function apple(i,pays,alive){const q=[i.title,i.author].map(s=>String(s||'').trim()).filter(Boolean).join(' ').slice(0,200);if(!mots(i.title).length)return Promise.resolve([]);const c=(pays||'fr')+'|'+norm(q);
 const rend=L=>L&&L.map(b=>[title(i.title,b.title),b]).filter(x=>x[0]>=2).sort((x,y)=>y[0]-x[0]).map(x=>Object.assign({niv:x[0]},x[1]));if(memA.has(c))return Promise.resolve(rend(memA.get(c)));
 let fait=0;const p=fileA.then(async()=>{if(memA.has(c))return memA.get(c);if(Date.now()<pauseA||(alive&&!alive()))return null;fait=1;const r=await va('https://itunes.apple.com/search?media=ebook&entity=ebook&limit=12&country='+(pays||'fr')+'&term='+encodeURIComponent(q),6000);
  SEC.a={ok:r.ok,status:r.status};if(!r.ok){pauseA=Date.now()+6e5;return null}let L=[];try{L=(JSON.parse(r.t).results||[]).filter(x=>x&&x.trackName&&x.artistName&&!GUI.test(norm(x.artistName))&&!ADU.test(norm([x.trackName].concat(x.genres||[]).join(' ')))).map(x=>{const l=String(x.artistName).split(/,|&/).map(s=>s.trim()).filter(Boolean);
   return{title:String(x.trackName),sub:'',alt:'',author:l[0]||'',list:l,authors:l.join(', '),publisher:'',genre:'',gAll:'',isbn:'',isbns:[],year:'',cover:'',own:true,desc:'',lang:'',key:'',src:'a',url:/^https:\/\/books\.apple\.com\//.test(x.trackViewUrl)?x.trackViewUrl:''}})}catch(e){}memA.set(c,L);return L});
 fileA=p.catch(()=>{}).then(()=>fait?new Promise(r=>setTimeout(r,FI.pasA)):0);return p.then(rend).catch(()=>null)}
/* livre pour adultes d'après le catalogue : écarté des propositions, jamais d'une recherche précise ni de vos livres */
const ADU=/\b(porno\w*|eroti\w*|bdsm|hentai|sadomaso\w*|sex stories)\b/,adulte=b=>!!b&&(b.adu===1||ADU.test(norm([b.title,b.sub,b.authors,b.author,b.genre,b.gAll].join(' '))));
window.FI={bnfL,etr,fran,apple,pasA:3200,resume,bnfT,couv,mots,adulte,pasB:2000,SEC,bnf,inv,secours,ou,voir,enPause,reprend:()=>{pauseB=pauseI=pauseA=0;memB.delete('9782070360024');memI.delete('9782070360024')},pas:1100,turn,lang,goodSum,norm,isbn,title,author,level,choose,fits,has,mapOL,OLF,img};
})();
