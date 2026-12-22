/* Lecture et écriture uniques de la bibliothèque (clé bf3, format inchangé) */
(function(){
const K='bf3',BAD='bf3_illisible',PREV='bf3_avant_import',LAST='bf3_dernier_export';
const T={fr:['Impossible d’enregistrer : stockage plein. Exportez maintenant ce que vous voyez, puis retirez des photos.','Vos données sont illisibles. Rien ne sera écrasé. Téléchargez la copie et envoyez-la à votre développeur.','Télécharger','Dernier export','jamais','Pensez à sauvegarder votre bibliothèque.','Exporter','Plus tard','Fichier invalide. Rien n’a été modifié.','Remplacer votre bibliothèque ({a} livres) par ce fichier ({b} livres) ?','Annuler le dernier import','Revenir à la bibliothèque d’avant l’import ?','Import annulé par sécurité : pas assez de place pour garder une copie.','Continuer',"Enregistrement impossible : stockage plein. Rien n’a été modifié. Exportez, puis retirez des photos.","Un livre supprimé dans un onglet avait été modifié dans un autre : il a été conservé avec son historique.","Ce livre a été supprimé dans un autre onglet. Votre saisie est conservée : choisissez une étagère pour l’enregistrer comme nouveau livre.","Modifié entre-temps ailleurs : {a}. Touchez à nouveau « Enregistrer » pour remplacer.","Cette étagère ou ce meuble n’existe plus. Votre saisie est conservée : choisissez-en un autre.","Cette place vient d’être prise. Voici une autre place : vérifiez puis validez.","Modifié dans un autre onglet. Rien n’a été supprimé : vérifiez puis recommencez.","Remplacer les données actuelles ?","Fermer","Importer une sauvegarde","Bibliothèque illisible","Rien ne peut être ajouté ni modifié pour le moment, et rien n’est effacé. Si vous avez un fichier exporté, importez-le depuis la page Profil.","Après l’import, vous dépasserez la limite de votre forfait : {a} livres pour {b} emplacements. Tous vos livres seront conservés, mais vous ne pourrez plus en ajouter tant que vous dépasserez cette limite."],
en:['Could not save: storage is full. Export what you see now, then remove some photos.','Your data cannot be read. Nothing will be overwritten. Download the copy and send it to your developer.','Download','Last export','never','Remember to back up your library.','Export','Later','Invalid file. Nothing was changed.','Replace your library ({a} books) with this file ({b} books)?','Undo last import','Go back to the library from before the import?','Import cancelled for safety: not enough space to keep a copy.','Continue',"Could not save: storage is full. Nothing was changed. Export, then remove some photos.","A book deleted in one tab had been changed in another: it was kept with its history.","This book was deleted in another tab. Your input is kept: choose a shelf to save it as a new book.","Changed elsewhere meanwhile: {a}. Press Save again to replace.","This shelf or furniture no longer exists. Your input is kept: choose another one.","This spot has just been taken. Here is another one: check, then confirm.","Changed in another tab. Nothing was deleted: check, then try again.","Replace your current data?","Close","Import a backup","Library cannot be read","Nothing can be added or changed for now, and nothing is erased. If you have an exported file, import it from the Profile page.","After the import you will be over your plan’s limit: {a} books for {b} spots. All your books will be kept, but you cannot add more while you are over the limit."],
es:['No se pudo guardar: almacenamiento lleno. Exporta lo que ves ahora y quita algunas fotos.','No se pueden leer tus datos. No se sobrescribirá nada. Descarga la copia y envíala a tu desarrollador.','Descargar','Última exportación','nunca','Recuerda guardar una copia de tu biblioteca.','Exportar','Más tarde','Archivo no válido. No se ha cambiado nada.','¿Sustituir tu biblioteca ({a} libros) por este archivo ({b} libros)?','Deshacer la última importación','¿Volver a la biblioteca anterior a la importación?','Importación cancelada por seguridad: no hay espacio para guardar una copia.','Continuar',"No se pudo guardar: almacenamiento lleno. No se ha cambiado nada. Exporta y quita fotos.","Un libro eliminado en una pestaña se había modificado en otra: se ha conservado con su historial.","Este libro se eliminó en otra pestaña. Tus datos se conservan: elige un estante para guardarlo como libro nuevo.","Cambiado mientras tanto en otro sitio: {a}. Pulsa Guardar otra vez para sustituir.","Este estante o mueble ya no existe. Tus datos se conservan: elige otro.","Este sitio acaba de ocuparse. Aquí tienes otro: comprueba y confirma.","Modificado en otra pestaña. No se ha eliminado nada: comprueba y vuelve a intentarlo.","¿Sustituir los datos actuales?","Cerrar","Importar una copia","Biblioteca ilegible","Por ahora no se puede añadir ni cambiar nada, y no se borra nada. Si tienes un archivo exportado, impórtalo desde la página Perfil.","Tras la importación superarás el límite de tu plan: {a} libros para {b} lugares. Se conservarán todos tus libros, pero no podrás añadir más mientras superes el límite."],
de:['Speichern nicht möglich: Speicher voll. Exportieren Sie den angezeigten Stand und entfernen Sie Fotos.','Ihre Daten sind nicht lesbar. Nichts wird überschrieben. Laden Sie die Kopie herunter und senden Sie sie an Ihren Entwickler.','Herunterladen','Letzter Export','nie','Denken Sie an eine Sicherung Ihrer Bibliothek.','Exportieren','Später','Ungültige Datei. Nichts wurde geändert.','Ihre Bibliothek ({a} Bücher) durch diese Datei ({b} Bücher) ersetzen?','Letzten Import rückgängig machen','Zur Bibliothek vor dem Import zurückkehren?','Import aus Sicherheit abgebrochen: kein Platz für eine Kopie.','Weiter',"Speichern nicht möglich: Speicher voll. Nichts wurde geändert. Exportieren und Fotos entfernen.","Ein in einem Tab gelöschtes Buch wurde in einem anderen geändert: Es wurde mit Verlauf behalten.","Dieses Buch wurde in einem anderen Tab gelöscht. Ihre Eingabe bleibt: Wählen Sie ein Regal, um es neu zu speichern.","Inzwischen anderswo geändert: {a}. Erneut auf Speichern tippen, um zu ersetzen.","Dieses Regal oder Möbel existiert nicht mehr. Ihre Eingabe bleibt: Wählen Sie ein anderes.","Dieser Platz wurde gerade belegt. Hier ein anderer: prüfen und bestätigen.","In einem anderen Tab geändert. Nichts wurde gelöscht: prüfen und erneut versuchen.","Aktuelle Daten ersetzen?","Schließen","Sicherung importieren","Bibliothek nicht lesbar","Im Moment kann nichts hinzugefügt oder geändert werden, und nichts wird gelöscht. Wenn Sie eine exportierte Datei haben, importieren Sie sie auf der Profilseite.","Nach dem Import überschreiten Sie das Limit Ihres Tarifs: {a} Bücher für {b} Plätze. Alle Bücher bleiben erhalten, aber Sie können keine weiteren hinzufügen, solange Sie über dem Limit liegen."]};
let base=null,blocked=false,bad=null;
const get=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
const set=(k,v)=>{try{localStorage.setItem(k,v);return true}catch(e){return false}};
/* Safari compte deux octets par caractère dès qu'un seul sort du latin-1 (’ › œ €). Ces caractères sont donc écrits \uXXXX :
   même JSON, relu par toutes les versions, deux fois moins de place. Pas pour les textes surtout non latins, où ce serait plus long.
   Safari regarde la forme interne du texte, pas son contenu : atob(btoa()) rend exactement le même texte, mais en un octet par caractère. */
const court=s=>{const m=s.match(/[\u0100-\uffff]/g);if(m){if(m.length*5>=s.length)return s;s=s.replace(/[\u0100-\uffff]/g,c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0'))}
 if(s.length>100000)try{const r=atob(btoa(s));if(r.length===s.length)return r}catch(e){}return s};
/* Grande mémoire de l'appareil (IndexedDB), réservée aux copies de sécurité volumineuses. La bibliothèque elle-même reste dans bf3. */
const GROS=400000,PREVI='bf3_avant_import_grand';
const dep=(mode,f)=>new Promise((ok,non)=>{let q;try{q=indexedDB.open('bookfinder',1)}catch(e){return non(e)}const tm=setTimeout(()=>non(new Error('lent')),8000);
 q.onupgradeneeded=()=>q.result.createObjectStore('copies');q.onerror=()=>{clearTimeout(tm);non(q.error)};
 q.onsuccess=()=>{const b=q.result;b.onversionchange=()=>b.close();let r;try{const x=b.transaction('copies',mode);r=f(x.objectStore('copies'));
  x.oncomplete=()=>{clearTimeout(tm);b.close();ok(r&&r.result)};x.onabort=x.onerror=()=>{clearTimeout(tm);b.close();non(x.error)}}catch(e){clearTimeout(tm);b.close();non(e)}}});
const grand={lit:k=>dep('readonly',o=>o.get(k)),met:(k,v)=>dep('readwrite',o=>o.put(v,k)),ote:k=>dep('readwrite',o=>o.delete(k)),cles:()=>dep('readonly',o=>o.getAllKeys())};
const del=k=>{try{localStorage.removeItem(k)}catch(e){}};
const obj=o=>o&&typeof o==='object'&&!Array.isArray(o);
const parse=r=>{if(r===null)return{};try{const d=JSON.parse(r);return obj(d)&&['fu','sh','it','ev','wi','favs'].every(k=>d[k]==null||Array.isArray(d[k]))?d:null}catch(e){return null}};
let cur={};
const t=i=>(T[cur.lang]||T.fr)[i];
function download(text,name){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'application/json'}));a.download=name;document.body.append(a);a.click();a.remove()}
/* la bannière pousse la page vers le bas au lieu de recouvrir l’en-tête */
let watch=null;
function room(){const b=document.getElementById('bfb'),r=document.documentElement;if(!b){r.style.removeProperty('--bfb');return}r.style.setProperty('--bfb',Math.ceil(b.getBoundingClientRect().bottom+12)+'px')}
function unbanner(){const b=document.getElementById('bfb');if(b)b.remove();if(watch){watch.disconnect();watch=null}room()}
function banner(msg,buttons){if(!document.body){addEventListener('DOMContentLoaded',()=>banner(msg,buttons));return}
 unbanner();if(!document.getElementById('bfbs')){const s=document.createElement('style');s.id='bfbs';s.textContent='html{padding-top:var(--bfb,0px)}body>header{top:var(--bfb,0px)!important}';document.head.append(s)}
 const b=document.createElement('div');b.id='bfb';b.setAttribute('role','alert');
 b.style.cssText='position:fixed;left:12px;right:12px;top:calc(12px + env(safe-area-inset-top,0px));z-index:999;background:#111;color:#fff;padding:12px 14px;border-radius:12px;font:14px system-ui;max-width:560px;margin:auto;box-shadow:0 8px 30px #0005';
 b.append(msg);buttons.forEach(([label,fn])=>{const x=document.createElement('button');x.textContent=label;x.style.cssText='margin:8px 8px 0 0;padding:7px 12px;border-radius:8px;border:0;cursor:pointer';x.onclick=()=>{unbanner();fn()};b.append(' ',x)});document.body.append(b);room();if(window.ResizeObserver){watch=new ResizeObserver(room);watch.observe(b)}}
function corrupt(raw){blocked=true;bad=raw;set(BAD,raw);warn()}
function warn(){banner(t(1),[[t(2),()=>{download(bad,'bookfinder-illisible.json');warn()}],[t(22),()=>{}]])}
function load(){const raw=get(K),d=parse(raw);if(!d){corrupt(raw);return null}blocked=false;base=raw;cur=d;return raw===null?null:d}
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const byId=a=>Array.isArray(a)&&a.every(x=>obj(x)&&x.id!==undefined);
/* fusion à trois, champ par champ : ce que cette page a changé gagne, le reste vient de l’autre onglet ;
   une modification l’emporte sur une suppression faite ailleurs */
const prims=a=>Array.isArray(a)&&a.every(x=>x===null||typeof x!=='object');
function value(o,m,th){
 if(same(m,o))return th;if(same(th,o)||same(m,th))return m;
 if(m===undefined)return th;if(th===undefined)return m;
 if(byId(m)&&byId(th)){const map=a=>new Map((byId(a)?a:[]).map(x=>[x.id,x])),O=map(o),M=map(m),H=map(th),out=[];
  new Set([...M.keys(),...H.keys()]).forEach(id=>{const v=value(O.get(id),M.get(id),H.get(id));if(v!==undefined)out.push(v)});return out}
 if(prims(m)&&prims(th)){const O=prims(o)?o:[];return th.filter(x=>!(O.includes(x)&&!m.includes(x))).concat(m.filter(x=>!O.includes(x)&&!th.includes(x)))}
 if(obj(m)&&obj(th))return merge(obj(o)?o:{},m,th);
 return m}
function merge(o,m,th){const r={};new Set([...Object.keys(m),...Object.keys(th)]).forEach(k=>{const v=value(o[k],m[k],th[k]);if(v!==undefined)r[k]=v});return r}
/* un livre supprimé d’un côté mais modifié de l’autre (fiche, favori ou historique) est conservé, avec historique et favori */
function merge3(o,m,th){const r=merge(o,m,th);if(!byId(r.it))return r;const list=(d,k)=>Array.isArray(d[k])?d[k]:[];let kept=0;
 const IM=new Map(list(m,'it').map(y=>[y.id,y])),IT=new Map(list(th,'it').map(y=>[y.id,y]));
 list(o,'it').forEach(x=>{const id=x.id,inM=IM.get(id),inT=IT.get(id);if(!!inM===!!inT)return;
  const K=inM?m:th,item=inM||inT,evs=d=>list(d,'ev').filter(e=>e.item===id),fav=d=>list(d,'favs').includes(id);
  if(same(item,x)&&fav(K)===fav(o)&&same(evs(K),evs(o)))return;kept++;
  if(!r.it.some(y=>y.id===id))r.it.push(item);
  r.ev=list(r,'ev');evs(K).forEach(e=>{if(!r.ev.some(z=>z.id===e.id))r.ev.push(e)});
  if(fav(K)){r.favs=list(r,'favs');if(!r.favs.includes(id))r.favs.push(id)}});
 if(kept)banner(t(15),[['OK',()=>{}]]);return r}
/* met à jour le livre en mémoire sans casser les références déjà détenues */
function apply(S,r){Object.keys(r).forEach(k=>{if(byId(r[k])&&byId(S[k])){const M=new Map(S[k].map(x=>[x.id,x]));S[k]=r[k].map(x=>{const y=M.get(x.id);if(!y||y===x)return x;Object.keys(y).forEach(p=>{if(!(p in x))delete y[p]});return Object.assign(y,x)})}else S[k]=r[k]})}
function restore(S,raw){const d=parse(raw);if(!d)return;if(raw!==null)Object.keys(S).forEach(k=>{if(!(k in d)&&k!=='lang')delete S[k]});apply(S,d)}
/* données illisibles : rien n’est écrit, et la mémoire revient au dernier état enregistré connu */
function save(S){if(blocked){if(base!==null)restore(S,base);warn();return false}const raw=get(K);
 if(raw!==base){const th=parse(raw);if(!th){if(base!==null)restore(S,base);corrupt(raw);return false}apply(S,merge3(parse(base)||{},S,th))}
 const s=court(JSON.stringify(S));cur=S;if(!set(K,s)){if(raw!==null){base=raw;restore(S,raw)}banner(t(14),[[t(6),()=>exportNow(S)],[t(22),()=>{}]]);return false}base=s;return true}
function sync(S){const raw=get(K);if(blocked||raw===base)return false;const th=parse(raw);if(!th){corrupt(raw);return false}apply(S,merge3(parse(base)||{},S,th));base=raw;cur=S;return true}
function exportNow(S){const d=new Date().toISOString();download(JSON.stringify(S),'ma-bibliotheque-'+d.slice(0,10)+'-'+(S.it||[]).length+'.json');set(LAST,d)}
function status(S){cur=S;const d=get(LAST);return '<p class="mu">'+t(3)+' : '+(d?new Date(d).toLocaleDateString(S.lang||'fr'):t(4))+'</p>'+(get(PREV)!==null||get(PREVI)!==null?'<button class="btn g" onclick="askUndo()">'+t(10)+'</button>':'')}
function remind(S){cur=S;const d=get(LAST);if(!blocked&&(S.it||[]).length&&(!d||Date.now()-Date.parse(d)>14*864e5))banner(t(5),[[t(6),()=>exportNow(S)],[t(7),()=>{}]])}
const num=Number.isFinite,str=v=>v===undefined||v===null||typeof v==='string';
const list=(a,ok)=>Array.isArray(a)&&a.every(x=>obj(x)&&num(x.id)&&ok(x))&&new Set(a.map(x=>x.id)).size===a.length;
function check(text){const d=parse(String(text));if(!d||!Array.isArray(d.it)||!Array.isArray(d.fu)||!Array.isArray(d.sh))return null;
 const fu=new Set(d.fu.map(f=>f&&f.id));
 const ok=list(d.fu,f=>typeof f.name==='string')&&list(d.sh,s=>fu.has(s.f)&&num(s.cap)&&s.cap>0)&&
  list(d.it,i=>typeof i.title==='string'&&['author','publisher','collection','genre','isbn','cover','status','kind','who','since'].every(k=>str(i[k]))&&(!i.shelf||num(i.shelf))&&(i.slot===undefined||num(i.slot)))&&
  (d.ev||[]).every(obj)&&(d.wi||[]).every(obj)&&(d.favs||[]).every(num)&&(d.user===undefined||d.user===null||obj(d.user))&&(d.lang===undefined||!!T[d.lang]);
 return ok?d:null}
function replace(text){const d=check(text);if(!d)return false;const old=get(K),next=court(JSON.stringify(d));
 if(old!==null&&(old.length>GROS||!set(PREV,old)))return grandRemplace(next);
 if(!set(K,next)){alert(t(14));return false}if(get(PREVI)!==null){del(PREVI);grand.ote('avant-import').catch(()=>{})}blocked=false;base=next;return true}
/* la copie d'avant est d'abord écrite et relue dans la grande mémoire ; sans elle, rien n'est remplacé */
async function grandRemplace(next){for(let k=0;k<5;k++){const old=get(K);
  try{if(old!==null){await grand.met('avant-import',old);if(await grand.lit('avant-import')!==old)throw 0}}catch(e){alert(t(12));return false}
  if(get(K)!==old)continue;
  const p=get(PREV);del(PREV);if(old!==null&&!set(PREVI,new Date().toISOString())){if(p!==null)set(PREV,p);alert(t(12));return false}
  if(!set(K,next)){if(p!==null){del(PREVI);set(PREV,p)}alert(t(14));return false}blocked=false;base=next;return true}
 alert(t(12));return false}
async function grandAnnule(){let p=null;try{p=await grand.lit('avant-import')}catch(e){}if(typeof p!=='string'||!parse(p)||!set(K,p)){alert(t(14));return false}
 base=p;del(PREVI);await grand.ote('avant-import').catch(()=>{});location.reload();return true}
function undo(){const p=get(PREV);if(p===null)return get(PREVI)===null?false:grandAnnule();if(!set(K,p)){alert(t(14));return false}base=p;try{localStorage.removeItem(PREV)}catch(e){}location.reload();return true}
/* connecté à la synchronisation : pas de limite de livres (chantier 46 : comptes gratuits ouverts à tous) */
const relie=()=>{try{return!!JSON.parse(get('bf3_synchro')).rt}catch(e){return false}};
/* forfait : seuls les livres possédés occupent un emplacement (ni donnés, ni vendus) */
const MAX={free:30,dec:250,conf:500,prem:9999},gone=i=>i.status==='given'||i.status==='sold';
function quota(S){const n=(S.it||[]).filter(i=>!gone(i)).length,max=Math.max(relie()?MAX.prem:0,(MAX[S.plan]||MAX.free)+(+S.bonus||0));return{n,max,full:n>=max}}
/* Chantier 39 : demander au navigateur de protéger les données (navigator.storage.persist), et l'afficher dans Profil.
   La demande n'est faite que s'il y a au moins un livre. Rien n'est écrit ni effacé. */
const PT={fr:['Protection des données','active','non accordée par ce navigateur : exportez régulièrement','indisponible sur ce navigateur : exportez régulièrement'],
en:['Data protection','on','not granted by this browser: export regularly','not available in this browser: export regularly'],
es:['Protección de datos','activa','no concedida por este navegador: exporta con regularidad','no disponible en este navegador: exporta con regularidad'],
de:['Datenschutz im Browser','aktiv','von diesem Browser nicht gewährt: exportieren Sie regelmäßig','in diesem Browser nicht verfügbar: exportieren Sie regelmäßig']};
let prot=null;
const pt=i=>(PT[cur&&cur.lang]||PT.fr)[i];
const protIn=()=>prot==='on'||prot==='off'||prot==='na'?pt(0)+' : '+pt(prot==='on'?1:prot==='off'?2:3):'';
function protMaj(){const e=document.getElementById('bfProt');if(e)e.textContent=protIn()}
function protege(S){if(S)cur=S;const s=navigator.storage;
 if(!s||typeof s.persisted!=='function'||typeof s.persist!=='function'){prot='na';protMaj();return Promise.resolve(prot)}
 return s.persisted().then(p=>p?true:((cur&&cur.it)||[]).length?s.persist():null)
  .then(p=>{prot=p===true?'on':p===false?'off':null;protMaj();return prot})
  .catch(()=>{prot='na';protMaj();return prot})}
const st0=status;status=S=>st0(S)+'<p class="mu" id="bfProt">'+protIn()+'</p>';
const rm0=remind;remind=S=>{rm0(S);protege(S)};
window.BF={protege,prot:()=>prot,court,grand,GROS,quota,gone,unreadable:()=>blocked&&base===null,stored:()=>get(K)!==null,load,save,sync,exportNow,status,remind,check,replace,undo,t:(i,S)=>{if(S)cur=S;return t(i)},go:S=>{cur=S;return t(13)}};
})();
