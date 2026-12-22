/* Amis sur invitation (Firestore, avec le compte de synchronisation). Les accès sont décidés par les règles Firebase, pas par ce fichier.
   partages/{uid} = pseudo + liste montrée (lu par les amis) · prives/{uid} = livres montrés, choix et conversations lues (lu par soi seul)
   invitations/{code} · liens/{uidA_uidB} · blocages/{qui_bloque_qui} · signalements/{qui_signale_qui} (jamais relu par l'appli)
   Chantier 56 : prives.s = ce qui est choisi {v:1, s: meubles et collections ('f<id>', 'c<id>'), m: livres choisis un par un} ;
   prives.d garde la liste des numéros de livres, lue par les anciennes versions. Jusqu'à 5 000 livres.
   coeurs/{uid} = coups de cœur (livres notés 4 ou 5), seulement si la case est cochée ; lus par les amis qui ont aussi coché la case.
   Ne partent jamais : place, prêts, notes écrites, résumé, photos, e-mail. Repères locaux : bf3_amis, bf3_coeur, bf3_coeurs (effacés à la déconnexion). */
(function(){
const A=BFS.api,LOC='bf3_amis',LOCC='bf3_coeur',LOCA='bf3_coeurs',MAXL=5000,TAILLE=900000,MAXC=2000,TAILLEC=300000,JOURS=7;
const err=c=>Object.assign(new Error(c),{c}),pj=r=>{try{return JSON.parse(r)}catch(e){return null}};
const base=()=>A.racine(),nom=p=>base()+'/'+p,txt=v=>({stringValue:String(v)});
const val=(d,k)=>{const f=d&&d.fields&&d.fields[k];return!f?undefined:'stringValue'in f?f.stringValue:'timestampValue'in f?f.timestampValue:'arrayValue'in f?(f.arrayValue.values||[]).map(v=>v.stringValue):'booleanValue'in f?f.booleanValue:undefined};
const paire=(a,b)=>a<b?a+'_'+b:b+'_'+a;
const moi=()=>{const u=A.uid();if(!u)throw err('session');return u};
/* même contrôle que les règles d'accès ; les caractères invisibles sont retirés */
const pseudo=s=>{const p=String(s||'').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]+/g,' ').replace(/\s+/g,' ').trim();return p.length>=2&&p.length<=20&&!/[@:\/<>]/.test(p)?p:''};
async function lire(p){const r=await A.fs(nom(p));if(r.s===404)return null;if(r.s!==200)throw err('panne');return r.j}
async function cherche(col,champ,op){const r=await A.fs(base()+':runQuery',{method:'POST',body:JSON.stringify({structuredQuery:{from:[{collectionId:col}],where:{fieldFilter:{field:{fieldPath:champ},op,value:txt(moi())}},limit:300}})});
 const l=pj(r.x);if(r.s!==200||!Array.isArray(l))throw err('panne');return l.filter(x=>x.document).map(x=>x.document)}
async function ecrit(W){const r=await A.fs(base()+':commit',{method:'POST',body:JSON.stringify({writes:W})});if(r.s===200)return;const c=r.j.error&&r.j.error.status;throw err(r.s===409||c==='FAILED_PRECONDITION'||c==='NOT_FOUND'?'conflit':'panne')}
const pose=(p,f,c)=>Object.assign({update:{name:nom(p),fields:f}},c?{currentDocument:c}:{}),ote=p=>({delete:nom(p)});
const fin=d=>d.name.split('/').pop();
const lsL=k=>{try{const l=pj(localStorage.getItem(k));return l&&l.uid===A.uid()?l:null}catch(e){return null}},lsG=(k,o)=>{try{localStorage.setItem(k,JSON.stringify(Object.assign({uid:moi()},o)))}catch(e){}},lsO=k=>{try{localStorage.removeItem(k)}catch(e){}};
const local=()=>lsL(LOC),garde=(h,sel)=>lsG(LOC,{h,sel}),oublie=()=>{lsO(LOC);lsO(LOCC);lsO(LOCA)};
const lignes=(d,max)=>{const l=pj(d);return Array.isArray(l)&&l[0]===1&&Array.isArray(l[1])?BP.lis(l[1],max||MAXL):[]};
/* au plus 5 000 livres et 900 000 caractères, dans l'ordre donné */
const borne=(R,max,taille)=>{const o=[];let n=8;for(const r of R){if(o.length>=max)break;const j=JSON.stringify(r).length+1;if(n+j>taille)break;n+=j;o.push(r)}return o};
const enc=R=>JSON.stringify([1,borne(R,MAXL,TAILLE)]);
/* le choix : meubles et collections + livres un par un. Un ancien choix (avant le chantier 56) = livres un par un. */
const okS=s=>typeof s==='string'&&/^(a|[fc]\d{1,16})$/.test(s);
const choix=(t,ids)=>{const o=pj(t||'');if(o&&o.v===1)return{s:(Array.isArray(o.s)?o.s:[]).filter(okS).slice(0,300),m:(Array.isArray(o.m)?o.m:[]).filter(Number.isFinite).slice(0,MAXL)};return{s:[],m:(ids||[]).filter(Number.isFinite).slice(0,MAXL)}};
const choixT=sel=>JSON.stringify({v:1,s:(sel.s||[]).filter(okS).slice(0,300),m:(sel.m||[]).filter(Number.isFinite).slice(0,MAXL)});

