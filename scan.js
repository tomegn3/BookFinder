/* Lecture du code-barres d'un livre (EAN-13) avec la caméra ou une photo.
   Tout se passe sur l'appareil : aucune image n'est envoyée ni enregistrée. Ce fichier ne lit et n'écrit aucune donnée. */
(function(){
/* ----- décodage : largeurs des barres, de 1 à 4 modules ----- */
const L=['3211','2221','2122','1411','1132','1231','1114','1312','1213','3112'].map(s=>[...s].map(Number)),G=L.map(a=>[...a].reverse());
const PREM=['LLLLLL','LLGLGG','LLGGLG','LLGGGL','LGLLGG','LGGLLG','LGGGLL','LGLGLG','LGLGGL','LGGLGL'];
const cle=c=>{let s=0;for(let i=0;i<12;i++)s+=+c[i]*(i%2?3:1);return(10-s%10)%10===+c[12]};
/* bords entre clair et foncé : mi-hauteur entre chaque creux et chaque bosse, ce qui supporte le flou et les ombres */
function bords(a){const n=a.length;let lo=255,hi=0;for(const v of a){if(v<lo)lo=v;if(v>hi)hi=v}const pas=Math.max(6,(hi-lo)*.13);if(hi-lo<24)return null;
 const X=[],V=[];let dir=0,m=0;for(let i=1;i<n;i++){if(dir>=0&&a[i]>a[m]||dir<=0&&a[i]<a[m]){if(dir)m=i;else if(Math.abs(a[i]-a[0])>=pas){dir=a[i]>a[0]?1:-1;X.push(0);V.push(a[0]);m=i}}
  else if(dir>0&&a[m]-a[i]>=pas||dir<0&&a[i]-a[m]>=pas){X.push(m);V.push(a[m]);dir=-dir;m=i}}
 if(!dir)return null;X.push(m);V.push(a[m]);
 const E=[];for(let k=0;k<X.length-1;k++){const mid=(V[k]+V[k+1])/2,mont=V[k+1]>V[k];let p=X[k];for(let i=X[k]+1;i<=X[k+1];i++)if(mont?a[i]>=mid:a[i]<=mid){p=i-1+(mid-a[i-1])/((a[i]-a[i-1])||1);break}E.push({p,noir:!mont})}return E}
function chiffre(w,i,T){const t=w[i]+w[i+1]+w[i+2]+w[i+3];let b=9,d=-1,j=0,b2=9;for(let s=0;s<T.length;s++)for(let k=0;k<10;k++){const p=T[s][k];let e=0;for(let q=0;q<4;q++){const x=w[i+q]*7/t-p[q];e+=x*x}
   /* écarts entre bords de même sens : insensibles aux barres qui paraissent trop épaisses */
   const u=(w[i]+w[i+1])*7/t-p[0]-p[1],v=(w[i+1]+w[i+2])*7/t-p[1]-p[2];e=e*.35+(u*u+v*v);if(e<b){b2=b;b=e;d=k;j=s}else if(e<b2)b2=e}return{d,j,e:b,m:b2-b,t}}
function ligne(a){const E=bords(a);if(!E||E.length<60)return null;const w=[];for(let i=0;i<E.length-1;i++)w.push(E[i+1].p-E[i].p);let best=null;
 for(let i=0;i+59<=w.length;i++){if(!E[i].noir)continue;const tot=E[i+59].p-E[i].p,mo=tot/95;if(mo<.9)continue;
  if([0,1,2,56,57,58,27,28,29,30,31].some(k=>w[i+k]<mo*.3||w[i+k]>mo*2))continue;
  const av=i?w[i-1]:99*mo,ap=i+59<w.length?w[i+59]:99*mo;if(av<mo*2.5||ap<mo*2.5)continue;
  let c='',par='',er=0,ok=1;for(let k=0;k<12&&ok;k++){const r=chiffre(w,i+3+k*4+(k>5?5:0),k<6?[L,G]:[L]);if(r.e>.3||r.m<.2||Math.abs(r.t/mo-7)>1.2)ok=0;er+=r.e+Math.max(0,.25-r.m);c+=r.d;if(k<6)par+=r.j?'G':'L'}
  if(!ok)continue;const f=PREM.indexOf(par);if(f<0)continue;c=f+c;if(!cle(c))continue;if(!best||er<best.er)best={c,er}}
 return best}
/* secours pour les images floues : chaque chiffre est comparé à son dessin rendu flou de la même façon.
   Réservé aux codes de livres (978, 979), dont l’alternance des dessins est connue : moins de confusions possibles */
const PT=4,MOD={},livre=c=>/^97[89]/.test(c)&&!/^9790/.test(c);
function modeles(sg){if(MOD[sg])return MOD[sg];const rend=b=>{const o=new Float32Array(7*PT);let m=0;for(let i=0;i<o.length;i++){const x=(i+.5)/PT;let s=0,t=0;for(let k=-3;k<10;k++){const v=k<0?b.av[k+3]:k>6?b.ap[k-7]:b.c[k];for(let z=0;z<4;z++){const d=(x-k-(z+.5)/4)/sg,g=Math.exp(-d*d/2);s+=g*v;t+=g}}o[i]=s/t;m+=o[i]}m/=o.length;let n=0;for(let i=0;i<o.length;i++){o[i]-=m;n+=o[i]*o[i]}n=Math.sqrt(n);for(let i=0;i<o.length;i++)o[i]/=n;return o};
 const bin=(p,v)=>p.flatMap((n,i)=>Array(n).fill(i%2?1-v:v));
 const g=T=>T.map(p=>rend({c:bin(p,0),av:[.5,.5,1],ap:[0,.5,.5]}));return MOD[sg]={L:g(L),G:g(G),R:L.map(p=>rend({c:bin(p,1),av:[.5,.5,0],ap:[1,.5,.5]}))}}
function floue(a){const E=bords(a);if(!E||E.length<22)return null;const deb=[],fins=[];
 for(let i=0;i<E.length;i++){const av=i?E[i].p-E[i-1].p:1e9,ap=i<E.length-1?E[i+1].p-E[i].p:1e9;if(E[i].noir)deb.push({i,p:E[i].p,z:av});else fins.push({i,p:E[i].p,z:ap})}
 let best=null,essais=0;for(const d of deb)for(const f of fins){const nb=f.i-d.i,mo=(f.p-d.p)/95;if(nb<21||nb>59||mo<1||d.z<mo*4.5||f.z<mo*4.5||++essais>5)continue;
  for(const sg of[.45,.65,.85]){const T=modeles(sg);for(const cb of[0,.7,-.7,1.4,-1.4])for(const eb of[0,.35,-.35]){let c='',som=0,ok=1;
   for(let k=0;k<12&&ok;k++){const m0=3+k*7+(k>5?5:0),v=new Float32Array(7*PT);let m=0;for(let i=0;i<v.length;i++){const u=m0+(i+.5)/PT,x=d.p+(u+cb*4*(u/95)*(1-u/95)+eb*(1-2*u/95))*mo,xi=x|0;v[i]=-(a[xi]+((a[xi+1]??a[xi])-a[xi])*(x-xi));m+=v[i]}m/=v.length;let n=0;for(let i=0;i<v.length;i++){v[i]-=m;n+=v[i]*v[i]}n=Math.sqrt(n)||1;
    let b=-1,b2=-1,q=0;(k>5?T.R:PREM[9][k]==='G'?T.G:T.L).forEach((p,y)=>{let r=0;for(let i=0;i<v.length;i++)r+=p[i]*v[i];r/=n;if(r>b){b2=b;b=r;q=y}else if(r>b2)b2=r});
    if(b<.85||b-b2<.025)ok=0;som+=b;c+=q}
   if(!ok||som/12<.94)continue;c='9'+c;if(livre(c)&&cle(c)&&(!best||som>best.som))best={c,som}}}}
 return best}
/* plusieurs lignes, sous plusieurs angles ; deux lignes d'accord sont exigées */
function lire(g,W,H,angles,nb){const vus={};let top=null;const cx=W/2,cy=H/2;
 for(const an of angles){const r=an*Math.PI/180,co=Math.cos(r),si=Math.sin(r),R=Math.min(co?cx/Math.abs(co):1e9,si?cy/Math.abs(si):1e9)+Math.min(W,H)*.15,hp=(Math.abs(co)>.7?H:W)*.46;
  for(let k=0;k<nb;k++){const o=(k%2?1:-1)*Math.ceil(k/2)/(nb/2)*hp,x0=cx-si*o,y0=cy+co*o,n=Math.min(2400,Math.round(R*2)),a=new Float32Array(n);let q=0;
   for(let i=0;i<n;i++){const s=i-n/2,x=x0+co*s,y=y0+si*s;let t=0,c=0;for(let z=-1;z<2;z++){const X=x-si*z*1.5,Y=y+co*z*1.5,xi=X|0,yi=Y|0;if(X<0||Y<0||xi>=W-1||yi>=H-1)continue;const fx=X-xi,fy=Y-yi,p=yi*W+xi;t+=(g[p]*(1-fx)+g[p+1]*fx)*(1-fy)+(g[p+W]*(1-fx)+g[p+W+1]*fx)*fy;c++}if(c)a[q++]=t/c}
   if(q<90)continue;const b=a.subarray(0,q);for(const lis of[0,1]){let d=b;if(lis){d=new Float32Array(q);for(let i=0;i<q;i++)d[i]=(b[Math.max(0,i-1)]+2*b[i]+b[Math.min(q-1,i+1)])/4}
    const u=ligne(d)||ligne(Float32Array.from(d).reverse());if(u){vus[u.c]=(vus[u.c]||0)+1;break}if(lis){const d2=new Float32Array(q);for(let i=0;i<q;i++)d2[i]=(d[Math.max(0,i-1)]+2*d[i]+d[Math.min(q-1,i+1)])/4;const z=floue(d2)||floue(Float32Array.from(d2).reverse());if(z)vus[z.c]=(vus[z.c]||0)+1}}}
 }
 const T=Object.entries(vus).sort((a,b)=>b[1]-a[1]);if(T.length&&T[0][1]>=2&&(!T[1]||T[0][1]>=T[1][1]*3))top=T[0][0];return top}
function gris(src,sx,sy,sw,sh,W,H,cv){cv.width=W;cv.height=H;const c=cv.getContext('2d',{willReadFrequently:true});c.imageSmoothingQuality='high';c.drawImage(src,sx,sy,sw,sh,0,0,W,H);const d=c.getImageData(0,0,W,H).data,g=new Uint8ClampedArray(W*H);for(let i=0,j=0;j<g.length;i+=4,j++)g[j]=(d[i]*77+d[i+1]*150+d[i+2]*29)>>8;return g}
const ANG=[0,90,15,-15,30,-30,45,-45,60,-60,75,-75];
/* photo : image entière puis agrandissements successifs */
function photo(im){const w=im.naturalWidth||im.width,h=im.naturalHeight||im.height,cv=document.createElement('canvas');let autre=null;
 for(const[z,m]of[[1,1400],[1,800],[.6,1400],[1,2200],[.35,1200]])for(const[dx,dy]of z===1?[[0,0]]:[[0,0],[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,1],[1,-1],[-1,1]]){const sw=w*z,sh=h*z,k=Math.min(1,m/Math.max(sw,sh)),W=Math.round(sw*k),H=Math.round(sh*k);if(W<100||H<40)continue;
  const g=gris(im,(w-sw)/2*(1+dx),(h-sh)/2*(1+dy),sw,sh,W,H,cv),c=lire(g,W,H,ANG,z===1?25:13);if(c){if(livre(c))return c;autre=c}}return autre}

/* ----- fenêtre ----- */
const LG=['fr','en','es','de'],D={
 ti:['Scanner le code-barres','Scan the barcode','Escanear el código de barras','Strichcode scannen'],
 vi:['Placez le code-barres dans le cadre, à environ 15 cm.','Place the barcode in the frame, about 15 cm away.','Coloca el código en el marco, a unos 15 cm.','Strichcode in den Rahmen halten, etwa 15 cm entfernt.'],
 at:['Ouverture de la caméra…','Opening the camera…','Abriendo la cámara…','Kamera wird geöffnet…'],
 lg:['Pas encore lu : éloignez un peu le livre et évitez les reflets, ou prenez une photo.','Not read yet: move the book back a little and avoid glare, or take a photo.','Aún sin leer: aleja un poco el libro y evita los reflejos, o haz una foto.','Noch nicht gelesen: Buch etwas weiter weg halten, Reflexe vermeiden oder ein Foto machen.'],
 re:['Caméra refusée. Autorisez-la dans les réglages de Safari, ou prenez une photo du code.','Camera denied. Allow it in your browser settings, or take a photo of the barcode.','Cámara denegada. Permítela en los ajustes del navegador o haz una foto del código.','Kamera verweigert. In den Browser-Einstellungen erlauben oder den Code fotografieren.'],
 no:['Caméra indisponible ici. Prenez une photo du code.','Camera not available here. Take a photo of the barcode.','Cámara no disponible aquí. Haz una foto del código.','Kamera hier nicht verfügbar. Fotografieren Sie den Code.'],
 ph:['Prendre une photo','Take a photo','Hacer una foto','Foto machen'],
 ec:['Aucun code lu sur cette photo. Reprenez-la plus nette et bien droite.','No barcode read in this photo. Try again, sharp and straight.','No se ha leído ningún código en la foto. Repítela nítida y recta.','Kein Code auf dem Foto erkannt. Bitte scharf und gerade wiederholen.'],
 an:['Lecture de la photo…','Reading the photo…','Leyendo la foto…','Foto wird gelesen…'],
 im:['Image illisible : choisissez une autre photo.','Unreadable image: choose another photo.','Imagen ilegible: elige otra foto.','Bild nicht lesbar: anderes Foto wählen.'],
 pl:['Ce code n’est pas celui d’un livre. Cherchez celui qui commence par 978 ou 979.','This is not a book barcode. Look for the one starting with 978 or 979.','Este código no es de un libro. Busca el que empieza por 978 o 979.','Das ist kein Buch-Code. Suchen Sie den mit 978 oder 979 am Anfang.'],
 fe:['Fermer','Close','Cerrar','Schließen']};
let ouv=null;
function ouvrir(o){if(ouv)ouv.fin();const l=Math.max(0,LG.indexOf(o.lang)),t=k=>D[k][l],av=document.activeElement,e=document.createElement('div');e.id='scan';e.setAttribute('role','dialog');e.setAttribute('aria-modal','true');e.setAttribute('aria-label',t('ti'));
 e.style.cssText='position:fixed;inset:0;z-index:1000;background:#000;color:#fff;display:flex;flex-direction:column;font:16px/1.4 -apple-system,system-ui,sans-serif;padding:env(safe-area-inset-top,0) 0 env(safe-area-inset-bottom,0)';
 const B='font:inherit;font-weight:700;border-radius:12px;padding:13px 16px;border:1px solid #fff6;cursor:pointer;flex:1;text-align:center;';
 e.innerHTML='<h2 style="margin:0;padding:16px;font-size:19px;color:#fff">'+t('ti')+'</h2><div style="position:relative;flex:1;min-height:0;overflow:hidden;background:#111"><video playsinline muted autoplay style="width:100%;height:100%;object-fit:cover;display:block"></video><div style="position:absolute;left:7%;right:7%;top:50%;height:34%;max-height:210px;transform:translateY(-50%);border:3px solid #fff;border-radius:16px;box-shadow:0 0 0 2000px #0007"></div></div><p role="status" aria-live="polite" style="margin:0;padding:14px 16px;min-height:72px;color:#fff"></p><div style="display:flex;gap:10px;padding:0 16px 16px"><label style="'+B+'background:#fff;color:#000">'+t('ph')+'<input type="file" accept="image/*" capture="environment" style="position:absolute;opacity:0;width:1px;height:1px"></label><button type="button" style="'+B+'background:#000;color:#fff">'+t('fe')+'</button></div>';
 document.body.append(e);const deb=document.body.style.overflow;document.body.style.overflow='hidden';
 const v=e.querySelector('video'),p=e.querySelector('p'),cad=v.nextElementSibling,inp=e.querySelector('input'),cv=document.createElement('canvas');let flux=null,vif=true,der='',n=0,t0=0,min=0,demande=0,natif=null,tenu=0,sauf=o.sauf||'',vu=0;
 /* m : message de la caméra, il n'efface pas tout de suite celui d'une photo */
 const dit=(k,m)=>{if(m&&Date.now()<tenu)return;if(p.textContent!==t(k))p.textContent=t(k)};
 const stop=()=>{clearTimeout(min);if(flux){flux.getTracks().forEach(x=>x.stop());flux=null}v.srcObject=null};
 const fin=()=>{if(!vif)return;vif=false;stop();document.removeEventListener('visibilitychange',vis);removeEventListener('pagehide',fin);removeEventListener('keydown',tch);document.body.style.overflow=deb;e.remove();ouv=null;if(av&&av.isConnected&&av.focus&&!/INPUT|TEXTAREA/.test(av.tagName))av.focus()};
 const gagne=c=>{if(!vif)return;if(!livre(c)){dit('pl');t0=Date.now();return}if(navigator.vibrate)navigator.vibrate(60);fin();o.ok(c)};
 const vis=()=>{if(document.hidden){demande++;stop()}else if(!flux)cam()},tch=x=>{if(x.key==='Escape'){x.preventDefault();fin()}};
 if('BarcodeDetector'in window)try{window.BarcodeDetector.getSupportedFormats().then(f=>{if(f.includes('ean_13'))natif=new window.BarcodeDetector({formats:['ean_13']})}).catch(()=>{})}catch(x){}
 async function tour(){if(!vif||!flux)return;const d0=Date.now();let c=null;const w=v.videoWidth,h=v.videoHeight;
  if(w&&v.readyState>1){/* partie visible dans le cadre, un peu élargie */
   const r=v.getBoundingClientRect(),q=cad.getBoundingClientRect(),k=Math.max(r.width/w,r.height/h)||1,sw=Math.min(w,q.width*1.12/k),sh=Math.min(h,q.height*1.2/k),W=Math.round(Math.min(1100,sw)),H=Math.max(40,Math.round(sh*W/sw));
   const g=gris(v,(w-sw)/2,(h-sh)/2,sw,sh,W,H,cv);n++;c=lire(g,W,H,n%3?[0,8,-8]:[90,20,-20],9);
   if(!c&&natif)try{const L=await natif.detect(cv);const x=L.map(y=>y.rawValue).find(y=>/^\d{13}$/.test(y)&&cle(y));if(x)c=x}catch(x){}
   /* livre précédent encore devant la caméra : ignoré tant qu'il n'a pas quitté l'image */
   if(sauf){if(c===sauf){vu=Date.now();c=null}else if(Date.now()-vu>2500)sauf=''}
   if(!vif)return;if(c&&c===der){gagne(c);if(!vif)return}if(c)der=c;else if(Date.now()-t0>12000)dit('lg',1)}
  min=setTimeout(tour,Math.max(60,Math.min(300,(Date.now()-d0)*.6)))}
 async function cam(){const moi=++demande;if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)return dit('no',1);dit('at',1);
  try{const f=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1080}}});if(!vif||moi!==demande){f.getTracks().forEach(x=>x.stop());return}
   flux=f;v.srcObject=f;try{await v.play()}catch(x){}t0=vu=Date.now();dit('vi',1);tour()}catch(x){if(vif&&moi===demande)dit(x&&(x.name==='NotAllowedError'||x.name==='SecurityError')?'re':'no',1)}}
 inp.onchange=()=>{const f=inp.files[0];inp.value='';if(!f)return;tenu=Date.now()+60000;dit('an');const u=URL.createObjectURL(f),im=new Image(),lib=()=>URL.revokeObjectURL(u);
  im.onerror=()=>{lib();tenu=Date.now()+6000;if(vif)dit('im')};im.onload=()=>setTimeout(()=>{let c=null;try{c=photo(im)}catch(x){}lib();if(!vif)return;tenu=Date.now()+6000;if(c)gagne(c);else{dit('ec');t0=Date.now()}},60);im.src=u};
 e.querySelector('button').onclick=fin;document.addEventListener('visibilitychange',vis);addEventListener('pagehide',fin);addEventListener('keydown',tch);ouv={fin};e.querySelector('button').focus();cam();return ouv}
window.SCAN={ouvrir,photo,lire,livre,cle};
})();
