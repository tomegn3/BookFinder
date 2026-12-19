/* Commun aux pages publiques : langue, style, en-tête, pied de page.
   Ne lit que la langue et le style de la bibliothèque ; n'écrit que la langue. */
const D={},LG=['fr','en','es','de'];
const textes=s=>s.trim().split('\n').forEach(l=>{const a=l.split('|');D[a[0]]=a.slice(1)});
textes(`
n_acc|Accueil|Home|Inicio|Start
n_sty|Styles|Styles|Estilos|Stile
n_tar|Tarifs|Pricing|Precios|Preise
n_aid|Aide|Help|Ayuda|Hilfe
openapp|Ouvrir l'appli|Open the app|Abrir la app|App öffnen
cta1|Commencer gratuitement|Start for free|Empezar gratis|Kostenlos starten
langue|Langue|Language|Idioma|Sprache
legal|Mentions légales|Legal notice|Aviso legal|Impressum
cgu|Conditions d'utilisation|Terms of use|Condiciones de uso|Nutzungsbedingungen
priv|Confidentialité|Privacy|Privacidad|Datenschutz
edito|Éditorial|Editorial|Editorial|Editorial
mini|Minimaliste|Minimalist|Minimalista|Minimalistisch
premium|Premium sombre|Premium dark|Premium oscuro|Premium dunkel
contemp|Contemporain|Contemporary|Contemporáneo|Modern
`);
const ST=()=>BF.load()||{};
const upd=o=>{const s=ST();Object.assign(s,o);return BF.save(s)};
let S=ST(),lang=LG.includes(S.lang)?S.lang:(LG.find(l=>(navigator.language||'').startsWith(l))||'fr');
const $=id=>document.getElementById(id);
const t=(k,o)=>{const r=D[k]||[k];let s=r[LG.indexOf(lang)]||r[0];if(o)for(const x in o)s=s.replace('{'+x+'}',o[x]);return s};
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const plie=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
/* style montré : celui essayé sur le site, sinon celui de l'application, sinon Contemporain. Essayer ici ne change pas l'application. */
const STY=['edito','mini','premium','contemp'],K='bf-site-style';
let sty=(()=>{let v='';try{v=sessionStorage.getItem(K)}catch(e){}return[v,S.theme,'contemp'].find(x=>STY.includes(x))})();
const pose=()=>{document.documentElement.dataset.t=sty;document.documentElement.lang=lang;const m=document.querySelector('meta[name=theme-color]');if(m)m.content=getComputedStyle(document.body).backgroundColor};
const logo=()=>'<svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="9" style="fill:var(--ink)"/><g style="fill:var(--bg)"><rect x="7" y="9" width="4" height="15" rx="1"/><rect x="13" y="6" width="4" height="18" rx="1"/><rect x="19" y="11" width="4" height="13" rx="1" transform="rotate(8 21 17)"/></g><circle cx="25" cy="8" r="3.2" style="fill:var(--acc)"/></svg>';
const logoF=()=>logo().replace('var(--ink)','var(--sfin)').replace('var(--bg)','var(--fin)');
const PAGE=location.pathname.split('/').pop()||'index.html';
function cadre(){pose();const L=[['index.html','n_acc'],['index.html#styles','n_sty'],['tarifs.html','n_tar'],['aide.html','n_aid']];
 $('hd').innerHTML='<a class="marque" href="index.html">'+logo()+'Bookfinder</a><nav aria-label="Bookfinder">'+L.map(x=>'<a href="'+x[0]+'"'+(x[0]===PAGE?' aria-current="page"':'')+'>'+t(x[1])+'</a>').join('')+'</nav><select id="lg" aria-label="'+t('langue')+'" onchange="setLang(this.value)">'+LG.map(l=>'<option value="'+l+'"'+(l===lang?' selected':'')+'>'+l.toUpperCase()+'</option>').join('')+'</select><a class="bt" href="app.html">'+t('openapp')+'</a>';
 $('ft').innerHTML='<a class="marque" href="index.html">'+logoF()+'Bookfinder</a>'+[['tarifs.html','n_tar'],['aide.html','n_aid'],['app.html#info-legal','legal'],['app.html#info-cgu','cgu'],['app.html#info-priv','priv']].map(x=>'<a href="'+x[0]+'">'+t(x[1])+'</a>').join('')}
function setLang(v){if(!LG.includes(v))return;lang=v;upd({lang:v});render()}
function setSty(v){if(!STY.includes(v))return;sty=v;try{sessionStorage.setItem(K,v)}catch(e){}pose();document.querySelectorAll('.chx button').forEach(b=>b.setAttribute('aria-checked',b.dataset.t===v))}
