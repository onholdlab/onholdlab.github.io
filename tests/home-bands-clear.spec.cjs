// 規格（使用者 2026-12-27 14:20、14:23）：圖和字不重疊，字的旁邊不會有像底色卡片的淡出。
// 不管哪種語言、哪種寬度，畫面上有顏色的地方離每一個字至少 3px；圖不是半透明的（真的沒有空位才整張一起調淡）。
const {test,expect}=require('@playwright/test');
const ROWS=['#news a[href$="/chats/"]','#news a[href$="/ring/"]'];
const look=(page,row)=>page.evaluate(q=>{const a=document.querySelector(q),c=a.querySelector('canvas.band');if(!c||!c.width||!c.height)return null;
 const R=c.getBoundingClientRect(),s=c.width/R.width,d=c.getContext('2d').getImageData(0,0,c.width,c.height).data,g=document.createRange(),w=document.createTreeWalker(a,NodeFilter.SHOW_TEXT);let near=0,ink=0,half=0;
 for(let i=3;i<d.length;i+=4){if(d[i]>128)ink++;if(d[i]>60&&d[i]<200)half++}
 while(w.nextNode()){g.selectNodeContents(w.currentNode);for(const r of g.getClientRects()){const x0=Math.max(0,Math.floor((r.left-3-R.left)*s)),x1=Math.min(c.width,Math.ceil((r.right+3-R.left)*s)),y0=Math.max(0,Math.floor((r.top-R.top)*s)),y1=Math.min(c.height,Math.ceil((r.bottom-R.top)*s));
  for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++)if(d[(y*c.width+x)*4+3]>8)near++}}
 return{near,ink,half,dim:c.style.opacity}},row);
for(const lang of ['zh','en','ja','ko','es','de','fr','vi'])test('pictures and words never share a spot in '+lang,async({page})=>{
 for(const width of [320,360,390,820,1440]){
  await page.setViewportSize({width,height:900});await page.goto('/?lang='+lang);
  for(const row of ROWS){await page.locator(row).scrollIntoViewIfNeeded();await expect.poll(async()=>((await look(page,row))||{}).ink||0,{timeout:12000}).toBeGreaterThan(300);
   for(let i=0;i<4;i++){const v=await look(page,row);expect(v.near,`${width} ${row}`).toBe(0);expect(v.dim).toBe('');expect(v.half).toBeLessThan(v.ink*.12+20);await page.waitForTimeout(250)}}
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
 }
});