async function profil(){const u=moi(),d=await lire('partages/'+u);if(!d){oublie();return null}const q=await lire('prives/'+u),ids=pj(val(q,'d')||'[]'),I=Array.isArray(ids)?ids:[];
 return{p:val(d,'p')||'',d:val(d,'d')||'',v:d.updateTime,ids:I,sel:choix(val(q,'s'),I)}}
/* coups de cœur d'une personne : null si elle n'a pas coché la case (ou si je ne l'ai pas cochée) */
async function coeursDe(id){let d=null;try{d=await lire('coeurs/'+id)}catch(x){if(x.c!=='acces')throw x}return d?lignes(val(d,'d'),MAXC):null}
async function charge(){const u=moi(),P=await profil();if(!P)return null;
 const[L,I,B,C]=await Promise.all([cherche('liens','u','ARRAY_CONTAINS'),cherche('invitations','de','EQUAL'),cherche('blocages','de','EQUAL'),coeursDe(u).catch(()=>null)]);
 P.co=!!C;if(C)coeurGarde(C);else lsO(LOCC);
 const am=await Promise.all(L.map(async l=>{const id=(val(l,'u')||[]).find(x=>x!==u);let d=null;try{d=await lire('partages/'+id)}catch(x){if(x.c!=='acces')throw x}
  const co=P.co&&id?await coeursDe(id).catch(()=>null):null;return{id,p:pseudo(val(d,'p')),it:d?lignes(val(d,'d')):[],co}}));
 const ok=am.filter(a=>a.id);if(P.co)retiensAmis(ok);else lsO(LOCA);
 return{moi:P,amis:ok,inv:I.map(i=>({code:fin(i),fin:val(i,'fin')})).sort((a,b)=>String(a.fin)<String(b.fin)?-1:1),blo:B.map(b=>({id:val(b,'qui'),p:pseudo(val(b,'p'))}))}}
/* première fois : rien n'est partagé */
async function cree(p){const u=moi(),sel={s:[],m:[]};await ecrit([pose('partages/'+u,{p:txt(p),d:txt(enc([])),a:{booleanValue:true}},{exists:false}),pose('prives/'+u,{d:txt('[]'),s:txt(choixT(sel))})]);garde(enc([]),sel)}
/* pseudo, liste et choix partent ensemble, seulement si rien n'a changé ailleurs entre-temps.
   ids = numéros des livres montrés (pour les anciennes versions), R = leurs lignes, sel = le choix (par défaut : celui du compte) */
async function publie(P,p,ids,R,sel){const u=moi(),d=enc(R),S=sel||P.sel||{s:[],m:ids};if(d.length>TAILLE+20)throw err('gros');
 await ecrit([pose('partages/'+u,{p:txt(p),d:txt(d),a:{booleanValue:true}},{updateTime:P.v}),{...pose('prives/'+u,{d:txt(JSON.stringify(ids.slice(0,MAXL))),s:txt(choixT(S))}),updateMask:{fieldPaths:['d','s']}}]);garde(d,S)}
/* après une synchronisation réussie : un livre rangé dans un meuble partagé apparaît, un titre corrigé est corrigé, un livre parti disparaît.
   Le choix est relu sur le compte : un autre appareil a pu le changer. BA.calc(sel) → {ids, R} est fourni par l'appli. */
let pause=0,vif=false;
async function suit(f){const l=local(),calc=window.BA.calc;if(!l||vif||Date.now()<pause)return;
 const C=s=>calc?calc(s):{ids:s.m,R:f(s.m)};
 if(l.sel&&enc(C(l.sel).R)===l.h)return;vif=true;
 try{const P=await profil();if(!P)return;const c=C(P.sel),d=enc(c.R);if(d!==P.d)await publie(P,P.p,c.ids,c.R,P.sel);else garde(d,P.sel)}catch(x){pause=Date.now()+(x.c==='conflit'?15000:300000)}finally{vif=false}}

/* ----- coups de cœur ----- */
const encC=R=>JSON.stringify([1,borne(R,MAXC,TAILLEC)]);
const coeurGarde=R=>lsG(LOCC,{h:encC(R)});
const coeurOn=()=>!!lsL(LOCC);
async function coeurPose(R){const u=moi(),d=encC(R);await ecrit([pose('coeurs/'+u,{d:txt(d)})]);lsG(LOCC,{h:d})}
async function coeurOte(){const u=moi();await ecrit([ote('coeurs/'+u)]);lsO(LOCC);lsO(LOCA)}
let vifC=false,pauseC=0;
async function coeurSuit(R){const l=lsL(LOCC);if(!l||vifC||Date.now()<pauseC)return;const d=encC(R);if(d===l.h)return;vifC=true;
 try{await coeurPose(R)}catch(x){pauseC=Date.now()+300000}finally{vifC=false}}
