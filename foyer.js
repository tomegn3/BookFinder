/* Chantier 50 : foyer partagé (Firestore, avec le compte de synchronisation). Les accès sont décidés par les règles Firebase.
   foyers/{créateur} = {m: membres (créateur en premier), n: prénoms, i: dernière invitation utilisée} · foyinv/{code} = {de, p: prénom du créateur, fin}
   Les membres synchronisent biblio/{créateur} (voir synchro.js). Au plus 6 comptes. Chacun peut modifier les livres. */
(function(){
const A=BFS.api,MAX=6,JOURS=7;
const err=c=>Object.assign(new Error(c),{c});
const nom=p=>A.racine()+'/'+p,txt=v=>({stringValue:String(v)}),fin=d=>d.name.split('/').pop();
const val=(d,k)=>{const f=d&&d.fields&&d.fields[k];return!f?undefined:f.arrayValue?(f.arrayValue.values||[]).map(v=>v.stringValue):f.mapValue?Object.fromEntries(Object.entries(f.mapValue.fields||{}).map(([a,b])=>[a,b.stringValue])):'timestampValue'in f?f.timestampValue:f.stringValue};
const moi=()=>{const u=A.uid();if(!u)throw err('session');return u};
const prenom=s=>BA.pseudo(s);
const ch=u=>'n.`'+u+'`';
async function lire(p){const r=await A.fs(nom(p));if(r.s===404)return null;if(r.s!==200)throw err('panne');return r.j}
async function ecrit(W){const r=await A.fs(A.racine()+':commit',{method:'POST',body:JSON.stringify({writes:W})});if(r.s===200)return;const c=r.j.error&&r.j.error.status;throw err(r.s===409||c==='FAILED_PRECONDITION'||c==='NOT_FOUND'?'conflit':'panne')}
async function mesInv(){const r=await A.fs(A.racine()+':runQuery',{method:'POST',body:JSON.stringify({structuredQuery:{from:[{collectionId:'foyinv'}],where:{fieldFilter:{field:{fieldPath:'de'},op:'EQUAL',value:txt(moi())}},limit:50}})});
 let l=null;try{l=JSON.parse(r.x)}catch(x){}if(r.s!==200||!Array.isArray(l))throw err('panne');return l.filter(x=>x.document).map(x=>x.document)}
const forme=(id,d)=>{const m=val(d,'m')||[],n=val(d,'n')||{};return{id,v:d.updateTime,m:m.map(u=>({u,p:n[u]||'?'})),chef:id}};
/* où en suis-je ? membre d'un foyer, créateur d'un foyer, ou rien */
async function charge(){const u=moi(),e=BFS.etat();
 if(e.fo){let d=null;try{d=await lire('foyers/'+e.fo)}catch(x){if(x.c!=='acces')throw x}if(!d||!(val(d,'m')||[]).includes(u))return{rien:1,parti:1};return Object.assign(forme(e.fo,d),{role:'membre'})}
 const d=await lire('foyers/'+u);if(!d)return{rien:1};const I=await mesInv(),t=Date.now();
 return Object.assign(forme(u,d),{role:'chef',inv:I.map(i=>({code:fin(i),fin:val(i,'fin')})).filter(i=>Date.parse(i.fin)>t).sort((a,b)=>a.fin<b.fin?-1:1)})}
async function cree(p){const u=moi();await ecrit([{update:{name:nom('foyers/'+u),fields:{m:{arrayValue:{values:[txt(u)]}},n:{mapValue:{fields:{[u]:txt(p)}}},i:txt('')}},currentDocument:{exists:false}}])}
async function invite(F){if(F.m.length>=MAX)throw err('plein');const b=crypto.getRandomValues(new Uint8Array(16)),code=btoa(String.fromCharCode(...b)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''),u=moi();
 const p=(F.m.find(x=>x.u===u)||{}).p||'';
 await ecrit([{update:{name:nom('foyinv/'+code),fields:{de:txt(u),p:txt(p),fin:{timestampValue:new Date(Date.now()+JOURS*864e5).toISOString()}}},currentDocument:{exists:false}}]);return code}
async function invitation(code){let d=null;try{d=await lire('foyinv/'+code)}catch(x){if(x.c!=='acces')throw x}if(!d||Date.parse(val(d,'fin'))<=Date.now())throw err('finie');return{code,de:val(d,'de'),p:prenom(val(d,'p'))||'',moi:val(d,'de')===moi()}}
/* rejoindre : on s'ajoute soi-même, l'invitation est effacée dans la même opération (elle ne sert qu'une fois).
   Un foyer créé ici et resté vide est retiré au passage. */
async function rejoint(i,p,seul){const u=moi(),W=[{update:{name:nom('foyers/'+i.de),fields:{n:{mapValue:{fields:{[u]:txt(p)}}},i:txt(i.code)}},updateMask:{fieldPaths:[ch(u),'i']},updateTransforms:[{fieldPath:'m',appendMissingElements:{values:[txt(u)]}}],currentDocument:{exists:true}},{delete:nom('foyinv/'+i.code)}];
 if(seul)W.push({delete:nom('foyers/'+u)});
 try{await ecrit(W)}catch(x){throw x.c==='acces'||x.c==='conflit'?err('finie'):x}await BFS.foyer(i.de,i.p)}
/* quitter : on se retire soi-même ; ses livres restent sur l'appareil */
async function quitte(F){const u=moi();await ecrit([{update:{name:nom('foyers/'+F.id),fields:{}},updateMask:{fieldPaths:[ch(u)]},updateTransforms:[{fieldPath:'m',removeAllFromArray:{values:[txt(u)]}}],currentDocument:{updateTime:F.v}}]);
 await BFS.foyer('','',(F.m.find(x=>x.u===F.id)||{}).p||'?')}
/* le créateur retire quelqu'un */
const retire=(F,id)=>ecrit([{update:{name:nom('foyers/'+F.id),fields:{}},updateMask:{fieldPaths:[ch(id)]},updateTransforms:[{fieldPath:'m',removeAllFromArray:{values:[txt(id)]}}],currentDocument:{updateTime:F.v}}]);
const annule=code=>ecrit([{delete:nom('foyinv/'+code)}]);
/* dissoudre : foyer et invitations ; la bibliothèque reste celle du créateur */
async function dissout(){const u=moi(),I=await mesInv();await ecrit([{delete:nom('foyers/'+u)},...I.map(i=>({delete:nom('foyinv/'+fin(i))}))])}
/* avant la suppression du compte : un membre quitte, un créateur dissout ; un service sans foyer (règles anciennes) ne bloque rien */
async function efface(){try{const F=await charge();if(F.role==='membre')await ecrit([{update:{name:nom('foyers/'+F.id),fields:{}},updateMask:{fieldPaths:[ch(moi())]},updateTransforms:[{fieldPath:'m',removeAllFromArray:{values:[txt(moi())]}}]}]);else if(F.role==='chef')await dissout()}catch(x){if(x.c!=='acces')throw x}}
window.BFF={MAX,JOURS,prenom,charge,cree,invite,invitation,rejoint,quitte,retire,annule,dissout,efface};
})();
