const {test,expect}=require('@playwright/test');
test('無 WebGL 第一輪仍有搶答與正式回覆，不必等滿未播放的動畫',async({page})=>{
  await page.route(/goatcounter|zgo\.at/,r=>r.abort());
  await page.addInitScript(()=>{
    const original=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(t,...args){
      return t==='webgl2'?null:original.call(this,t,...args);
    };
  });
  await page.goto('/typing/?lang=zh');
  await page.waitForFunction(()=>typeof dots!=='undefined'&&dots.length===3);
  await page.evaluate(()=>pull(dots[0]));
  await expect(page.locator('#say.now button')).toBeVisible({timeout:7000});
  await expect(page.locator('#say.on button')).toHaveCount(2,{timeout:18000});
  expect(await page.evaluate(()=>got.length)).toBe(3);
});
