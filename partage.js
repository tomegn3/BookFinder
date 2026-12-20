/* Liste partagée par lien : elle est écrite dans le lien lui-même (après le #), que le navigateur n'envoie à aucun serveur.
   Seuls partent : titre, auteur, type, ISBN, couverture de catalogue et le mot. Jamais la place, les prêts, les notes, les photos ni le nom. */
(function(){
const MAX=30,LONG=8000,MOT=200,KD=['book','dvd','music','game'];
/* couvertures : uniquement ces catalogues. Un lien reçu ne peut donc pas faire charger une image d'ailleurs. */
const CO=['https://covers.openlibrary.org/b/id/','https://inventaire.io/img/entities/','https://catalogue.bnf.fr/couverture?','https://books.google.com/books/'];
const net=(s,n)=>[...String(s==null?'':s).replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]+/g,' ').trim()].slice(0,n).join('');
const isbn=s=>{const n=String(s||'').replace(/[^0-9Xx]/g,'').toUpperCase();return/^(\d{9}[\dX]|\d{13})$/.test(n)?n:''};
const reste=s=>/^[\w?=&.%:\/+-]{1,200}$/.test(s)&&!s.includes('..');
const code=u=>{const k=CO.findIndex(p=>String(u||'').startsWith(p));return k<0||!reste(u.slice(CO[k].length))?'':k+u.slice(CO[k].length)};
const b64=s=>{let r='';new TextEncoder().encode(s).forEach(b=>r+=String.fromCharCode(b));return btoa(r).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
const d64=s=>new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0)));
/* objets → lien, ou '' si la liste est vide ou trop longue */
const rang=i=>{const r=[net(i.title,120),net(i.author,60),Math.max(0,KD.indexOf(i.kind)),isbn(i.isbn),i.noC&&!i.cover?'-':code(i.cover)];while(r.length>1&&!r[r.length-1])r.pop();return r};
function lien(L,mot,base){const l=L.slice(0,MAX).map(rang).filter(r=>r[0]);
 if(!l.length)return'';const u=base+'#l='+b64(JSON.stringify([1,net(mot,MOT),l]));return u.length>LONG?'':u}
/* lignes reçues (lien ou ami) → objets : rien n'est cru, tout est revérifié */
const lis=(l,max)=>l.slice(0,max).filter(Array.isArray).map(r=>{const c=typeof r[4]==='string'?r[4]:'',n=isbn(r[3]),u=CO[+c[0]]&&reste(c.slice(1))?CO[+c[0]]+c.slice(1):'';
   return{title:net(r[0],120),author:net(r[1],60),kind:KD[r[2]]||'book',isbn:n,cover:u||(c!=='-'&&n?'https://covers.openlibrary.org/b/isbn/'+n+'-L.jpg?default=false':'')}}).filter(i=>i.title);
/* lien reçu → {mot,it} ou null */
function lit(h){try{const m=/^#l=([\w-]{4,})$/.exec(h);if(!m||m[1].length>LONG)return null;const d=JSON.parse(d64(m[1]));
  if(!Array.isArray(d)||d[0]!==1||typeof d[1]!=='string'||!Array.isArray(d[2])||d[2].length>MAX)return null;
  const it=lis(d[2],MAX);
  return it.length?{mot:net(d[1],MOT),it}:null}catch(e){return null}}
window.BP={MAX,MOT,lien,lit,rang,lis};
})();
