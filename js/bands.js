/* 首頁清單：主推作品自己那一條裡的動態畫面（onholdlab 本人 2026-12-27 定的）。
   1 圖和字不重疊：放在「說明文字」和「標籤」中間的空位，太窄就整張縮小。圖的輪廓完整露出，
     不照著字的框把圖淡掉——那樣字後面會像墊了一塊底色（本人 14:23：「像是那種文字卡底色」）
   2 只放作品自己的東西，沒有底、沒有框、沒有往外淡出的光
   3 真的沒有空位時，整張圖用同一個透明度（LOW）
   4 捲到才載入、才動，看不到就停；系統開「減少動態」就只給一張靜止的
   5 點擊、滑過變紅、鍵盤操作都照舊：畫面不接手指
   用哪幾款寫在 index.html 的 BANDS：[種類,名字]，素材在 assets/bands/
     sheet：<名字>.webp＋.json，一格一格排成一張
     cells：<名字>.json，每一格一個字、一個顏色 */
(()=>{'use strict';
const LOW=.12,GAP=8,H=72,MONO='ui-monospace,Menlo,"Roboto Mono","DejaVu Sans Mono",Consolas,monospace';
const still=matchMedia('(prefers-reduced-motion:reduce)'),me=document.currentScript.src,
 file=n=>new URL('../assets/bands/'+n+new URL(me).search,me); // 素材帶著和這支程式同一個版號，瀏覽器不會拿舊程式配新圖
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,noise=(x,y)=>{const n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n)};
/* ---------- 兩種素材：fit(空位左, 空位右, 解析度) 決定放哪裡、多大；回傳 [左, 上, 寬, 高]，空位不夠回傳 null ---------- */
const load={
 /* 戒指：作品自己的程式算出來的每一格，透明底，排成一張 */
 async sheet(name){const u=file(name+'.webp'),[m,img]=await Promise.all([fetch(file(name+'.json')).then(r=>r.json()),
   fetch(u).then(r=>r.blob()).then(b=>createImageBitmap(b)).catch(()=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=u}))]); // 先在背景解開，第一格才不會頓一下
  return()=>{let k=1;return{fps:m.fps,seq:m.seq,still:m.still,
   fit(l,r){const z=r-l;k=clamp(z/m.cssW);const c=r-clamp(z/2,m.cssW*k/2,64),w=m.cssW*k,h=m.cssH*k;return z<m.cssW*.6?null:[c-w/2,(H-h)/2,w,h]},
   draw(x,f,s){x.imageSmoothingQuality='high';x.drawImage(img,f%m.cols*m.w,(f/m.cols|0)*m.h,m.w,m.h,0,0,x.canvas.width,x.canvas.height)}}}},
 /* 鵝：不是圖片，是每一格一個字、一個顏色，在你的螢幕上真的畫成字。流光碰到空位的邊就一格一格散掉 */
 async cells(name){const D=await fetch(file(name+'.json')).then(r=>r.json()),bin=Uint8Array.from(atob(D.z),c=>c.charCodeAt(0));
  const raw=new Uint8Array(await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()),{w,h}=D,N=w*h;
  const rgb=D.pal.map(c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16))),ink=rgb.map(v=>`rgb(${v.map(a=>Math.min(255,a*1.2|0))})`),bg=rgb.map(v=>{const k=.12+.5*Math.pow(Math.max(...v)/255,2.4);return`rgb(${v.map(a=>Math.max(4,a*k|0))})`});
  return()=>{let a=4,b=6,on=null,i0=0,i1=w;return{fps:D.fps,n:D.n,still:D.still,
   fit(l,r,s){const z=r-l;a=Math.max(3,Math.round(4*s));b=Math.round(H/h*.945*s);const cw=a/s,HH=h*b/s;if(z<18*cw)return null;
    const c=r-clamp(z*.5,0,110),L=c-D.mid*cw;i0=Math.max(0,Math.ceil((l-L)/cw));i1=Math.min(w,Math.floor((r-L)/cw));on=new Uint8Array(N);
    for(let i=0;i<N;i++){const X=i%w,Y=i/w|0,p=Math.min(i0?(X-i0+1)/5:1,i1<w?(i1-X)/9:1);on[i]=X>=i0&&X<i1&&noise(X,Y)<p?1:0}
    return[L+i0*cw,H-HH-(H-HH)*.2,(i1-i0)*cw,HH]},
   draw(x,f){const o=f*N*2;x.textAlign='center';x.font=`700 ${Math.round(b*1.02)}px ${MONO}`;
    for(let i=0;i<N;i++){const g=raw[o+i];if(!g||!on[i])continue;const X=i%w,Y=i/w|0,c=raw[o+N+i];x.fillStyle=bg[c];x.fillRect((X-i0)*a,Y*b,a,b);if(g>1){x.fillStyle=ink[c];x.fillText(String.fromCharCode(31+g),(X-i0+.5)*a,Y*b+b*.8)}}}}}}};
