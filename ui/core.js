/* ---------- scene helpers ---------- */
const K='#231f20',RED='#ed1f24',W=841.89,H=595.28;
const clean=s=>String(s??'').replace(/[\u2013\u2014]/g,'-').replace(/[\u2018\u2019]/g,"'").replace(/[\u201c\u201d]/g,'"').replace(/\r/g,'').replace(/[^\n\x20-\x7e\xa0-\xff]/g,'?');
const tw=(s,size,b)=>{s=clean(s);let w=0;for(const c of s)w+=(FW[b?'b':'r'][c.charCodeAt(0)-32]||556);return w*size/1000};
function wrap(s,size,b,max){const out=[];for(const para of clean(s).split('\n')){let l='';for(const w of para.split(' ')){const t=l?l+' '+w:w;if(l&&tw(t,size,b)>max){out.push(l);l=w}else l=t}out.push(l)}return out}
function xf(d,sx,sy,tx,ty){let n=0;return d.replace(/-?\d+(?:\.\d+)?/g,v=>{n++;return (n%2?v*sx+tx:v*sy+ty).toFixed(2)})}
class Page{constructor(name){this.name=name;this.o=[]}
 path(d,o={}){this.o.push({t:'p',d,...o});return this}
 rect(x,y,w,h,o={}){return this.path(`M${x} ${y}L${x+w} ${y}L${x+w} ${y+h}L${x} ${y+h}Z`,{stroke:K,w:1,...o})}
 text(x,y,s,size,o={}){s=clean(s).replace(/\n/g,' ');if(!s)return this;const w=tw(s,size,o.b);let X=x;if(o.a==='m')X-=w/2;if(o.a==='e')X-=w;this.o.push({t:'t',x:o.rot?x:X,y,s,size,b:!!o.b,c:o.c||K,rot:o.rot||0});return this}
 img(im,x,y,w,h){const k=Math.min(w/im.w,h/im.h),a=im.w*k,b=im.h*k;this.o.push({t:'i',im,x:x+(w-a)/2,y:y+(h-b)/2,w:a,h:b});return this}
 art(a,x,y,w,h){if(!a.parts)return this.img(a,x,y,w,h);const k=Math.min(w/a.w,h/a.h);sketch(this,a,x+(w-a.w*k)/2,y+(h-a.h*k)/2,k);return this}
 photo(im,x,y,w,h){if(im)return this.art(im,x,y,w,h);this.rect(x,y,w,h,{stroke:RED,w:.7,dash:'3 3'});return this.text(x+w/2,y+h/2+4,'Photo',11,{a:'m',c:RED})}
 arrow(x1,y1,x2,y2){const a=Math.atan2(y2-y1,x2-x1),c=Math.cos(a),s=Math.sin(a),bx=x2-8*c,by=y2-8*s;this.path(`M${x1.toFixed(2)} ${y1.toFixed(2)}L${bx.toFixed(2)} ${by.toFixed(2)}`,{stroke:K,w:1});return this.path(`M${x2.toFixed(2)} ${y2.toFixed(2)}L${(bx-4.5*s).toFixed(2)} ${(by+4.5*c).toFixed(2)}L${(bx+4.5*s).toFixed(2)} ${(by-4.5*c).toFixed(2)}Z`,{fill:K})}
}
/* ---------- header, measured from 28504 file ---------- */
function header(p,s,first,n){
 const lab=(x,y,l,v)=>{const a=tw(l+' ',11,1),room=(x>599?833:597)-x-a,w=tw(v,11);p.text(x,y,l+' ',11,{b:1});p.text(x+a,y,v,w>room?Math.max(4,11*room/w):11)};
 const st=[s.style,s.group].filter(Boolean).join(' '),w={fill:'#ffffff'};
 if(first){p.rect(8,8,92,81,w).rect(100,8,499,15,w).rect(100,23,499,18,w).rect(100,41,499,17,w).rect(100,58,499,31,w);
  [[8,15],[23,18],[41,17],[58,15],[73,16]].forEach(r=>p.rect(599,r[0],236,r[1],w));p.rect(8,89,827,14,{fill:'#030404'});
  lab(102.5,19.5,'Style no.',st);lab(102.5,35.5,'Fabric:',s.fabricLine);lab(102.5,53,'Designer:',s.designer);
  wrap('Description: '+s.desc,11,0,480).slice(0,2).forEach((l,i)=>i?p.text(102.5,81,l,11):lab(102.5,69.5,'Description:',l.slice(13)));
  lab(602,19.5,'Date:',s.date);lab(602,36,'Season:',s.season);lab(602,53,'Size range:',s.sizes);lab(602,69.5,'Sample size:',s.sample);lab(602,84.5,'Sample option:',s.sampleOpt);
 }else{p.rect(8,24,827,14,{fill:'#030404'}).rect(8,9,92,81,w).rect(100,9,735,15,w);lab(102.5,20.5,'Style no.',st)}
 const dy=first?0:.6;
 if(s.logo)p.art(s.logo,12,12+dy,84,73);
 const by=first?100:35;p.text(424,by,p.name,11,{a:'m',c:'#ffffff'});
 const pg=' Pg.';p.text(833,by,pg,11,{b:1,a:'e',c:'#ffffff'});p.text(833-tw(pg,11,1),by,String(n),11,{a:'e',c:'#ffffff'});
}

