/* Petite carte : images d'OpenStreetMap et repères numérotés. Module seul, sans bibliothèque ni clé.
   - Le serveur de cartes voit l'adresse IP et la zone affichée. Le point « moi » est dessiné ici, il n'est jamais envoyé.
   - Garder la mention © OpenStreetMap à côté. Usage léger seulement : aucune image n'est demandée d'avance.
   CT.pose(el,{moi:{lat,lon},P:[{lat,lon,nom}],T:{plus,moins,carte},clic(i),vide()}) */
(function(){
const DEF={url:(z,x,y)=>'https://tile.openstreetmap.org/'+z+'/'+x+'/'+y+'.png'};let C={...DEF};
const K=256,ZMAX=17,ZMIN=8,px=(p,z)=>{const n=K*2**z,s=Math.sin(Math.max(-85,Math.min(85,p.lat))*Math.PI/180);return{x:(p.lon+180)/360*n,y:(.5-Math.log((1+s)/(1-s))/(4*Math.PI))*n}};
function pose(el,o){const L=el.clientWidth||320,H=el.clientHeight||240,A=[o.moi,...o.P],cree=(t,c,p)=>{const e=document.createElement(t);e.className=c;p.append(e);return e};
 el.textContent='';el.setAttribute('role','group');el.setAttribute('aria-label',o.T.carte);const F=cree('div','ct-f',el),R=cree('div','ct-r',el);F.setAttribute('aria-hidden','true');R.setAttribute('aria-hidden','true');
 /* cadrée sur les 15 lieux les plus proches ; les autres se voient en réduisant */
 const boite=z=>{const Q=A.slice(0,16).map(p=>px(p,z)),x=Q.map(q=>q.x),y=Q.map(q=>q.y);return[Math.min(...x),Math.max(...x),Math.min(...y),Math.max(...y)]};
 let z=ZMAX-1;for(;z>ZMIN;z--){const b=boite(z);if(b[1]-b[0]<=L-64&&b[3]-b[2]<=H-76)break}
 const b=boite(z);let c={x:(b[0]+b[1])/2,y:(b[2]+b[3])/2-10},vu=new Map(),bon=0,mal=0;
 const M=[cree('i','ct-moi',R),...o.P.map((p,i)=>{const e=cree('button','ct-p',R);e.type='button';e.tabIndex=-1;e.textContent=i+1;e.title=p.nom||'';e.style.zIndex=o.P.length-i;e.onclick=()=>{M.forEach(m=>m.classList.toggle('on',m===e));o.clic(i)};return e})];
 function dessine(){const x0=c.x-L/2,y0=c.y-H/2,n=2**z,g=new Set();
  for(let i=Math.floor(x0/K);i*K<x0+L;i++)for(let j=Math.floor(y0/K);j*K<y0+H;j++){if(j<0||j>=n)continue;const k=z+'/'+i+'/'+j;g.add(k);let t=vu.get(k);
   if(!t){t=new Image();t.alt='';t.draggable=false;t.referrerPolicy='strict-origin-when-cross-origin';t.onload=()=>{bon++;t.style.opacity=1};t.onerror=()=>{mal++;t.style.visibility='hidden';if(!bon&&mal>2&&o.vide)o.vide()};t.src=C.url(z,((i%n)+n)%n,j);vu.set(k,t);F.append(t)}
   t.style.transform='translate('+Math.round(i*K-x0)+'px,'+Math.round(j*K-y0)+'px)'}
  vu.forEach((t,k)=>{if(!g.has(k)){t.remove();vu.delete(k)}});
  A.forEach((p,i)=>{const q=px(p,z);M[i].style.transform='translate('+Math.round(q.x-x0)+'px,'+Math.round(q.y-y0)+'px)'})}
 const zoom=d=>{const a=Math.max(ZMIN,Math.min(ZMAX,z+d));if(a===z)return;const r=2**(a-z);c={x:c.x*r,y:c.y*r};z=a;dessine()};
 [['+',o.T.plus,1],['−',o.T.moins,-1]].forEach(([s,t,d],i)=>{const e=cree('button','ct-z',el);e.type='button';e.textContent=s;e.setAttribute('aria-label',t);e.style.top=8+i*48+'px';e.onclick=()=>zoom(d)});
 const m=cree('a','ct-o',el);m.textContent='© OpenStreetMap';m.href='https://www.openstreetmap.org/copyright';m.target='_blank';m.rel='noopener noreferrer';
 let g=null,att=0;el.onpointerdown=e=>{if(e.target.closest('button,a')||!e.isPrimary)return;g={x:e.clientX,y:e.clientY,c};try{el.setPointerCapture(e.pointerId)}catch(x){}};
 el.onpointermove=e=>{if(!g||!e.isPrimary)return;c={x:g.c.x-(e.clientX-g.x),y:g.c.y-(e.clientY-g.y)};if(!att){att=1;requestAnimationFrame(()=>{att=0;dessine()})}};
 el.onpointerup=el.onpointercancel=()=>{g=null};
 dessine();return{zoom,choisit(i){M.forEach((m,k)=>m.classList.toggle('on',k===i+1))},etat:()=>({z,c,tuiles:vu.size})}}
window.CT={pose,regle(o){C=o?{...C,...o}:{...DEF}}};
})();