/* 每一行字實際佔的框（只算字，不算整塊） */
const rects=el=>{const o=[],g=document.createRange(),w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);while(w.nextNode()){g.selectNodeContents(w.currentNode);for(const r of g.getClientRects())if(r.width>1)o.push(r)}return o};
/* ---------- 一條 ---------- */
const bands=new Set(),cache={};
function band(a,kind,name){const cv=document.createElement('canvas'),x=cv.getContext('2d');cv.className='band';cv.setAttribute('aria-hidden','true');a.prepend(cv);a.classList.add('has-band','band-'+kind);
 let art=null,cur=-1,t0=0,on=false,dead=false,ok=false;
 const lay=()=>{if(!art||dead)return;const R=a.getBoundingClientRect();if(!R.width)return;const s=Math.min(3,window.devicePixelRatio||1);
  const end=Math.max(...rects(a.querySelector('.t')).map(r=>r.right)),tag=Math.min(...rects(a.querySelector('.tys')).map(r=>r.left));
  let p=art.fit(end+GAP,tag-GAP,s);cv.style.opacity=p?'':LOW;if(!p)p=art.fit(tag-GAP-110,tag-GAP,s);
  cv.width=Math.round(p[2]*s);cv.height=Math.round(p[3]*s);cv.style.width=cv.width/s+'px';cv.style.height=cv.height/s+'px';cv.style.left=Math.round((p[0]-R.left)*s)/s+'px';cv.style.top=(R.height-H)/2+p[1]+'px';
  ok=true;cur=-1;paint(performance.now())};
 const frame=t=>{if(still.matches)return art.still;const f=(t-t0)/1000*art.fps|0;return art.seq?art.seq[f%art.seq.length]:f%art.n};
 const paint=t=>{if(!ok)return;const f=frame(t);if(f===cur||f===undefined)return;cur=f;x.clearRect(0,0,cv.width,cv.height);art.draw(x,f)};
 const ro=new ResizeObserver(lay);ro.observe(a);
 const io=new IntersectionObserver(e=>{const v=e[e.length-1].isIntersecting;if(v&&!art){(cache[kind+name]=cache[kind+name]||load[kind](name)).then(make=>{if(dead)return;art=make();t0=performance.now();lay();on=true;kick()}).catch(()=>{delete cache[kind+name]});return}if(v&&!on){t0=performance.now();cur=-1}on=v;kick()},{threshold:.5});io.observe(a);
 const me={paint:t=>on&&paint(t),get live(){return on&&art&&!still.matches},lay,end(){dead=true;ro.disconnect();io.disconnect();cv.remove();bands.delete(me)}};bands.add(me)}
let raf=0;const loop=t=>{raf=0;let go=false;for(const b of bands){b.paint(t);go=go||b.live}if(go&&!document.hidden)raf=requestAnimationFrame(loop)},kick=()=>{if(!raf)raf=requestAnimationFrame(loop)};
const again=()=>{for(const b of bands)b.lay();kick()};
document.addEventListener('visibilitychange',kick);still.addEventListener&&still.addEventListener('change',again);
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(again);
/* 清單重畫（換語言、works.json 回來）之後叫一次 */
window.OhlBands=(root,list)=>{for(const b of[...bands])b.end();for(const a of root.querySelectorAll('a[href]')){const k=Object.keys(list).find(k=>a.getAttribute('href').endsWith(k));if(k)band(a,...list[k])}};
})();