/* ---------- sketches ---------- */
function sketch(p,a,x,y,k,color){a.parts.forEach((q,i)=>{const d=xf(q.d,k,k,x,y),sw=q.sw?Math.max(.4,q.sw*k):0;let fill=q.fill;
 if(q.k==='s'||q.k==='v')fill=color?color(i)||color(-1)||'#ffffff':'#ffffff';if(q.k==='v'&&!color&&!a.asIs)fill='#ffffff';if(q.k==='r'){fill=color?color(i):null;if(!fill)return}
 p.path(d,{fill,...(q.stroke?{stroke:q.stroke,w:sw}:{}),...(q.dash?{dash:q.dash.split(' ').map(v=>(v*k).toFixed(2)).join(' ')}:{})})})}
function spans(a,x,y,k){const m={};for(const q of a.parts){const n=xf(q.d,k,k,x,y).match(/-?\d+\.\d+/g)||[];let lx,ly;for(let i=0;i+1<n.length;i+=2){const X=+n[i],Y=+n[i+1];if(lx!==undefined&&Math.hypot(X-lx,Y-ly)<400){const st=Math.max(1,Math.ceil(Math.hypot(X-lx,Y-ly)/4));for(let j=0;j<=st;j++)put(lx+(X-lx)*j/st,ly+(Y-ly)*j/st)}lx=X;ly=Y}}
 function put(X,Y){const r=Math.floor(Y/6);(m[r]??=[X,X]);m[r][0]=Math.min(m[r][0],X);m[r][1]=Math.max(m[r][1],X)}return m}
const fitBox=(a,x,y,w,h)=>{const k=Math.min(w/a.w,h/a.h);return{x:x+(w-a.w*k)/2,y,k}};
const cross=(a,b)=>{const o=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);return o(a[0],a[1],b[0])*o(a[0],a[1],b[1])<0&&o(b[0],b[1],a[0])*o(b[0],b[1],a[1])<0};
function mark(p,e,f,art,o){if(e.kind==='trim')return;const w=art.w*f.k*(e.size||25)/100,x=f.x+e.at.u*art.w*f.k,y=f.y+e.at.v*art.h*f.k,g=(o!=null&&e.opts[o]?.art)||e.img;
 if(g){const h=w*g.h/g.w;p.art(g,x-w/2,y-h/2,w,h);return}if(e.text){const z=10*w/Math.max(1,tw(e.text,10,1));p.text(x,y+z*.36,e.text,z,{b:1,a:'m',c:(o!=null&&e.opts[o]?.hex)||K})}}
