/* 首頁清單：主推作品自己那一條裡的動態畫面（onholdlab 本人 2026-12-27 看過預覽後同意）。
   1 畫面靠右，只放作品自己的東西，沒有底、沒有框
   2 跟字重疊的地方調到很淡（LOW）：量的是每一行字實際的位置，所以不分裝置、不分語言
   3 捲到才載入、才動，看不到就停；系統開「減少動態」就只給一張靜止的
   4 點擊、滑過變紅、鍵盤操作都照舊：畫面不接手指，也不佔位置
   用哪幾款寫在 index.html 的 BANDS：[種類,名字]，素材在 assets/bands/
     sheet：<名字>.webp＋.json，一格一格排成一張
     cells：<名字>.json，每一格一個字、一個顏色 */
(()=>{'use strict';
const LOW=.07,FEATHER=16,CORE=150,H=72,MONO='ui-monospace,Menlo,"Roboto Mono","DejaVu Sans Mono",Consolas,monospace';
const still=matchMedia('(prefers-reduced-motion:reduce)'),base=new URL('../assets/bands/',document.currentScript.src);
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
/* ---------- 兩種素材 ---------- */
const load={
 /* 戒指：作品自己的程式算出來的每一格，透明底，排成一張 */
 async sheet(name){const u=new URL(name+'.webp',base),[m,img]=await Promise.all([fetch(new URL(name+'.json',base)).then(r=>r.json()),
   fetch(u).then(r=>r.blob()).then(b=>createImageBitmap(b)).catch(()=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=u}))]); // 先在背景解開，第一格才不會頓一下
  return{w:m.cssW,size:()=>[m.cssW,H],fps:m.fps,seq:m.seq,still:m.still,draw(x,f,s,mask){const c=f%m.cols,r=f/m.cols|0;x.drawImage(img,c*m.w,r*m.h,m.w,m.h,0,0,m.cssW*s,H*s);mask(1)}}},
 /* 鵝：不是圖片，是每一格一個字、一個顏色，在你的螢幕上真的畫成字 */
 async cells(name){const D=await fetch(new URL(name+'.json',base)).then(r=>r.json()),bin=Uint8Array.from(atob(D.z),c=>c.charCodeAt(0));
  const raw=new Uint8Array(await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()),{w,h}=D,N=w*h;
  const rgb=D.pal.map(c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16))),ink=rgb.map(v=>`rgb(${v.map(a=>Math.min(255,a*1.2|0))})`),bg=rgb.map(v=>{const k=.12+.5*Math.pow(Math.max(...v)/255,2.4);return`rgb(${v.map(a=>Math.max(4,a*k|0))})`});
  const cw=s=>Math.max(3,Math.round(4*s)),ch=s=>Math.round(H/h*.945*s);
  return{w:w*4,size:s=>[w*cw(s)/s,h*ch(s)/s],fps:D.fps,n:D.n,still:D.still,draw(x,f,s,mask){const a=cw(s),b=ch(s),o=f*N*2,low=mask(0,w,h,a,b);x.textAlign='center';x.font=`700 ${Math.round(b*1.02)}px ${MONO}`;
   for(let i=0;i<N;i++){const g=raw[o+i];if(!g)continue;const X=i%w,Y=i/w|0,c=raw[o+N+i];x.globalAlpha=low[i];x.fillStyle=bg[c];x.fillRect(X*a,Y*b,a,b);if(g>1){x.fillStyle=ink[c];x.fillText(String.fromCharCode(31+g),(X+.5)*a,Y*b+b*.8)}}x.globalAlpha=1}}}};
