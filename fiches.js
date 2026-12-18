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
const OLF='key,title,author_name,first_publish_year,cover_i,subject,language,isbn,editions,editions.key,editions.title,editions.subtitle,editions.isbn,editions.publisher,editions.cover_i,editions.language,editions.publish_year';
const img=n=>n>0?'https://covers.openlibrary.org/b/id/'+n+'-L.jpg':'';
function mapOL(d){const e=((d.editions||{}).docs||[])[0],L=d.author_name||[],ids=e?e.isbn||[]:(d.isbn||[]).length<=2?d.isbn||[]:[],s=d.subject||[],ys=e&&e.publish_year;
 return{title:(e&&e.title)||d.title||'',sub:(e&&e.subtitle)||'',alt:e&&e.title&&e.title!==d.title?d.title||'':'',author:L[0]||'',list:L,authors:L.join(', '),publisher:((e?e.publisher:d.publisher)||[])[0]||'',genre:s[0]||'',gAll:s.slice(0,30).join('; '),isbn:ids.find(x=>x.length===13)||ids[0]||'',isbns:ids,
  year:String((ys&&[].concat(ys)[0])||d.first_publish_year||''),cover:img(e&&e.cover_i)||img(d.cover_i),own:!!(e?e.cover_i:d.cover_i),desc:'',lang:((e?e.language:d.language)||[])[0]||'',key:d.key||'',src:'o'}}
/* résumé utilisable : assez long et dans la langue de l’appli */
const SW={fr:"le la les des une est dans qui que pour avec sur son sa ses au aux du il elle et",en:"the of and is in to a his her with that for on he she was it as by from",es:"el la los las una es en que por con su del al y se un lo para",de:"der die das und ist ein eine in den von mit zu dem auf im des sich er sie"};
function lang(s){const w=norm(s).split(" ");let b="",m=1;Object.keys(SW).forEach(l=>{const S=new Set(SW[l].split(" ")),n=w.filter(x=>S.has(x)).length;if(n>m){m=n;b=l}});return b}
const goodSum=(s,l)=>String(s||"").length>=60&&lang(s)===l;
/* Open Library accepte une requête par seconde et bloque au-delà : on attend son tour. alive() faux = demande abandonnée. */
let next=0,first=0;/* low : recherche de couverture, qui laisse passer ce que l’utilisateur vient de demander */
async function turn(alive,low){if(!low)first++;try{for(;;){if(alive&&!alive())return false;const n=Date.now();if(n>=next&&!(low&&first)){next=n+FI.pas;return true}await new Promise(r=>setTimeout(r,Math.max(next-n,low&&first?60:0)))}}finally{if(!low)first--}}
window.FI={pas:1100,turn,lang,goodSum,norm,isbn,title,author,level,choose,fits,has,mapOL,OLF,img};
})();