/* ---------- the pack: only the structure is fixed ---------- */
const SIDES=['back','front'];
function build(s){const pages=[],items=s.items,els=s.elements.filter(e=>e.name),n=s.nopt||1,refs=items.flatMap(it=>it.refs.map(r=>({...r,item:it.name})));
 const base=items.length+n+Math.ceil(refs.length/2),elPage=e=>base+1+Math.floor(els.indexOf(e)/2);
 items.forEach((it,ii)=>{const p=new Page('SKETCH');pages.push(p);p.first=ii===0;const ty=ii===0?158:92,y0=ii===0?205:140,H0=580-y0;if(it.name)p.text(424,ty,it.name,ii===0?46:49,{b:1,a:'m'});
  const occ=[],texts=[],lines=[];SIDES.forEach((side,j)=>{const cx=j?610:232;p.text(cx,y0-14,side.toUpperCase(),19,{b:1,a:'m'});const a=it[side];if(!a){p.photo(null,cx-110,y0,220,300);occ.push({m:null,b:[cx-110,y0,cx+110,y0+300]});return}
   const f=fitBox(a,cx-160,y0,320,H0-20);sketch(p,a,f.x,f.y,f.k);els.forEach(e=>{if(e.item===ii&&e.at?.side===side)mark(p,e,f,a)});occ.push({m:spans(a,f.x,f.y,f.k)});
   it.notes.forEach(q=>{if(q.text&&q.at?.side===side)lines.push({t:q.text,a:[f.x+q.at.u*a.w*f.k,f.y+q.at.v*a.h*f.k]})});
   els.forEach(e=>{if(e.item===ii&&e.at?.side===side){const w=e.kind==='trim'?0:a.w*f.k*(e.size||25)/200,x=f.x+e.at.u*a.w*f.k;lines.push({t:e.name,pg:elPage(e),a:[x,f.y+e.at.v*a.h*f.k],w})}})});
  place(p,lines,occ,y0)});
 for(let o=0;o<n;o++){const p=new Page('TOTAL LOOK');pages.push(p);p.text(424,84,'Option '+(o+1),49,{b:1,a:'m'});const m=items.length,cols=m>2?2:1,rows=Math.ceil(m/cols);
  SIDES.forEach((side,j)=>{const cx=j?620:221;p.text(cx,113,side.toUpperCase(),24,{b:1,a:'m'});items.forEach((it,i)=>{const w=370/cols,h=(585-128)/rows-8,x=cx-185+(i%cols)*w,y=128+Math.floor(i/cols)*(h+8),a=it[side];if(!a)return void p.photo(null,x+w/2-50,y,100,h);
   const f=fitBox(a,x,y,w-6,h),hx=q=>s.fabrics[q]?.opts[o]?.hex||null;sketch(p,a,f.x,f.y,f.k,t=>t<0?hx(it.fab):hx(it.paint?.[side]?.[t]));els.forEach(e=>{if(e.item===i&&e.at?.side===side)mark(p,e,f,a,o)})})})}
 for(let i=0;i<refs.length;i+=2){const p=new Page('REFERENCE PICTURE'),r=refs.slice(i,i+2);pages.push(p);r.forEach((q,j)=>{const w=r.length>1?400:620,x=r.length>1?10+j*422:110,ls=wrap(q.text||'',15,0,w-20).slice(0,4);p.text(x+w/2+(x<100?45:0),76,q.item||'',30,{b:1,a:'m'});p.rect(x,98,w,486);p.art(q.img,x+10,106,w-20,470-ls.length*18);ls.forEach((l,z)=>p.text(x+w/2,576-(ls.length-1-z)*18,l,15,{a:'m'}))})}
 for(let i=0;i<els.length;i+=2){const pr=els.slice(i,i+2),p=new Page(pr.map(e=>e.name.toUpperCase()).join(' + '));pages.push(p);pr.forEach((e,j)=>detail(p,e,pr.length===1?110:j?432:10,pr.length===1?622:400,n))}
 fabrics(pages,s,n);pages.forEach((p,i)=>{const o=p.o;p.o=[];header(p,s,p.first,i+1);p.o.push(...o)});return pages}
