// 首頁在舞台前依序提供實驗和週報，頁尾才放日誌，留言不預設來意，日誌先談可玩的實例。
const {test,expect}=require('@playwright/test');
for(const width of [360,1280]) test('reading and contact hierarchy '+width,async({page})=>{
 await page.setViewportSize({width,height:800});
 await page.goto('/',{waitUntil:'domcontentloaded'});
 const links=page.locator('.reading a');
 await expect(links.first()).toHaveAttribute('href','lab-notes/',{timeout:1500});
 await expect(links.nth(1)).toHaveAttribute('href','weekly/');
 await expect(links).toHaveCount(2);
 expect((await links.first().boundingBox()).y).toBeLessThan((await page.locator('#stage').boundingBox()).y);
 await expect(page.locator('a[href="devlog/"]')).toHaveCount(1);
 await expect(page.locator('footer a[href="devlog/"]')).toBeVisible();
 await expect(page.locator('#faq')).toHaveCount(0);
 await expect(page.locator('#q')).toHaveAccessibleName(/留言/);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
 await page.goto('/devlog/',{waitUntil:'domcontentloaded'});
 await expect(page.locator('h2').first()).toContainText('8棒接力');
 await expect(page.locator('body')).not.toContainText('我做遊戲的標準');
 await expect(page.locator('[data-note="why"]')).toContainText('24 小時');
});
test('direct route to playable works',async({page})=>{
 await page.goto('/',{waitUntil:'domcontentloaded'});
 const jump=page.locator('a[href="#works"]');
 await expect(jump).toHaveText(/遊戲與工具/,{timeout:1600});
 await jump.click();
 await expect(page.locator('#works')).toBeFocused();
});