/* « aimé par vos amis » : repère local {l:[{id, p, k: clés des livres]}], t = date du dernier relevé */
const pli=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const cles=i=>{const k=[],n=String(i.isbn||'').replace(/[^0-9Xx]/g,'').toUpperCase();if(n)k.push('i'+n);const t=pli(i.title);if(t)k.push('t'+t+'|'+pli(i.author));return k};
function retiensAmis(am){lsG(LOCA,{t:Date.now(),l:am.filter(a=>a.co&&a.co.length).map(a=>({id:a.id,p:a.p,k:[...new Set(a.co.flatMap(cles))]}))})}
const amisCoeurs=()=>{const l=lsL(LOCA);return l&&Array.isArray(l.l)?l.l:[]};
/* relevé léger, au plus deux fois par jour : seulement les amitiés et les coups de cœur, pas les listes */
let vifA=false;
async function releve(force){const l=lsL(LOCA);if(!coeurOn()||vifA||(!force&&l&&Date.now()-l.t<432e5))return false;vifA=true;
 try{const u=moi(),L=await cherche('liens','u','ARRAY_CONTAINS'),old=new Map(amisCoeurs().map(a=>[a.id,a.p]));
  const am=await Promise.all(L.map(async x=>{const id=(val(x,'u')||[]).find(y=>y!==u);return{id,p:old.get(id)||'',co:id?await coeursDe(id).catch(()=>null):null}}));
  retiensAmis(am.filter(a=>a.id));return true}catch(x){return false}finally{vifA=false}}
const aimePar=i=>{const k=cles(i);return k.length?amisCoeurs().filter(a=>a.k.some(x=>k.includes(x))).map(a=>a.p||''):[]};

async function invite(P){const b=crypto.getRandomValues(new Uint8Array(16)),code=btoa(String.fromCharCode(...b)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
 await ecrit([pose('invitations/'+code,{de:txt(moi()),p:txt(P.p),fin:{timestampValue:new Date(Date.now()+JOURS*864e5).toISOString()}},{exists:false})]);return code}
async function invitation(code){let d=null;try{d=await lire('invitations/'+code)}catch(x){if(x.c!=='acces')throw x}if(!d)throw err('finie');return{code,de:val(d,'de'),p:pseudo(val(d,'p')),moi:val(d,'de')===moi()}}
async function accepte(i){const u=moi(),id=paire(i.de,u);try{await ecrit([pose('liens/'+id,{u:{arrayValue:{values:[txt(i.de),txt(u)]}},de:txt(i.de),i:txt(i.code)},{exists:false}),ote('invitations/'+i.code)])}catch(x){throw x.c==='acces'||x.c==='conflit'?err('finie'):x}}
const annule=code=>ecrit([ote('invitations/'+code)]),retire=id=>ecrit([ote('liens/'+paire(id,moi()))]);
const bloque=(id,p)=>ecrit([ote('liens/'+paire(id,moi())),pose('blocages/'+moi()+'_'+id,{de:txt(moi()),qui:txt(id),p:txt(p)},{exists:false})]),debloque=id=>ecrit([ote('blocages/'+moi()+'_'+id)]);
/* x : copie des messages signalés, seulement si la raison est « un message » */
const signale=(id,p,m,x)=>ecrit([pose('signalements/'+moi()+'_'+id,{de:txt(moi()),qui:txt(id),p:txt(p),m:txt(m),...(x?{x:txt(x.slice(0,3000))}:{}),t:{timestampValue:new Date().toISOString()}},{exists:false})]);
async function efface(){const u=moi(),[L,I,B]=await Promise.all([cherche('liens','u','ARRAY_CONTAINS'),cherche('invitations','de','EQUAL'),cherche('blocages','de','EQUAL')]);
 await ecrit([ote('partages/'+u),ote('prives/'+u),ote('coeurs/'+u),...L.map(l=>ote('liens/'+fin(l))),...I.map(i=>ote('invitations/'+fin(i))),...B.map(b=>ote('blocages/'+fin(b)))]);oublie()}
window.BA={MAXL,MAXC,JOURS,pseudo,local,charge,cree,publie,suit,invite,invitation,accepte,annule,retire,bloque,debloque,signale,efface,lignes,enc,choix,
 coeur:{on:coeurOn,pose:coeurPose,ote:coeurOte,suit:coeurSuit,releve,aimePar,amis:amisCoeurs,cles,enc:encC},
 outils:{A,val,moi,paire,base,lire,cherche,ecrit,pose,ote,fin,pj}};
})();