/* callouts look for the nearest free spot around the garment */
function place(p,ls,occ,y0){const Z=14,LH=15.5,done=[],seg=[];const hit=(x,y,w,h)=>{if(x<10||x+w>833||y<y0-34||y+h>588)return true;for(const o of occ){if(o.b){if(x<o.b[2]&&x+w>o.b[0]&&y<o.b[3]&&y+h>o.b[1])return true;continue}for(let r=Math.floor((y-4)/6);r<=Math.floor((y+h+4)/6);r++){const s=o.m[r];if(s&&x<s[1]+10&&x+w>s[0]-10)return true}}for(const c of[232,610])if(x<c+42&&x+w>c-42&&y<y0-8&&y+h>y0-32)return true;return done.some(d=>x<d[0]+d[2]+8&&x+w+8>d[0]&&y<d[1]+d[3]+7&&y+h+7>d[1])};
 for(const c of ls.sort((a,b)=>a.a[1]-b.a[1])){let best=null;for(const mw of[150,110,78]){const t=wrap(c.t,Z,0,mw),w=Math.max(...t.map(l=>tw(l,Z,0)),c.pg?tw('See page 10',11,0):0),h=t.length*LH+(c.pg?11:0);
   for(let y=y0-30;y<586-h;y+=6)for(let x=10;x<833-w;x+=8){const left=x+w/2<c.a[0],ax=left?x+w+3:x-3,ay=y+LH/2,sx=c.a[0]+(left?-1:1)*(c.w||0),dx=Math.abs(sx-ax),dy=Math.abs(ay-c.a[1]);if(left?ax>sx:ax<sx)continue;let q=dx+dy*2.2+(mw<100?25:0);if(best&&q>=best.q)continue;if(hit(x,y,w,h))continue;const sg=[[sx,c.a[1]],[ax,ay]];if(seg.some(z=>cross(z,sg)))q+=220;if(done.some(d=>[[[d[0],d[1]],[d[0]+d[2],d[1]+d[3]]],[[d[0],d[1]+d[3]],[d[0]+d[2],d[1]]]].some(z=>cross(z,sg))))q+=300;if(!best||q<best.q)best={q,x,y,w,h,t,sg,left}}}
  if(!best)continue;const b=best;done.push([b.x,b.y,b.w,b.h]);seg.push(b.sg);b.t.forEach((l,i)=>p.text(b.x,b.y+12+i*LH,l,Z));if(c.pg)p.text(b.x,b.y+10+b.t.length*LH,'See page '+c.pg,11,{c:RED});const ex=b.left?b.x+tw(b.t[0],Z,0)+3:b.x-3;p.arrow(b.sg[0][0],b.sg[0][1],ex,b.sg[1][1])}}
