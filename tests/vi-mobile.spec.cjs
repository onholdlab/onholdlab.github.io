const {test,expect}=require('@playwright/test');
test('越南文在窄螢幕可選，雙語遊戲保留八語偏好',async({page})=>{
  await page.route(/goatcounter|zgo\.at|supabase/,r=>r.abort());
  await page.setViewportSize({width:320,height:568});
  await page.goto('/firework/');
  await page.locator('#lg .k').click();
  const vi=page.locator('#lg button').filter({hasText:'Tiếng Việt'});
  await expect(vi).toBeInViewport();
  await vi.click();
  const stored=()=>page.evaluate(()=>localStorage.getItem('ohl_lang'));
  const original=await stored();
  expect(original).toContain('vi');
  await page.goto('/receipt/');
  await page.locator('#lg .k').click();
  expect(await stored()).toBe(original);
  await page.goto('/firework/');
  await page.locator('#lg .k').click();
  await expect(vi).toHaveAttribute('aria-current',/true|page/);
});
