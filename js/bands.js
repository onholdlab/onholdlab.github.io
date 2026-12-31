/* 首頁清單：主推作品自己那一條裡的動態畫面（onholdlab 本人 2026-12-27 定的）。
   1 字可以蓋在圖上（本人 15:56：「字可以盖过去」）：鵝的火照原本的長度噴過去，不繞開字，也不照字的框把圖調淡、墊底色
     被火蓋到的字換成淺色（落在亮的翅膀上就用深色），火離開就變回來；字後面的火只微調亮度，讓字讀得到
   2 鵝的身體和戒指本身站在「說明文字」和「標籤」中間；穿過字的是火、翅膀、窗光和影子
   3 戒指的窗光、影子、轉動時掃過的反光整片鋪在所有字的下面，沒有被切掉的邊
   4 捲到才載入、才動，看不到就停；系統開「減少動態」就只給一張靜止的
   5 點擊、滑過變紅、鍵盤操作都照舊：畫面不接手指
   用哪幾款寫在 index.html 的 BANDS：[種類,名字]，素材在 assets/bands/
     sheet：<名字>.webp（作品本身，一格一格排成一張）＋.json（位置、順序，和鋪在字下面的那一層光 light）
     cells：<名字>.json，每一格一個字、一個顏色 */
(()=>{'use strict';
const GAP=8,H=72,MONO='ui-monospace,Menlo,"Roboto Mono","DejaVu Sans Mono",Consolas,monospace';
const still=matchMedia('(prefers-reduced-motion:reduce)'),me=document.currentScript.src,
 file=n=>new URL('../assets/bands/'+n+new URL(me).search,me); // 素材帶著和這支程式同一個版號，瀏覽器不會拿舊程式配新圖
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,noise=(x,y)=>{const n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n)};
const lum=v=>{const f=v.map(a=>(a/=255)<=.04045?a/12.92:((a+.055)/1.055)**2.4);return .2126*f[0]+.7152*f[1]+.0722*f[2]},css=v=>`rgb(${v.map(a=>a|0)})`,mix=(a,b,k)=>a.map((x,i)=>x+(b[i]-x)*k);
/* 把顏色壓到不超過、或提到不低於某個亮度，上面的字才讀得清楚 */
const cap=(v,m)=>{let k=1;while(lum(v.map(a=>a*k))>m)k-=.02;return v.map(a=>a*k)},lift=(v,m)=>{let k=0;while(lum(mix(v,[255,255,255],k))<m)k+=.02;return mix(v,[255,255,255],k)};
const pic=u=>fetch(u).then(r=>r.blob()).then(b=>createImageBitmap(b)).catch(()=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=u})),json=n=>fetch(file(n)).then(r=>r.json());
/* place(z) 決定畫面放哪裡：z={l,r 空位左右, row 這一條, view 螢幕寬, up 上面空多少, text 每一行字, s 解析度}，回傳 [左,上,寬,高]（跟這一條的左上角比） */
const load={
 async sheet(name){const m=await json(name+'.json'),[ring,light]=await Promise.all([pic(file(name+'.webp')),pic('data:image/webp;base64,'+m.light)]);
  return()=>{let k=1;return{fps:m.fps,seq:m.seq,still:m.still,
   place({l,r,row,view}){const z=r-l;k=clamp(z/m.ring.w,.6);const c=r-clamp(z/2,m.ring.w*k/2,64)-row.left,x=c-(m.ring.x+m.ring.w/2)*k;return[x,(row.height-H)/2+(H-m.ring.h*k)/2-m.ring.y*k,Math.min(m.cssW*k,view-row.left-x),m.cssH*k]},
   draw(x,f,s){x.imageSmoothingQuality='high';const c=f%m.cols,q=f/m.cols|0,a=k*s;x.drawImage(light,c*m.lw,q*m.lh,m.lw,m.lh,0,0,m.cssW*a,m.cssH*a);x.drawImage(ring,c*m.w,q*m.h,m.w,m.h,m.ring.x*a,m.ring.y*a,m.ring.w*a,m.ring.h*a)}}}},
 async cells(name){const D=await json(name+'.json'),bin=Uint8Array.from(atob(D.z),c=>c.charCodeAt(0));
  const raw=new Uint8Array(await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()),{w,h}=D,N=w*h;
  const rgb=D.pal.map(c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16))),ink=rgb.map(v=>v.map(a=>Math.min(255,a*1.2))),bg=rgb.map(v=>{const k=.12+.5*Math.pow(Math.max(...v)/255,2.4);return v.map(a=>Math.max(4,a*k))});
  /* 一格看起來多亮：底和上面那個小字合起來算。字後面的格子：小字的對比降一點、亮度避開讀不清楚的那一段；離字越遠越接近原樣，看不出界線 */
  const see=bg.map((v,i)=>mix(v,ink[i],.36)),LB=see.map(lum),STEP=4,tone=(m,hi,lo)=>{const B=bg.map((v,i)=>m>0?lift(see[i],hi):cap(v,lo)),I=B.map((v,i)=>m>0?lift(mix(v,ink[i],.6),hi):cap(mix(v,ink[i],.8),lo+.009));
   return Array.from({length:STEP+1},(_,k)=>({b:bg.map((v,i)=>css(mix(v,B[i],k/STEP))),i:ink.map((v,i)=>css(mix(v,I[i],k/STEP)))}))},/* 標籤很短、又常落在不亮不暗的翅膀上：只微調，才不會壓出一塊方形 */ LIGHT=[tone(1,.24,.165),tone(1,.212,.185)],DARK=[tone(-1,.24,.165),tone(-1,.212,.185)],CLS=LB.map(v=>v>.2?1:-1);
  return()=>{let a=4,b=6,on=null,line=null,near=null,tag=null,lines=[],i0=0,i1=w,j0=0,sr=1;return{fps:D.fps,n:D.n,still:D.still,flip:true,
   place({l,r,row,view,up,text,above,s}){const z=r-l;sr=s;a=Math.max(3,Math.round(4*s));b=Math.round(H/12*.945*s);const cw=a/s,ch=b/s,c=r-clamp(z*.5,0,110),L=c-D.mid*cw,foot=row.bottom-(row.height-H)/2-H*.011;
    /* 流光往左右散到哪裡：手機一路到螢幕邊；寬的畫面在這一條外面一點的地方，一格一格散完 */
    const wide=row.left>40,xl=wide?row.left-34:0,xr=view-row.right>40?row.right+34:view;
    i0=Math.max(0,wide?Math.ceil((xl-L)/cw):Math.floor((xl-L)/cw));i1=Math.min(w,xr<view?Math.floor((xr-L)/cw):Math.ceil((xr-L)/cw));
    const rows=Math.min(h,Math.floor((H+clamp(up,0,90))/ch));j0=h-rows;on=new Uint8Array(N);line=new Int16Array(N).fill(-1);near=new Uint8Array(N);tag=new Uint8Array(N);lines=text.map(t=>({one:t.width<58,vote:t.width<58,th:t.width<30?.6:t.width<58?.45:.45,x0:w,x1:0,m:new Int8Array(w)}));
    const X0=L,Y0=foot-h*ch;
    for(let i=0;i<N;i++){const X=i%w,Y=i/w|0;if(X<i0||X>=i1||Y<j0)continue;
     const p=Math.min(wide&&i0?(X-i0+1)/10:1,xr<view&&i1<w?(i1-X)/10:1,rows<h?(Y-j0+1)/4:1),x0=X0+X*cw,y0=Y0+Y*ch;
     /* 上一條的字（或標題）不蓋：靠近就一格一格散掉 */
     let q=1;for(const t of above){const d=Math.hypot(Math.max(t.left-x0-cw,x0-t.right,0)/cw,Math.max(t.top-y0-ch,y0-t.bottom,0)/ch);q=Math.min(q,d<1?0:d/5)}
     on[i]=noise(X,Y)<Math.min(p,q)?1:0;let k=0;text.forEach((t,n)=>{const dx=Math.max(t.left-1-x0-cw,x0-t.right-1,0)/cw,dy=Math.max(t.top+2-y0-ch,y0-t.bottom+2,0)/ch,d=Math.hypot(dx,dy*1.3);if(!d&&line[i]<0){line[i]=n;const q=lines[n];q.x0=Math.min(q.x0,X);q.x1=Math.max(q.x1,X)}if(1-d/6>k){k=1-d/6;tag[i]=lines[n].one?1:0}});near[i]=line[i]>=0?STEP:clamp(Math.round(k*STEP+noise(Y,X)-.5),0,STEP)}
    this.ox=X0+i0*cw-row.left;this.oy=Y0+j0*ch-row.top;return[this.ox,this.oy,Math.min((i1-i0)*cw,view-row.left-this.ox),rows*ch]},
   draw(x,f){const o=f*N*2,A=[],B=[],cw=a/sr,ch=b/sr,see_=i=>raw[o+i]&&on[i];x.textAlign='center';x.font=`700 ${Math.round(b*1.02)}px ${MONO}`;
    /* 每一行字看它後面那一段火有多亮，決定用淺字還是深字；標籤和編號整個一起換 */
    lines.forEach((q,n)=>{if(q.x1<q.x0)return;const S=new Float32Array(w+1),C=new Float32Array(w+1);for(let X=q.x0;X<=q.x1;X++){let s=0,c=0;for(let Y=j0;Y<h;Y++){const i=Y*w+X;if(line[i]===n&&see_(i)){s+=q.vote?(CLS[raw[o+N+i]]>0?1:0):LB[raw[o+N+i]];c++}}S[X+1]=S[X]+s;C[X+1]=C[X]+c}
     for(let X=q.x0;X<=q.x1;X++){const l=q.one?q.x0:Math.max(q.x0,X-9),r=q.one?q.x1:Math.min(q.x1,X+9),c=C[r+1]-C[l];q.m[X]=!c?0:(S[r+1]-S[l])/c>q.th+(q.m[X]>0?-1:q.m[X]<0?1:0)*(q.vote?.1:.03)?1:-1}});
    for(let Y=j0;Y<h;Y++){let run=null;for(let X=i0;X<i1;X++){const i=Y*w+X,g=raw[o+i];if(!g||!on[i]){run=null;continue}let c=raw[o+N+i],n=line[i],m=n<0?0:lines[n].m[X];
      if(m&&CLS[c]!==m){ /* 亮度跟這一段相反的格子：借旁邊同一段的顏色 */ let best=99,k=c;for(let q=-2;q<3;q++)for(let p=-4;p<5;p++){const u=X+p,v=Y+q;if(u<i0||u>=i1||v<j0||v>=h)continue;const j=v*w+u,e=p*p+q*q*2;if(e<best&&see_(j)&&CLS[raw[o+N+j]]===m){best=e;k=raw[o+N+j]}}c=k}
      const px=(X-i0)*a,py=(Y-j0)*b,T=((m||CLS[c])>0?LIGHT:DARK)[tag[i]][near[i]];x.fillStyle=T.b[c];x.fillRect(px,py,a,b);if(g>1){x.fillStyle=T.i[c];x.fillText(String.fromCharCode(31+g),px+a/2,py+b*.8)}
      if(m){if(run&&run.m===m&&run.e===X)run.e=X+1;else{run={m,y:Y,s:X,e:X+1};(m>0?B:A).push(run)}}else run=null}}
    /* 字要換色的範圍：就是火燒到的那幾格 */
    const P=R=>R.length?`path("${R.map(q=>{const u=(this.ox+(q.s-i0)*cw).toFixed(1),v=(this.oy+(q.y-j0)*ch-.2).toFixed(1);return`M${u} ${v}h${((q.e-q.s)*cw).toFixed(1)}v${(ch+.4).toFixed(1)}H${u}z`}).join('')}")`:'inset(50%)';
    return[P(A),P(B)]}}}}};