function detail(p,e,x,w,n){p.text(x+w/2+(x<100?45:0),76,e.name,30,{b:1,a:'m'});const y=98,h=486;p.rect(x,y,w,h);let yy=y+22;
 wrap(e.note||'',15,0,w-28).slice(0,4).forEach(l=>{p.text(x+w/2,yy,l,15,{a:'m'});yy+=17});
 yy=Math.max(yy,y+40);const ah=150,aw=w-110;
 if(e.img)p.art(e.img,x+70,yy,aw,ah);else if(e.text){const z=Math.min(60,10*aw/tw(e.text,10,1));p.text(x+70+aw/2,yy+ah/2+z*.35,e.text,z,{b:1,a:'m'})}else p.photo(null,x+70,yy,aw,ah);
 const cy=yy+ah/2;if(e.h){p.arrow(x+52,cy,x+52,yy+4);p.arrow(x+52,cy,x+52,yy+ah-4);p.text(x+44,cy+tw(e.h+' cm',15,0)/2,e.h+' cm',15,{c:RED,rot:90})}
 if(e.w){const by=yy+ah+14,m=x+70+aw/2;p.arrow(m,by,x+72,by);p.arrow(m,by,x+68+aw,by);p.text(m,by+18,e.w+' cm',15,{c:RED,a:'m'})}
 yy+=ah+62;p.text(x+w/2,yy,'Colors:',24,{b:1,a:'m'});yy+=10;const cw=(w-20)/n;
 for(let o=0;o<n;o++){const c=e.opts[o]||{},cx=x+10+cw*o,m=cx+cw/2;p.text(m,yy+16,'Option '+(o+1)+':',15,{b:1,a:'m'});let q=yy+24;
  if(c.art){p.art(c.art,cx+8,q,cw-16,52);q+=58}if(c.photo){p.img(c.photo,cx+8,q,cw-16,100);q+=106}else if(c.hex){p.rect(m-45,q,90,48,{fill:c.hex,w:.7});q+=52}else{p.photo(null,m-45,q,90,48);q+=52}
  wrap(c.name||'',12,0,cw-8).slice(0,4).forEach((l,i)=>p.text(m,q+12+i*14,l,12,{a:'m'}))}}
function fabrics(pages,s,n){const fs=s.fabrics.filter(f=>f.name);let i=0;do{const pr=fs.slice(i,i+2),p=new Page('FABRIC');pages.push(p);
  pr.forEach((f,j)=>{const one=pr.length===1,x=one?140:j?432:10,w=one?562:400;const ls=wrap(f.title||f.name,24,1,w-(x<100?95:10)).slice(0,2);ls.forEach((l,q)=>p.text(x+w/2+(x<100?45:0),(ls.length>1?62:80)+q*24,l,24,{b:1,a:'m'}));
   p.rect(x,98,w,430);p.photo(f.card,x+14,108,w-28,150);const cw=(w-20)/n;
   for(let o=0;o<n;o++){const c=f.opts[o]||{},cx=x+10+cw*o,m=cx+cw/2;p.text(m,280,'option '+(o+1),17,{b:1,a:'m'});p.text(m,298,'Color no. '+(c.no||'___'),16,{a:'m',c:c.no?K:RED});
    if(f.weight)p.text(m,315,f.weight+' G',16,{a:'m'});if(c.photo)p.img(c.photo,cx+6,324,cw-12,194);else if(c.hex)p.rect(cx+10,326,cw-20,188,{fill:c.hex,w:.7});else p.photo(null,cx+10,326,cw-20,188)}});
  if(i+2>=fs.length)p.text(421,566,'Stitching color: '+(s.stitch||'___'),32,{b:1,a:'m'});i+=2}while(i<fs.length)}
