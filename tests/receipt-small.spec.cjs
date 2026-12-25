const {test,expect}=require('@playwright/test');
test('差一碼小螢幕的結算按鈕與說明分開',async({page})=>{
  await page.setViewportSize({width:320,height:568});
  await page.route(/goatcounter|gc.zgo/,r=>r.abort());
  for(const lang of ['en','zh']){
    await page.goto('/receipt/?lang='+lang);
    await page.evaluate(()=>{k=8;stage=7;busy=0;done()});
    await expect(page.locator('#go')).toHaveClass('on',{timeout:8000});
    const buttons=await page.locator('#go').boundingBox();
    const note=await page.locator('#tr').boundingBox();
    expect(buttons.y+buttons.height).toBeLessThanOrEqual(note.y);
  }
});
