/* Amis sur invitation (Firestore, avec le compte de synchronisation). Les accès sont décidés par les règles Firebase, pas par ce fichier.
   partages/{uid} = pseudo + liste choisie (lu par les amis) · prives/{uid} = numéros des livres choisis et conversations lues (lu par soi seul)
   invitations/{code} · liens/{uidA_uidB} · blocages/{qui_bloque_qui} · signalements/{qui_signale_qui} (jamais relu par l'appli)
   Ne partent jamais : place, prêts, notes, résumé, photos, e-mail. Repère local : bf3_amis {uid, h} = dernière liste envoyée. */
(function(){
const A=BFS.api,LOC='bf3_amis',MAXL=200,JOURS=7;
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
const local=()=>{try{const l=pj(localStorage.getItem(LOC));return l&&l.uid===A.uid()?l:null}catch(e){return null}},garde=h=>{try{localStorage.setItem(LOC,JSON.stringify({uid:moi(),h}))}catch(e){}},oublie=()=>{try{localStorage.removeItem(LOC)}catch(e){}};
const lignes=d=>{const l=pj(d);return Array.isArray(l)&&l[0]===1&&Array.isArray(l[1])?BP.lis(l[1],MAXL):[]};
const enc=R=>JSON.stringify([1,R.slice(0,MAXL)]);

async function profil(){const u=moi(),d=await lire('partages/'+u);if(!d){oublie();return null}const q=await lire('prives/'+u),ids=pj(val(q,'d')||'[]');return{p:val(d,'p')||'',d:val(d,'d')||'',v:d.updateTime,ids:Array.isArray(ids)?ids:[]}}
async function charge(){const u=moi(),P=await profil();if(!P)return null;
 const[L,I,B]=await Promise.all([cherche('liens','u','ARRAY_CONTAINS'),cherche('invitations','de','EQUAL'),cherche('blocages','de','EQUAL')]);
 const am=await Promise.all(L.map(async l=>{const id=(val(l,'u')||[]).find(x=>x!==u);let d=null;try{d=await lire('partages/'+id)}catch(x){if(x.c!=='acces')throw x}return{id,p:pseudo(val(d,'p')),it:d?lignes(val(d,'d')):[]}}));
 return{moi:P,amis:am.filter(a=>a.id),inv:I.map(i=>({code:fin(i),fin:val(i,'fin')})).sort((a,b)=>String(a.fin)<String(b.fin)?-1:1),blo:B.map(b=>({id:val(b,'qui'),p:pseudo(val(b,'p'))}))}}
/* première fois : rien n'est partagé */
async function cree(p){const u=moi();await ecrit([pose('partages/'+u,{p:txt(p),d:txt(enc([])),a:{booleanValue:true}},{exists:false}),pose('prives/'+u,{d:txt('[]')})]);garde(enc([]))}
/* pseudo et liste partent ensemble, seulement si rien n'a changé ailleurs entre-temps */
async function publie(P,p,ids,R){const u=moi(),d=enc(R);if(d.length>100000)throw err('gros');await ecrit([pose('partages/'+u,{p:txt(p),d:txt(d),a:{booleanValue:true}},{updateTime:P.v}),{...pose('prives/'+u,{d:txt(JSON.stringify(ids.slice(0,MAXL)))}),updateMask:{fieldPaths:['d']}}]);garde(d)}
/* après une synchronisation réussie : un titre corrigé ou un livre parti est mis à jour chez les amis.
   Le choix des livres est relu sur le compte : un autre appareil a pu le changer. */
let pause=0,vif=false;
async function suit(faire){const l=local();if(!l||vif||Date.now()<pause)return;if(l.ids&&enc(faire(l.ids))===l.h)return;vif=true;
 try{const P=await profil();if(!P)return;const R=faire(P.ids),d=enc(R);if(d!==P.d)await publie(P,P.p,P.ids,R);localStorage.setItem(LOC,JSON.stringify({uid:moi(),h:d,ids:P.ids}))}catch(x){pause=Date.now()+(x.c==='conflit'?15000:300000)}finally{vif=false}}
async function invite(P){const b=crypto.getRandomValues(new Uint8Array(16)),code=btoa(String.fromCharCode(...b)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
 await ecrit([pose('invitations/'+code,{de:txt(moi()),p:txt(P.p),fin:{timestampValue:new Date(Date.now()+JOURS*864e5).toISOString()}},{exists:false})]);return code}
async function invitation(code){let d=null;try{d=await lire('invitations/'+code)}catch(x){if(x.c!=='acces')throw x}if(!d)throw err('finie');return{code,de:val(d,'de'),p:pseudo(val(d,'p')),moi:val(d,'de')===moi()}}
async function accepte(i){const u=moi(),id=paire(i.de,u);try{await ecrit([pose('liens/'+id,{u:{arrayValue:{values:[txt(i.de),txt(u)]}},de:txt(i.de),i:txt(i.code)},{exists:false}),ote('invitations/'+i.code)])}catch(x){throw x.c==='acces'||x.c==='conflit'?err('finie'):x}}
const annule=code=>ecrit([ote('invitations/'+code)]),retire=id=>ecrit([ote('liens/'+paire(id,moi()))]);
const bloque=(id,p)=>ecrit([ote('liens/'+paire(id,moi())),pose('blocages/'+moi()+'_'+id,{de:txt(moi()),qui:txt(id),p:txt(p)},{exists:false})]),debloque=id=>ecrit([ote('blocages/'+moi()+'_'+id)]);
/* x : copie des messages signalés, seulement si la raison est « un message » */
const signale=(id,p,m,x)=>ecrit([pose('signalements/'+moi()+'_'+id,{de:txt(moi()),qui:txt(id),p:txt(p),m:txt(m),...(x?{x:txt(x.slice(0,3000))}:{}),t:{timestampValue:new Date().toISOString()}},{exists:false})]);
async function efface(){const u=moi(),[L,I,B]=await Promise.all([cherche('liens','u','ARRAY_CONTAINS'),cherche('invitations','de','EQUAL'),cherche('blocages','de','EQUAL')]);
 await ecrit([ote('partages/'+u),ote('prives/'+u),...L.map(l=>ote('liens/'+fin(l))),...I.map(i=>ote('invitations/'+fin(i))),...B.map(b=>ote('blocages/'+fin(b)))]);oublie()}
window.BA={MAXL,JOURS,pseudo,local,charge,cree,publie,suit,invite,invitation,accepte,annule,retire,bloque,debloque,signale,efface,lignes,enc,outils:{A,val,moi,paire,base,lire,cherche,ecrit,pose,ote,fin,pj}};
})();