/* ---------- outputs ---------- */
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function toSVG(p){return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="#fff"/>`+p.o.map(o=>o.t==='p'?`<path d="${esc(o.d)}" fill-rule="evenodd" fill="${esc(o.fill||'none')}"${o.stroke?` stroke="${esc(o.stroke)}" stroke-width="${o.w||1}"${o.dash?` stroke-dasharray="${esc(o.dash)}"`:''}`:''}/>`:o.t==='t'?`<text x="${o.x.toFixed(2)}" y="${o.y.toFixed(2)}" font-family="Arial,Liberation Sans,sans-serif" font-size="${o.size.toFixed(2)}"${o.b?' font-weight="700"':''} fill="${esc(o.c)}"${o.rot?` transform="rotate(-${o.rot} ${o.x} ${o.y})"`:''} xml:space="preserve">${esc(o.s)}</text>`:`<image href="${esc(o.im.src)}" x="${o.x}" y="${o.y}" width="${o.w}" height="${o.h}"/>`).join('')+'</svg>'}
const lat=s=>{const u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i)&255;return u};
const rgb=h=>[1,3,5].map(i=>(parseInt(h.substr(i,2),16)/255).toFixed(3)).join(' ');
function toPDF(pages,title){const objs=[],add=b=>{objs.push(b);return objs.length};const cat=add(null),tree=add(null),imgs=new Map();
 const font=(k,name,fl)=>{const d=add(`<</Type/FontDescriptor/FontName/${name}/Flags 32/FontBBox[-665 -325 2000 1040]/ItalicAngle 0/Ascent 905/Descent -212/CapHeight 716/StemV ${k==='b'?138:80}>>`);return add(`<</Type/Font/Subtype/TrueType/BaseFont/${name}/Encoding/WinAnsiEncoding/FirstChar 32/LastChar 255/Widths[${FW[k].join(' ')}]/FontDescriptor ${d} 0 R>>`)};
 const f1=font('r','ArialMT'),f2=font('b','Arial-BoldMT'),kids=[];
 for(const p of pages){const xo={};let c='1 0 0 -1 0 '+H+' cm\n1 j\n';
  for(const o of p.o){if(o.t==='p'){let d='';o.d.replace(/([MLCZ])([^MLCZ]*)/g,(_,q,a)=>{const n=a.trim();if(q==='C'){const v=n.split(/\s+/);for(let i=0;i<v.length;i+=6)d+=v.slice(i,i+6).join(' ')+' c '}else d+=q==='Z'?'h ':n+(q==='M'?' m ':' l ')});
    if(o.fill)c+=rgb(o.fill)+' rg ';if(o.stroke)c+=rgb(o.stroke)+` RG ${(+o.w||1).toFixed(2)} w [${o.dash||''}] 0 d `;c+=d+(o.fill&&o.stroke?'B*':o.fill?'f*':'S')+'\n'}
   else if(o.t==='t'){const m=o.rot?`0 -1 -1 0`:`1 0 0 -1`;c+=`BT ${rgb(o.c)} rg /${o.b?'F2':'F1'} ${o.size.toFixed(2)} Tf ${m} ${o.x.toFixed(2)} ${o.y.toFixed(2)} Tm (${o.s.replace(/([\\()])/g,'\\$1')}) Tj ET\n`}
   else{let id=imgs.get(o.im);if(!id){const b=lat(atob((o.im.jpg||o.im.src).split(',')[1]));let sm=0;if(o.im.a){const q=lat(atob(o.im.a));sm=add([`<</Type/XObject/Subtype/Image/Width ${o.im.aw}/Height ${o.im.ah}/ColorSpace/DeviceGray/BitsPerComponent 8/Length ${q.length}>>`,q])}id=add([`<</Type/XObject/Subtype/Image/Width ${o.im.w}/Height ${o.im.h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode${sm?`/SMask ${sm} 0 R`:''}/Length ${b.length}>>`,b]);imgs.set(o.im,id)}xo['I'+id]=id;c+=`q ${o.w.toFixed(2)} 0 0 ${(-o.h).toFixed(2)} ${o.x.toFixed(2)} ${(o.y+o.h).toFixed(2)} cm /I${id} Do Q\n`}}
  const b=lat(c),s=add([`<</Length ${b.length}>>`,b]);kids.push(add(`<</Type/Page/Parent ${tree} 0 R/MediaBox[0 0 ${W} ${H}]/Contents ${s} 0 R/Resources<</Font<</F1 ${f1} 0 R/F2 ${f2} 0 R>>/XObject<<${Object.entries(xo).map(([k,v])=>`/${k} ${v} 0 R`).join('')}>>>>>>`))}
 const info=add(`<</Title(${clean(title).replace(/([\\()])/g,'\\$1')})>>`);objs[cat-1]=`<</Type/Catalog/Pages ${tree} 0 R>>`;objs[tree-1]=`<</Type/Pages/Count ${kids.length}/Kids[${kids.map(k=>k+' 0 R').join(' ')}]>>`;
 const out=[];let len=0;const w=x=>{const u=typeof x==='string'?lat(x):x;out.push(u);len+=u.length};w('%PDF-1.5\n%\xe2\xe3\xcf\xd3\n');const off=[];
 objs.forEach((o,i)=>{off.push(len);w(`${i+1} 0 obj\n`);if(Array.isArray(o)){w(o[0]+'\nstream\n');w(o[1]);w('\nendstream')}else w(o);w('\nendobj\n')});
 const x=len;w(`xref\n0 ${objs.length+1}\n0000000000 65535 f \n`+off.map(v=>String(v).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<</Size ${objs.length+1}/Root ${cat} 0 R/Info ${info} 0 R>>\nstartxref\n${x}\n%%EOF`);
 const r=new Uint8Array(len);let q=0;for(const u of out){r.set(u,q);q+=u.length}return r}

