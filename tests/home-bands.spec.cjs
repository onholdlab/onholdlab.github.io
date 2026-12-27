// 首頁主推作品那一條的動態畫面：會動、不蓋字、不擋點擊、不撐破版面；減少動態時是一張靜止的。
const {test,expect}=require('@playwright/test');
const ROWS=['#news a[href$="/chats/"]','#news a[href$="/ring/"]'];
// 畫面上有顏色的點數
const ink=(page,row)=>page.evaluate(q=>{const c=document.querySelector(q+' canvas.band');if(!c||!c.width||!c.height)return 0;const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i]>128)n++;return n},row);
const sum=(page,row)=>page.evaluate(q=>{const c=document.querySelector(q+' canvas.band'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let h=0;for(let i=0;i<d.length;i++)h=(h*31+d[i])|0;return h},row);
// 壓在字上最濃的那一點（0～255）
const overText=(page,row)=>page.evaluate(q=>{const a=document.querySelector(q),c=a.querySelector('canvas.band'),R=c.getBoundingClientRect(),s=c.width/R.width,x=c.getContext('2d'),g=document.createRange(),w=document.createTreeWalker(a,NodeFilter.SHOW_TEXT);let top=0;
 while(w.nextNode()){g.selectNodeContents(w.currentNode);for(const r of g.getClientRects()){const X=Math.max(0,Math.ceil((r.left-R.left)*s)),Y=Math.max(0,Math.ceil((r.top+3-R.top)*s)),X2=Math.min(c.width,Math.floor((r.right-R.left)*s)),Y2=Math.min(c.height,Math.floor((r.bottom-3-R.top)*s));if(X2<=X||Y2<=Y)continue;const d=x.getImageData(X,Y,X2-X,Y2-Y).data;for(let i=3;i<d.length;i+=4)top=Math.max(top,d[i])}}return top},row);
const open=async(page,width,lang='zh')=>{await page.setViewportSize({width,height:900});await page.goto('/?lang='+lang);
 for(const row of ROWS){await page.locator(row).scrollIntoViewIfNeeded();await expect(page.locator(row+' canvas.band')).toHaveCount(1);await expect.poll(()=>ink(page,row),{timeout:12000}).toBeGreaterThan(300)}};
for(const width of [360,390,820,1440])test('promoted rows move, keep their words readable and still open the work '+width,async({page})=>{
 await open(page,width);
 await expect(page.locator('#news canvas.band')).toHaveCount(2);
 for(const row of ROWS){
  await page.locator(row).scrollIntoViewIfNeeded();
  const first=await sum(page,row);await expect.poll(()=>sum(page,row),{timeout:8000}).not.toBe(first);
  for(let i=0;i<6;i++){expect(await overText(page,row)).toBeLessThanOrEqual(40);await page.waitForTimeout(400)}
  // 手指點在畫面上，點到的是那一條連結
  expect(await page.evaluate(q=>{const r=document.querySelector(q+' canvas.band').getBoundingClientRect(),e=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return!!e&&e.closest('a')===document.querySelector(q)&&!e.closest('canvas')},row)).toBe(true);
  await expect(page.locator(row+' canvas.band')).toHaveAttribute('aria-hidden','true');
 }
 await expect(page.locator(ROWS[1]+' .ty')).toHaveText('互動');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
});
for(const lang of ['en','ja','ko','es','de','fr','vi'])test('words stay clear on a phone in '+lang,async({page})=>{
 await open(page,390,lang);for(const row of ROWS)expect(await overText(page,row)).toBeLessThanOrEqual(40);
});
test('reduced motion shows one still picture per row',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});await open(page,390);
 const first=[];for(const row of ROWS)first.push(await sum(page,row));
 await page.waitForTimeout(1500);for(const[i,row]of ROWS.entries())expect(await sum(page,row)).toBe(first[i]);
});
test('the list still works when the pictures cannot load',async({page})=>{
 await page.route('**/assets/bands/**',r=>r.abort());const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.setViewportSize({width:390,height:900});await page.goto('/?lang=zh');await page.locator(ROWS[1]).scrollIntoViewIfNeeded();await page.waitForTimeout(500);
 await expect(page.locator(ROWS[1]+' .t')).toContainText('敲');expect(errors).toEqual([]);
});
