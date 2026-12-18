/* Dessine un code QR (texte court, correction M, versions 1 à 10) sans bibliothèque extérieure. QR.svg(texte) → SVG */
(function(){
/* par version : [octets de correction par bloc, blocs courts, données par bloc court, blocs longs (une donnée de plus)] */
const B=[0,[10,1,16,0],[16,1,28,0],[26,1,44,0],[18,2,32,0],[24,2,43,0],[16,4,27,0],[18,4,31,0],[22,2,38,2],[22,3,36,2],[26,4,43,1]];
const P=[0,[],[6,18],[6,22],[6,26],[6,30],[6,34],[6,22,38],[6,24,42],[6,26,46],[6,28,50]];
const X=[],G=[];{let x=1;for(let i=0;i<255;i++){X[i]=x;G[x]=i;x<<=1;if(x&256)x^=285}for(let i=255;i<512;i++)X[i]=X[i-255]}
const mul=(a,b)=>a&&b?X[G[a]+G[b]]:0;
function corr(d,n){let g=[1];for(let i=0;i<n;i++){const r=Array(g.length+1).fill(0);g.forEach((c,k)=>{r[k]^=c;r[k+1]^=mul(c,X[i])});g=r}const r=d.concat(Array(n).fill(0));for(let i=0;i<d.length;i++){const c=r[i];if(c)g.forEach((q,k)=>{r[i+k]^=mul(q,c)})}return r.slice(d.length)}
const M=[(r,c)=>(r+c)%2,r=>r%2,(r,c)=>c%3,(r,c)=>(r+c)%3,(r,c)=>((r>>1)+(c/3|0))%2,(r,c)=>r*c%2+r*c%3,(r,c)=>(r*c%2+r*c%3)%2,(r,c)=>((r+c)%2+r*c%3)%2];
function faire(t){const o=[...new TextEncoder().encode(t)];let v=1;const cap=v=>B[v][1]*B[v][2]+B[v][3]*(B[v][2]+1);while(v<11&&cap(v)<o.length+(v>9?3:2))v++;if(v>10)throw new Error('texte trop long');
 const b=[],put=(x,n)=>{while(n--)b.push(x>>n&1)};put(4,4);put(o.length,v>9?16:8);o.forEach(x=>put(x,8));const N=cap(v);put(0,Math.min(4,N*8-b.length));while(b.length%8)b.push(0);const d=[];for(let i=0;i<b.length;i+=8)d.push(parseInt(b.slice(i,i+8).join(''),2));for(let k=0;d.length<N;k++)d.push(k%2?17:236);
 const[e,n1,l,n2]=B[v],bl=[];let p=0;for(let i=0;i<n1+n2;i++){const n=l+(i<n1?0:1);bl.push(d.slice(p,p+n));p+=n}const ec=bl.map(x=>corr(x,e)),S=[];for(let i=0;i<=l;i++)bl.forEach(x=>{if(i<x.length)S.push(x[i])});for(let i=0;i<e;i++)ec.forEach(x=>S.push(x[i]));
 const n=17+4*v,m=Array.from({length:n},()=>Array(n).fill(null)),set=(r,c,x)=>{if(r>=0&&c>=0&&r<n&&c<n)m[r][c]=x?1:0};
 const oeil=(r,c)=>{for(let i=-1;i<8;i++)for(let j=-1;j<8;j++)set(r+i,c+j,i>=0&&i<7&&j>=0&&j<7&&(i===0||i===6||j===0||j===6||(i>1&&i<5&&j>1&&j<5)))};oeil(0,0);oeil(0,n-7);oeil(n-7,0);
 P[v].forEach(r=>P[v].forEach(c=>{if(m[r][c]!==null)return;for(let i=-2;i<3;i++)for(let j=-2;j<3;j++)set(r+i,c+j,Math.max(Math.abs(i),Math.abs(j))!==1)}));
 for(let i=8;i<n-8;i++){if(m[6][i]===null)m[6][i]=i%2?0:1;if(m[i][6]===null)m[i][6]=i%2?0:1}
 const forme=(m,k)=>{let f=k<<10;/* niveau M = 00 */for(let i=14;i>9;i--)if(f>>i&1)f^=1335<<(i-10);f=((k<<10)|f)^21522;for(let i=0;i<15;i++){const x=f>>i&1;if(i<6)m[i][8]=x;else if(i<8)m[i+1][8]=x;else m[n-15+i][8]=x;if(i<8)m[8][n-1-i]=x;else if(i<9)m[8][7]=x;else m[8][14-i]=x}m[n-8][8]=1};
 forme(m,0);if(v>6){let f=v<<12;for(let i=17;i>11;i--)if(f>>i&1)f^=7973<<(i-12);f=(v<<12)|f;for(let i=0;i<18;i++){const x=f>>i&1,a=i/3|0,c=i%3+n-11;m[a][c]=x;m[c][a]=x}}
 const libre=m.map(r=>r.map(x=>x===null));let q=0,up=1;const T=S.flatMap(x=>[7,6,5,4,3,2,1,0].map(i=>x>>i&1));
 for(let c=n-1;c>0;c-=2){if(c===6)c--;for(let i=0;i<n;i++){const r=up?n-1-i:i;for(let j=0;j<2;j++)if(libre[r][c-j])m[r][c-j]=T[q++]||0}up=!up}
 let best=null,bp=1/0;for(let k=0;k<8;k++){const z=m.map((r,i)=>r.map((x,j)=>libre[i][j]&&!M[k](i,j)?x^1:x));forme(z,k);const s=note(z,n);if(s<bp){bp=s;best=z}}return best}
function note(m,n){let s=0,noir=0;for(let d=0;d<2;d++)for(let i=0;i<n;i++){let run=1,L='';for(let j=0;j<n;j++){const x=d?m[j][i]:m[i][j];L+=x;if(j){const y=d?m[j-1][i]:m[i][j-1];if(x===y){run++;if(run===5)s+=3;else if(run>5)s++}else run=1}if(!d)noir+=x}for(let j=0;j+11<=n;j++){const w=L.substr(j,11);if(w==='10111010000'||w==='00001011101')s+=40}}
 for(let i=1;i<n;i++)for(let j=1;j<n;j++)if(m[i][j]===m[i-1][j]&&m[i][j]===m[i][j-1]&&m[i][j]===m[i-1][j-1])s+=3;return s+Math.floor(Math.abs(noir*20/(n*n)-10))*10}
const svg=t=>{const m=faire(t),n=m.length;let p='';m.forEach((r,i)=>r.forEach((x,j)=>{if(x)p+='M'+(j+4)+' '+(i+4)+'h1v1h-1z'}));return'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+(n+8)+' '+(n+8)+'" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="'+p+'" fill="#000"/></svg>'};
window.QR={svg,faire};
})();