/* ---------- checks ---------- */
function check(s){const e=[],w=[],sizes=s.sizes.split(',').map(x=>x.trim()).filter(Boolean),n=s.nopt||0,HE={back:'גב',front:'חזית'};
 if(!s.logo)w.push('לא הועלה לוגו');[['style','מספר סגנון'],['date','תאריך'],['season','עונה'],['designer','שם מעצבת'],['desc','תיאור'],['fabricLine','שורת בד לכותרת'],['stitch','צבע חוט תפירה']].forEach(([k,t])=>{if(!s[k])(k==='style'?e:w).push('חסר '+t)});
 if(!sizes.length)e.push('חסר טווח מידות');if(!s.sample)e.push('חסרה מידת דוגמה');else if(sizes.length&&!sizes.includes(s.sample))e.push(`מידת הדוגמה ${s.sample} לא נמצאת בטווח המידות`);if(!n)e.push('לא נבחר מספר אופציות');if(!s.sampleOpt)w.push('לא נבחרה אופציה לדוגמה');
 s.items.forEach((it,i)=>{const t=it.name||'פריט '+(i+1);if(!it.name)w.push(`חסר שם לפריט ${i+1}`);SIDES.forEach(d=>{if(!it[d])w.push(`בפריט ${t} חסרה תמונת ${HE[d]}`)});it.notes.forEach(q=>{if(q.text&&!q.at)w.push(`בפריט ${t} ההערה "${q.text}" לא סומנה על השרטוט`)});if(s.fabrics[it.fab]==null)w.push(`בפריט ${t} לא נבחר בד`)});
 s.fabrics.forEach((f,j)=>{const t=f.name||'בד '+(j+1);if(!f.name)w.push(`חסר שם לבד ${j+1}`);if(!f.card)w.push(`ב-${t} חסר צילום כרטיס ספק`);for(let o=0;o<n;o++){if(!f.opts[o]?.no)w.push(`ב-${t} חסר מספר צבע לאופציה ${o+1}`);if(!f.opts[o]?.hex)w.push(`ב-${t} חסר צילום או גוון לאופציה ${o+1}`)}});
 s.elements.forEach((x,i)=>{const t=x.name||'אלמנט '+(i+1);if(!x.name)w.push(`לאלמנט ${i+1} אין שם, ולכן לא ייכנס לתיק`);if(!x.at)w.push(`${t} לא סומן על השרטוט`);if(x.kind!=='trim'&&!(x.w||x.h))w.push(`ל-${t} חסרה מידה בס"מ`);if(!x.img&&!x.text)w.push(`ל-${t} אין גרפיקה או תמונה`);for(let o=0;o<n;o++)if(!x.opts[o]?.name&&!x.opts[o]?.photo)w.push(`ל-${t} חסר צבע לאופציה ${o+1}`)});
 const heb=[];(function f(v,k){if(typeof v==='string'){if(!['src','jpg','a','d','q','by'].includes(k)&&/[\u0590-\u05ff]/.test(v))heb.push(v)}else if(v&&typeof v==='object')Object.entries(v).forEach(([a,b])=>{if(!['tr','ask','srcs','runs','logo'].includes(a))f(b,a)})})(s);
 if(heb.length)e.push('יש טקסט בעברית שעוד לא תורגם: '+heb.slice(0,3).join(', '));return{e,w}}