const rects=el=>{const o=[],g=document.createRange(),w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);while(w.nextNode()){if(w.currentNode.parentElement.closest('.band-ink'))continue;g.selectNodeContents(w.currentNode);for(const r of g.getClientRects())if(r.width>1)o.push(r)}return o};
const bands=new Set(),cache={};
function band(a,kind,name){const cv=document.createElement('canvas'),x=cv.getContext('2d');cv.className='band';cv.setAttribute('aria-hidden','true');const kids=[...a.children];a.prepend(cv);a.classList.add('has-band','band-'+kind);
 let art=null,cur=-1,t0=0,on=false,dead=false,ok=false,ink=null;
 /* 同一行字再疊兩份（淺色、深色），平常看不見，只露出被火燒到的地方 */
 const copies=()=>['l','d'].map(k=>{const e=document.createElement('span');e.className='band-ink band-ink-'+k;e.setAttribute('aria-hidden','true');for(const n of kids)e.append(n.cloneNode(true));e.style.clipPath='inset(50%)';a.append(e);return e});
 const lay=()=>{if(!art||dead)return;const R=a.getBoundingClientRect();if(!R.width)return;const s=Math.min(3,window.devicePixelRatio||1),text=rects(a);
  const li=a.closest('li'),prev=li&&li.previousElementSibling,above=prev?rects(prev):[...document.querySelectorAll('.news-h')].flatMap(rects),top=document.querySelector('.news-h'),up=prev?R.top-Math.max(...above.map(r=>r.bottom)):top?R.top-top.getBoundingClientRect().top+8:0;
  const end=Math.max(...rects(a.querySelector('.t')).map(r=>r.right)),tag=Math.min(...rects(a.querySelector('.tys')).map(r=>r.left));
  if(art.flip&&!ink)ink=copies();
  const p=art.place({l:end+GAP,r:tag-GAP,row:R,view:document.documentElement.clientWidth,up:up+(R.height-H)/2,text,above,s});art.s=s;
  cv.width=Math.round(p[2]*s);cv.height=Math.round(p[3]*s);cv.style.width=cv.width/s+'px';cv.style.height=cv.height/s+'px';cv.style.left=p[0]+'px';cv.style.top=p[1]+'px';
  ok=true;cur=-1;paint(performance.now())};
 const frame=t=>{if(still.matches)return art.still;const f=(t-t0)/1000*art.fps|0;return art.seq?art.seq[f%art.seq.length]:f%art.n};
 const paint=t=>{if(!ok)return;const f=frame(t);if(f===cur||f===undefined)return;cur=f;x.clearRect(0,0,cv.width,cv.height);const c=art.draw(x,f,art.s);if(ink&&c)ink.forEach((e,i)=>{if(e.p!==c[i])e.style.clipPath=e.p=c[i]})};
 const ro=new ResizeObserver(lay);ro.observe(a);
 const io=new IntersectionObserver(e=>{const v=e[e.length-1].isIntersecting;if(v&&!art){(cache[kind+name]=cache[kind+name]||load[kind](name)).then(make=>{if(dead)return;art=make();t0=performance.now();lay();on=true;kick()}).catch(()=>{delete cache[kind+name]});return}if(v&&!on){t0=performance.now();cur=-1}on=v;kick()},{threshold:.5});io.observe(a);
 const it={paint:t=>on&&paint(t),get live(){return on&&art&&!still.matches},lay,end(){dead=true;ro.disconnect();io.disconnect();cv.remove();ink&&ink.forEach(e=>e.remove());bands.delete(it)}};bands.add(it)}
let raf=0;const loop=t=>{raf=0;let go=false;for(const b of bands){b.paint(t);go=go||b.live}if(go&&!document.hidden)raf=requestAnimationFrame(loop)},kick=()=>{if(!raf)raf=requestAnimationFrame(loop)};
const again=()=>{for(const b of bands)b.lay();kick()};
document.addEventListener('visibilitychange',kick);still.addEventListener&&still.addEventListener('change',again);
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(again);
/* 清單重畫（換語言、works.json 回來）之後叫一次 */
window.OhlBands=(root,list)=>{for(const b of[...bands])b.end();for(const a of root.querySelectorAll('a[href]')){const k=Object.keys(list).find(k=>a.getAttribute('href').endsWith(k));if(k)band(a,...list[k])}};
})();