/* 每一行字實際佔的框（只算字，不算整塊） */
const rects=el=>{const o=[],g=document.createRange(),w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);while(w.nextNode()){g.selectNodeContents(w.currentNode);for(const r of g.getClientRects())if(r.width>1)o.push(r)}return o};
/* ---------- 一條 ---------- */
const bands=new Set(),cache={};
function Band(a,kind,name){const cv=document.createElement('canvas'),x=cv.getContext('2d'),mk=document.createElement('canvas');cv.className='band';cv.setAttribute('aria-hidden','true');a.prepend(cv);a.classList.add('has-band','band-'+kind);
 let art=null,s=1,W=0,AW=0,AH=0,box=[],low=null,cur=-1,t0=0,on=false,dead=false;
 /* 這一點該多濃：離字越近越淡，壓在字上只剩 LOW；左右兩端慢慢收掉 */
 const at=(px,py)=>{let k=1;for(const b of box){const d=Math.hypot(Math.max(b[0]-px,px-b[2],0),Math.max(b[1]-py,py-b[3],0));k=Math.min(k,LOW+(1-LOW)*ss(6,FEATHER+3,d))}return k*ss(0,28,px+(W<AW?0:28))*ss(0,26,W-px)};
 /* 量每一行字的位置 */
 const lay=()=>{if(!art||dead)return;const R=a.getBoundingClientRect();if(!R.width)return;s=Math.min(3,window.devicePixelRatio||1);[AW,AH]=art.size(s);W=Math.min(AW,R.width-60);cv.width=Math.round(W*s);cv.height=Math.round(AH*s);cv.style.width=cv.width/s+'px';cv.style.height=cv.height/s+'px';
  const top=R.height-AH-(R.height-H)/2,k=a.querySelector('.tys').getBoundingClientRect(),end=Math.max(0,...rects(a.querySelector('.t')).map(r=>r.right));
  /* 右邊夠空（平板直的、電腦）就整隻往左讓開標籤；手機不夠空就留在最右邊 */
  const dx=clamp(k.left-end-CORE,0,R.right-k.left+6);cv.style.right=dx+'px';cv.style.top=top+'px';const X0=R.right-dx-W,Y0=R.top+top;box=rects(a).map(r=>[r.left-X0,r.top-Y0+1,r.right-X0,r.bottom-Y0-1]);
  low=null;mk.width=0;cur=-1;paint(performance.now())};
 /* 圖片用一張平滑的遮罩；字元一格一個濃度，不會把一格切成兩半 */
 const mask=(smooth,w,h,cw,ch)=>{if(!smooth){if(!low){low=new Float32Array(w*h);const dx=AW-W;for(let i=0;i<w*h;i++)low[i]=at((i%w+.5)*cw/s-dx,((i/w|0)+.5)*ch/s)}return low}
  if(!mk.width){const q=2,w=Math.ceil(W/q),h=Math.ceil(AH/q);mk.width=w;mk.height=h;const mx=mk.getContext('2d'),im=mx.createImageData(w,h);for(let j=0;j<h;j++)for(let i=0;i<w;i++)im.data[(j*w+i)*4+3]=at((i+.5)*q,(j+.5)*q)*255;mx.putImageData(im,0,0)}
  x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='destination-in';x.drawImage(mk,0,0,cv.width,cv.height)};
 const frame=t=>{if(still.matches)return art.still;const f=(t-t0)/1000*art.fps|0;return art.seq?art.seq[f%art.seq.length]:f%art.n};
 const paint=t=>{if(!art||!W)return;const f=frame(t);if(f===cur)return;cur=f;x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='source-over';x.clearRect(0,0,cv.width,cv.height);x.translate(Math.round((W-AW)*s),0);art.draw(x,f,s,mask);};
 const ro=new ResizeObserver(lay);ro.observe(a);
 const io=new IntersectionObserver(e=>{const v=e[e.length-1].isIntersecting;if(v&&!art){(cache[kind+name]=cache[kind+name]||load[kind](name)).then(r=>{if(dead)return;art=r;t0=performance.now();lay();on=true;kick()}).catch(()=>{delete cache[kind+name]});return}if(v&&!on){t0=performance.now();cur=-1}on=v;kick()},{threshold:.5});io.observe(a);
 const me={paint:t=>on&&paint(t),get live(){return on&&art&&!still.matches},lay,end(){dead=true;ro.disconnect();io.disconnect();cv.remove();bands.delete(me)}};bands.add(me);return me}
let raf=0;const loop=t=>{raf=0;let go=false;for(const b of bands){b.paint(t);go=go||b.live}if(go&&!document.hidden)raf=requestAnimationFrame(loop)},kick=()=>{if(!raf)raf=requestAnimationFrame(loop)};
document.addEventListener('visibilitychange',kick);still.addEventListener&&still.addEventListener('change',()=>{for(const b of bands)b.lay();kick()});
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{for(const b of bands)b.lay()});
/* 清單重畫（換語言、works.json 回來）之後叫一次 */
window.OhlBands=(root,list)=>{for(const b of[...bands])b.end();for(const a of root.querySelectorAll('a[href]')){const k=Object.keys(list).find(k=>a.getAttribute('href').endsWith(k));if(k)Band(a,...list[k])}};
})();
