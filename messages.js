/* Messages et prêts entre amis (Firestore, par amis.js). Les accès sont décidés par les règles Firebase, pas par ce fichier.
   discussions/{uidA_uidB} {u, de, t} = dernier mouvement · …/messages/{m} {de, k, x, l, t} : k 'm' texte, 'l' livre · …/prets/{p} {de, e, l, r, t, q}
   prets : de = la personne qui emprunte ; e = demande, oui, non, annule, rendu ; r = date de retour (AAAA-MM-JJ ou vide) ; q = dernier changement.
   prives/{uid}.v = jusqu'où chaque conversation a été lue. Ne partent jamais : place, notes, photos, e-mail, autres prêts. */
(function(){
const {A,val,moi,paire,base,lire,cherche,ecrit,pose,ote,fin,pj}=BA.outils,MAXT=500,PAGE=40;
const dis=id=>'discussions/'+paire(id,moi()),HEURE=k=>({fieldPath:k,setToServerValue:'REQUEST_TIME'}),txt=v=>({stringValue:String(v)});
const num=()=>btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
/* retours à la ligne gardés ; caractères invisibles retirés */
const net=s=>String(s||'').replace(/\r\n?/g,'\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f\u200b\u200e\u200f\u202a-\u202e\u2066-\u2069]+/g,' ').replace(/\n{3,}/g,'\n\n').trim().slice(0,MAXT);
const livre=l=>BP.lis([pj(l)].filter(Array.isArray),1)[0]||null;
const bouge=id=>({...pose(dis(id),{u:{arrayValue:{values:paire(id,moi()).split('_').map(txt)}},de:txt(moi())}),updateTransforms:[HEURE('t')]});
async function liste(id,col,q){const r=await A.fs(base()+'/'+dis(id)+':runQuery',{method:'POST',body:JSON.stringify({structuredQuery:{from:[{collectionId:col}],orderBy:[{field:{fieldPath:'t'},direction:'DESCENDING'}],...q}})}),l=pj(r.x);
 if(r.s!==200||!Array.isArray(l))throw Object.assign(new Error('panne'),{c:'panne'});return l.filter(x=>x.document).map(x=>x.document)}
const enD=d=>({de:val(d,'de')||'',t:val(d,'t')||''}),enM=d=>({id:fin(d),de:val(d,'de'),k:val(d,'k'),x:net(val(d,'x')),l:livre(val(d,'l')),t:val(d,'t')});
const enP=d=>({id:fin(d),de:val(d,'de'),e:val(d,'e'),l:livre(val(d,'l')),r:/^\d{4}-\d\d-\d\d$/.test(val(d,'r')||'')?val(d,'r'):'',t:val(d,'t'),q:val(d,'q'),v:d.updateTime});
/* toutes mes conversations, en deux lectures */
async function etat(){const u=moi(),[L,P]=await Promise.all([cherche('discussions','u','ARRAY_CONTAINS'),lire('prives/'+u)]),D={},v=pj(val(P,'v')||'{}');
 L.forEach(d=>{const id=(val(d,'u')||[]).find(x=>x!==u);if(id)D[id]=enD(d)});return{D,lu:v&&typeof v==='object'&&!Array.isArray(v)?v:{}}}
const tete=async id=>{const d=await lire(dis(id));return d?enD(d):null};
const lit=async(id,n=PAGE)=>(await liste(id,'messages',{limit:n})).map(enM);
const suite=async(id,t)=>(await liste(id,'messages',{limit:100,where:{fieldFilter:{field:{fieldPath:'t'},op:'GREATER_THAN',value:{timestampValue:t}}}})).map(enM);
const prets=async id=>(await liste(id,'prets',{limit:100})).map(enP).filter(p=>p.l);
const lu=v=>ecrit([{...pose('prives/'+moi(),{v:txt(JSON.stringify(v))},{exists:true}),updateMask:{fieldPaths:['v']}}]);
/* même numéro en cas de nouvel essai : un message déjà arrivé n'est pas doublé */
async function envoie(id,n,k,x,l){try{await ecrit([{...pose(dis(id)+'/messages/'+n,{de:txt(moi()),k:txt(k),x:txt(net(x)),l:txt(l?JSON.stringify(BP.rang(l)):'')},{exists:false}),updateTransforms:[HEURE('t')]},bouge(id)])}catch(e){if(e.c!=='conflit')throw e}}
async function demande(id,n,l){try{await ecrit([{...pose(dis(id)+'/prets/'+n,{de:txt(moi()),e:txt('demande'),l:txt(JSON.stringify(BP.rang(l))),r:txt('')},{exists:false}),updateTransforms:[HEURE('t'),HEURE('q')]},bouge(id)])}catch(e){if(e.c!=='conflit')throw e}}
/* refusé si l'autre personne a changé la demande entre-temps */
const repond=(id,p,e,r)=>ecrit([{...pose(dis(id)+'/prets/'+p.id,{e:txt(e),r:txt(r||'')},{updateTime:p.v}),updateMask:{fieldPaths:['e','r']},updateTransforms:[HEURE('q')]},bouge(id)]);
/* efface la conversation des deux côtés, par paquets */
async function efface(id){for(const col of['messages','prets'])for(let k=0;k<40;k++){const L=await liste(id,col,{limit:300});if(L.length)await ecrit(L.map(d=>ote(dis(id)+'/'+col+'/'+fin(d))));if(L.length<300)break}await ecrit([ote(dis(id))])}
window.BM={MAXT,PAGE,num,net,etat,tete,lit,suite,prets,lu,envoie,demande,repond,efface};
})();
