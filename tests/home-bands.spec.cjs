// 首頁主推作品那一條的動態畫面：會動、不蓋字、不擋點擊、不撐破版面；減少動態時是一張靜止的。
const {test,expect}=require('@playwright/test');
const row='#news a[href$="/ring/"]';
const open=async(page,width)=>{await page.setViewportSize({width,height:900});await page.goto('/?lang=zh',{waitUntil:'domcontentloaded'});
 await expect(page.locator('#news li a')).not.toHaveCount(0);await page.waitForLoadState('load');
 await page.locator(row).scrollIntoViewIfNeeded();await expect(page.locator(row+' canvas.band')).toHaveCount(1);await expect.poll(()=>ink(page)).toBeGreaterThan(500)};
// 畫面上有顏色的點數
const ink=page=>page.evaluate(q=>{const c=document.querySelector(q+' canvas.band');if(!c||!c.width)return 0;const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i]>128)n++;return n},row);
const sum=page=>page.evaluate(q=>{const c=document.querySelector(q+' canvas.band'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let h=0;for(let i=0;i<d.length;i++)h=(h*31+d[i])|0;return h},row);
// 壓在字上最濃的那一點（0～255）
const overText=page=>page.evaluate(q=>{const a=document.querySelector(q),c=a.querySelector('canvas.band'),R=c.getBoundingClientRect(),s=c.width/R.width,x=c.getContext('2d'),g=document.createRange(),w=document.createTreeWalker(a,NodeFilter.SHOW_TEXT);let top=0;
 while(w.nextNode()){g.selectNodeContents(w.currentNode);for(const r of g.getClientRects()){const X=Math.max(0,Math.ceil((r.left-R.left)*s)),Y=Math.max(0,Math.ceil((r.top+2-R.top)*s)),X2=Math.min(c.width,Math.floor((r.right-R.left)*s)),Y2=Math.min(c.height,Math.floor((r.bottom-2-R.top)*s));if(X2<=X||Y2<=Y)continue;const d=x.getImageData(X,Y,X2-X,Y2-Y).data;for(let i=3;i<d.length;i+=4)top=Math.max(top,d[i])}}return top},row);
for(const width of [360,390,820,1440])test('ring row moves, keeps its words readable and still opens the work '+width,async({page})=>{
 await open(page,width);
 expect(await overText(page)).toBeLessThanOrEqual(26);
 const first=await sum(page);await expect.poll(()=>sum(page),{timeout:8000}).not.toBe(first);
 await expect(page.locator('#news canvas.band')).toHaveCount(1);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
 // 手指點在畫面上，點到的是那一條連結
 expect(await page.evaluate(q=>{const r=document.querySelector(q+' canvas.band').getBoundingClientRect(),e=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return!!e&&e.closest('a')===document.querySelector(q)&&!e.closest('canvas')},row)).toBe(true);
 await expect(page.locator(row+' .ty')).toHaveText('互動');
 await expect(page.locator(row+' canvas.band')).toHaveAttribute('aria-hidden','true');
});
for(const lang of ['en','ja','ko','es','de','fr','vi'])test('words stay clear on a phone in '+lang,async({page})=>{
 await open(page,390);await page.goto('/?lang='+lang);await page.locator(row).scrollIntoViewIfNeeded();await expect.poll(()=>ink(page)).toBeGreaterThan(500);
 expect(await overText(page)).toBeLessThanOrEqual(26);
});
test('reduced motion shows one still picture',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});await open(page,390);
 const first=await sum(page);await page.waitForTimeout(1500);expect(await sum(page)).toBe(first);
});
test('the list still works when the picture cannot load',async({page})=>{
 await page.route('**/assets/bands/**',r=>r.abort());const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.setViewportSize({width:390,height:900});await page.goto('/?lang=zh');await page.locator(row).scrollIntoViewIfNeeded();await page.waitForTimeout(500);
 await expect(page.locator(row+' .t')).toContainText('敲');expect(errors).toEqual([]);
});
