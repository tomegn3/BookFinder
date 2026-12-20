/* Fabrique un PDF simple (A4, Helvetica) sur l'appareil, sans bibliothèque extérieure.
   BPDF.fait(blocs,pied) → Uint8Array. blocs : [{t:'h1'|'h2'|'h3'|'p'|'li'|'mu'|'nt', x:'texte'}]
   Seul l'alphabet latin est disponible (police intégrée aux lecteurs PDF) : un autre caractère devient « ? ». */
(function(){
const W=[278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
const SP={'€':[128,556],'‚':[130,222],'„':[132,333],'…':[133,1000],'‰':[137,1000],'Š':[138,667],'‹':[139,333],'Œ':[140,1000],'Ž':[142,611],'‘':[145,222],'’':[146,222],'“':[147,333],'”':[148,333],'•':[149,350],'–':[150,556],'—':[151,1000],'™':[153,1000],'š':[154,500],'›':[155,333],'œ':[156,944],'ž':[158,500],'Ÿ':[159,667],'«':[171,556],'»':[187,556],'°':[176,400],'ß':[223,611],'æ':[230,889],'Æ':[198,1000],'ø':[248,611],'Ø':[216,778],'×':[215,584],'¿':[191,611],'¡':[161,333],'§':[167,556],'©':[169,737],'®':[174,737],'·':[183,278],'½':[189,834]};
function code(c){const u=c.codePointAt(0);if(u>=32&&u<127)return[u,W[u-32]];if(SP[c])return SP[c];if(/\s/.test(c))return[32,278];
 const b=c.normalize('NFD')[0];if(u>160&&u<256)return[u,b!==c&&b.charCodeAt(0)<127?W[b.charCodeAt(0)-32]:556];if(b!==c)return code(b);if(c==='‐'||c==='‑')return[45,333];return[63,556]}
const largeur=(s,z,g)=>[...s].reduce((a,c)=>a+code(c)[1],0)*z/1000*(g?1.06:1);
const lit=s=>'('+[...s].map(c=>{const b=code(c)[0];return b===40||b===41||b===92?'\\'+String.fromCharCode(b):b<127?String.fromCharCode(b):'\\'+b.toString(8)}).join('')+')';
const ST={h1:[20,1,0,1.3,0],h2:[14,1,0,1.4,14],h3:[11.5,1,0,1.4,8],p:[10.5,0,0,1.45,4],li:[10.5,0,14,1.4,1],mu:[9,0,0,1.4,2,.4],nt:[9,0,26,1.35,0,.35]};
const PW=595.28,PH=841.89,G=50,BAS=60;
function coupe(x,z,g,lg){const R=[];String(x).split('\n').forEach(l=>{let cur='';l.split(/ +/).forEach(m=>{while(largeur(m,z,g)>lg){let k=m.length;while(k>1&&largeur(m.slice(0,k),z,g)>lg)k--;if(cur){R.push(cur);cur=''}R.push(m.slice(0,k));m=m.slice(k)}const t=cur?cur+' '+m:m;if(largeur(t,z,g)>lg&&cur){R.push(cur);cur=m}else cur=t});R.push(cur)});return R}
function fait(blocs,pied){const P=[];let p=null,y=0;const page=()=>{p=[];P.push(p);y=PH-G};page();
 blocs.forEach((b,k)=>{const s=ST[b.t]||ST.p,[z,g,ind,lh,av,gr]=s,L=coupe(b.x||'',z,g,PW-2*G-ind),h=z*lh;if(y<PH-G)y-=av;
  const suite=/^h/.test(b.t)?2:1;if(y-h*Math.min(L.length+suite-1,3)<BAS)page();
  L.forEach(l=>{if(y-h<BAS)page();y-=h;p.push('BT /F'+(g?2:1)+' '+z+' Tf '+(gr||0)+' g '+(G+ind).toFixed(1)+' '+y.toFixed(1)+' Td '+lit(l)+' Tj ET')})});
 const n=P.length,O=[];const obj=s=>{O.push(s);return O.length};
 obj('<< /Type /Catalog /Pages 2 0 R >>');obj('');obj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');obj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
 const K=P.map((c,i)=>{const t=(pied||'')+' · '+(i+1)+' / '+n,f='BT /F1 8 Tf 0.45 g '+((PW-largeur(t,8))/2).toFixed(1)+' 32 Td '+lit(t)+' Tj ET',x=c.concat(f).join('\n'),s=obj('<< /Length '+x.length+' >>\nstream\n'+x+'\nendstream');return obj('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+PW+' '+PH+'] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents '+s+' 0 R >>')});
 O[1]='<< /Type /Pages /Kids ['+K.map(k=>k+' 0 R').join(' ')+'] /Count '+n+' >>';const info=obj('<< /Producer (Bookfinder) >>');
 let out='%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n';const off=[];O.forEach((o,i)=>{off.push(out.length);out+=(i+1)+' 0 obj\n'+o+'\nendobj\n'});const x=out.length;
 out+='xref\n0 '+(O.length+1)+'\n0000000000 65535 f \n'+off.map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+(O.length+1)+' /Root 1 0 R /Info '+info+' 0 R >>\nstartxref\n'+x+'\n%%EOF\n';
 const u=new Uint8Array(out.length);for(let i=0;i<out.length;i++)u[i]=out.charCodeAt(i)&255;return u}
window.BPDF={fait,code,largeur};
})();
