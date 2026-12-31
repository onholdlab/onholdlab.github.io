// 規格（使用者 2026-12-27 15:56，看過預覽後 16:24 說換上）：字可以蓋在圖上。
// 1 鵝的火照原本的長度噴過說明文字的後面，不調淡、不在字旁邊停下來
// 2 被火蓋到的字換色，和後面的火對比夠；戒指的光鋪在字下面，字照樣讀得到
// 3 換色用的那兩份字不給讀螢幕的軟體念、不擋手指；八種語言、手機直橫、平板、電腦都不撐破版面
const {test,expect}=require('@playwright/test');
const GOOSE='#news a[href$="/chats/"]',RING='#news a[href$="/ring/"]';
const open=async(page,width,height,lang)=>{await page.setViewportSize({width,height});await page.goto('/?lang='+lang);
 for(const row of [GOOSE,RING]){await page.locator(row).scrollIntoViewIfNeeded();
  await expect.poll(()=>page.evaluate(q=>{const c=document.querySelector(q+' canvas.band');if(!c||!c.width)return 0;const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i]>128)n++;return n},row),{timeout:12000}).toBeGreaterThan(300)}};
// 一輪動畫裡每隔一段時間看一次。over：說明文字後面有火的點數；half：半透明的比例；low：字和後面的火最差的對比
const goose=page=>page.evaluate(async q=>{const a=document.querySelector(q),c=a.querySelector('canvas.band'),x=c.getContext('2d');let over=0,half=0,ink=0,low=99;
 const lin=v=>(v/=255)<=.04045?v/12.92:((v+.055)/1.055)**2.4,lum=(r,g,b)=>.2126*lin(r)+.7152*lin(g)+.0722*lin(b),con=(p,q)=>(Math.max(p,q)+.05)/(Math.min(p,q)+.05);
 for(let k=0;k<30;k++){await new Promise(r=>setTimeout(r,280));const A=a.getBoundingClientRect(),R=c.getBoundingClientRect(),s=c.width/R.width,d=x.getImageData(0,0,c.width,c.height).data;
  for(let i=3;i<d.length;i+=4){if(d[i]>8)ink++;if(d[i]>8&&d[i]<235)half++}
  const g=document.createRange();g.selectNodeContents(a.querySelector(':scope>.t'));for(const r of g.getClientRects())for(let y=Math.max(0,Math.ceil((r.top-R.top)*s));y<Math.min(c.height,(r.bottom-R.top)*s);y+=2)for(let X=Math.max(0,Math.ceil((r.left-R.left)*s));X<Math.min(c.width,(r.right-R.left)*s);X+=2)if(d[(y*c.width+X)*4+3]>200)over++;
  for(const e of a.querySelectorAll('.band-ink')){const col=getComputedStyle(e.querySelector('.t')).color.match(/\d+/g).map(Number),L=lum(...col);
   for(const m of e.style.clipPath.matchAll(/M([-\d.]+) ([-\d.]+)h([\d.]+)v([\d.]+)/g)){const[u,v,w,h]=m.slice(1).map(Number),x0=Math.max(0,Math.round((u+A.left-R.left)*s)),y0=Math.max(0,Math.round((v+A.top-R.top)*s)),X=Math.round(w*s),Y=Math.round(h*s);let t=0,n=0;
    for(let y=y0;y<Math.min(c.height,y0+Y);y++)for(let z=x0;z<Math.min(c.width,x0+X);z++){const i=(y*c.width+z)*4;if(d[i+3]>200){t+=lum(d[i],d[i+1],d[i+2]);n++}}if(n>20)low=Math.min(low,con(L,t/n))}}}
 return{over,half:half/ink,low}},GOOSE);
for(const[w,h,lang]of[[320,800,'de'],[390,844,'zh'],[390,844,'vi'],[844,390,'en'],[1180,820,'ja'],[1440,900,'zh']])test(`fire runs behind the words and they stay readable ${w} ${lang}`,async({page})=>{
 await open(page,w,h,lang);await page.locator(GOOSE).scrollIntoViewIfNeeded();const v=await goose(page);
 if(w!==844)expect(v.over).toBeGreaterThan(200); // 橫著拿的手機空位夠寬，火到不了字
 expect(v.half).toBeLessThan(.03);expect(v.low).toBeGreaterThan(3.9);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(w);
});
for(const lang of ['zh','en','ja','ko','es','de','fr','vi'])test('ring light sits under the words without hiding them in '+lang,async({page})=>{
 await open(page,390,844,lang);
 const low=await page.evaluate(async q=>{const c=document.querySelector(q+' canvas.band'),x=c.getContext('2d'),lin=v=>(v/=255)<=.04045?v/12.92:((v+.055)/1.055)**2.4,lum=v=>.2126*lin(v[0])+.7152*lin(v[1])+.0722*lin(v[2]),rgb=e=>getComputedStyle(e).color.match(/\d+/g).map(Number),page=[214,230,222];let low=99;
  const words=[...document.querySelectorAll('#news li a .t,#news li a .t small,#news li a .ty,#news li a .k')].filter(e=>!e.closest('.band-ink'));
  for(let k=0;k<14;k++){await new Promise(r=>setTimeout(r,250));const R=c.getBoundingClientRect(),s=c.width/R.width,d=x.getImageData(0,0,c.width,c.height).data;
   for(const e of words){const L=lum(rgb(e)),g=document.createRange();g.selectNodeContents(e);for(const n of e.childNodes){if(n.nodeType!==3)continue;g.selectNodeContents(n);for(const r of g.getClientRects())for(let y=Math.max(0,Math.ceil((r.top+3-R.top)*s));y<Math.min(c.height,(r.bottom-3-R.top)*s);y+=2)for(let X=Math.max(0,Math.ceil((r.left-R.left)*s));X<Math.min(c.width,(r.right-R.left)*s);X+=2){const i=(y*c.width+X)*4,al=d[i+3]/255,b=lum(page.map((p,j)=>p*(1-al)+d[i+j]*al));low=Math.min(low,(Math.max(L,b)+.05)/(Math.min(L,b)+.05))}}}}
  return low},RING);
 expect(low).toBeGreaterThan(3.9);
});
test('the recoloured copies are only for the eyes and the row still opens the work',async({page})=>{
 await open(page,390,844,'zh');const copies=page.locator(GOOSE+' .band-ink');await expect(copies).toHaveCount(2);
 for(let i=0;i<2;i++)await expect(copies.nth(i)).toHaveAttribute('aria-hidden','true');
 expect(await page.evaluate(q=>{const a=document.querySelector(q),r=a.querySelector('.t').getBoundingClientRect(),e=document.elementFromPoint(r.left+10,r.top+10);return e.closest('a')===a&&!e.closest('.band-ink')&&!e.closest('canvas')},GOOSE)).toBe(true);
});
