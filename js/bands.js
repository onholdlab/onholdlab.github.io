/* 首頁清單：主推作品自己那一條裡的動態畫面（onholdlab 本人 2026-12-27 看過預覽後同意）。
   1 畫面靠右，只放作品自己的東西，沒有底、沒有框
   2 跟字重疊的地方調到很淡（LOW）：量的是每一行字實際的位置，所以不分裝置、不分語言
   3 捲到才載入、才動，看不到就停；系統開「減少動態」就只給一張靜止的
   4 點擊、滑過變紅、鍵盤操作都照舊：畫面不接手指，也不佔位置
   用哪幾款寫在 index.html 的 BANDS；素材在 assets/bands/<名字>.json＋.webp */
(()=>{'use strict';
const LOW=.07,FEATHER=16,CORE=150,H=72;
const still=matchMedia('(prefers-reduced-motion:reduce)'),base=new URL('../assets/bands/',document.currentScript.src);
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
/* 作品自己的程式算出來的每一格，透明底，排成一張 */
const load=async name=>{const u=new URL(name+'.webp',base),[m,img]=await Promise.all([
  fetch(new URL(name+'.json',base)).then(r=>r.json()),
  // 先在背景解開，第一格才不會頓一下；不支援就用一般圖片
  fetch(u).then(r=>r.blob()).then(b=>createImageBitmap(b)).catch(()=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=u}))]);
 return{m,img}};
/* 每一行字實際佔的框（只算字，不算整塊） */
const rects=el=>{const o=[],g=document.createRange(),w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);while(w.nextNode()){g.selectNodeContents(w.currentNode);for(const r of g.getClientRects())if(r.width>1)o.push(r)}return o};
const bands=new Set(),cache={};
function band(a,name){
 const cv=document.createElement('canvas'),x=cv.getContext('2d'),mk=document.createElement('canvas');
 cv.className='band';cv.setAttribute('aria-hidden','true');a.prepend(cv);a.classList.add('has-band');
 let art=null,s=1,W=0,box=[],cur=-1,t0=0,on=false,dead=false;
 /* 這一點該多濃：離字越近越淡，壓在字上只剩 LOW；左右兩端慢慢收掉 */
 const at=(px,py)=>{let k=1;for(const b of box){const d=Math.hypot(Math.max(b[0]-px,px-b[2],0),Math.max(b[1]-py,py-b[3],0));k=Math.min(k,LOW+(1-LOW)*ss(6,FEATHER+3,d))}
  return k*ss(0,28,px+(W<art.m.cssW?0:28))*ss(0,26,W-px)};
 /* 量每一行字的位置，做成一張遮罩 */
 const lay=()=>{if(!art||dead)return;const R=a.getBoundingClientRect();if(!R.width)return;
  s=Math.min(3,window.devicePixelRatio||1);W=Math.min(art.m.cssW,R.width-60);cv.width=Math.round(W*s);cv.height=Math.round(H*s);cv.style.width=cv.width/s+'px';cv.style.height=cv.height/s+'px';
  const top=(R.height-H)/2,tag=a.querySelector('.tys').getBoundingClientRect(),end=Math.max(0,...rects(a.querySelector('.t')).map(r=>r.right));
  /* 右邊夠空（平板直的、電腦）就往左讓開標籤；手機不夠空就留在最右邊 */
  const dx=clamp(tag.left-end-CORE,0,R.right-tag.left+6);cv.style.right=dx+'px';cv.style.top=top+'px';
  const X0=R.right-dx-W,Y0=R.top+top;box=rects(a).map(r=>[r.left-X0,r.top-Y0+1,r.right-X0,r.bottom-Y0-1]);
  const q=2,w=Math.ceil(W/q),h=Math.ceil(H/q);mk.width=w;mk.height=h;const mx=mk.getContext('2d'),im=mx.createImageData(w,h);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++)im.data[(j*w+i)*4+3]=at((i+.5)*q,(j+.5)*q)*255;
  mx.putImageData(im,0,0);cur=-1;paint(performance.now())};
 const paint=t=>{if(!art||!W)return;const m=art.m,f=still.matches?m.still:m.seq[((t-t0)/1000*m.fps|0)%m.seq.length];if(f===cur||f===undefined)return;cur=f;
  x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='source-over';x.clearRect(0,0,cv.width,cv.height);
  x.drawImage(art.img,f%m.cols*m.w,(f/m.cols|0)*m.h,m.w,m.h,Math.round((W-m.cssW)*s),0,m.cssW*s,H*s);
  x.globalCompositeOperation='destination-in';x.drawImage(mk,0,0,cv.width,cv.height)};
 const ro=new ResizeObserver(lay);ro.observe(a);
 const io=new IntersectionObserver(e=>{const v=e[e.length-1].isIntersecting;
  if(v&&!art){(cache[name]=cache[name]||load(name)).then(r=>{if(dead)return;art=r;t0=performance.now();lay();on=true;kick()}).catch(()=>{delete cache[name]});return}
  if(v&&!on){t0=performance.now();cur=-1}on=v;kick()},{threshold:.5});io.observe(a);
 const me={paint:t=>on&&paint(t),get live(){return on&&art&&!still.matches},lay,end(){dead=true;ro.disconnect();io.disconnect();cv.remove();bands.delete(me)}};
 bands.add(me)}
let raf=0;const loop=t=>{raf=0;let go=false;for(const b of bands){b.paint(t);go=go||b.live}if(go&&!document.hidden)raf=requestAnimationFrame(loop)},kick=()=>{if(!raf)raf=requestAnimationFrame(loop)};
const again=()=>{for(const b of bands)b.lay();kick()};
document.addEventListener('visibilitychange',kick);still.addEventListener&&still.addEventListener('change',again);
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(again);
/* 清單重畫（換語言、works.json 回來）之後叫一次；list：{'/ring/':'ring'} */
window.OhlBands=(root,list)=>{for(const b of[...bands])b.end();for(const a of root.querySelectorAll('a[href]')){const k=Object.keys(list).find(k=>a.getAttribute('href').endsWith(k));if(k)band(a,list[k])}};
})();
