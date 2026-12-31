const {test,expect}=require('@playwright/test');

test('平板廣告包含透明點擊區都不重疊，轉向與分割畫面仍可點',async({browser})=>{
  const page=await browser.newPage({viewport:{width:820,height:1180},hasTouch:true,isMobile:true});
  await page.route(/goatcounter|gc\.zgo/,r=>r.abort());
  // 只在測試副本指定相鄰位置，實際尺寸、填入內容和重排均使用首頁的程式。
  await page.route('**/index.html*',async route=>{
    const response=await route.fetch();
    const body=(await response.text()).replace('spawn();spawn();setTimeout(spawn,300);',
      'window.fixture={layoutAds,ads,spawn,stage,slots};spawn();spawn();spawn();spawn();');
    await route.fulfill({response,body});
  });
  try{
    await page.goto('/index.html?lang=zh');
    await page.waitForFunction(()=>window.fixture?.ads.length===4);
    await page.addStyleTag({content:'.ad.pop{animation:none!important}'});
    for(const width of [820,1180,768,834,1024,761,760,390,320,1366,820]){
      await page.setViewportSize({width,height:width>1000?820:1180});
      const result=await page.evaluate(()=>{
        const {layoutAds,ads,stage,slots}=window.fixture;
        const check=()=>{
          const rects=ads.map(a=>a.el.getBoundingClientRect());
          const frame=stage.getBoundingClientRect();
          for(const [i,r] of rects.entries()){
            if(r.left<frame.left||r.right>frame.right||r.bottom>frame.bottom)return 'outside '+ads[i].P.k;
            for(let j=0;j<i;j++){
              const q=rects[j],x=Math.min(r.right,q.right)-Math.max(r.left,q.left);
              if(x>0&&Math.min(r.bottom,q.bottom)>Math.max(r.top,q.top))
                return [ads[j].P.k,ads[i].P.k,'overlap',x,stage.clientWidth];
            }
          }
        };
        layoutAds();
        let issue=check();
        if(issue)return issue;
        const n=slots().length;
        for(let i=0;i<n;i++)for(let j=0;j<n;j++){
          if(i===j)continue;
          const free=Array.from({length:n},(_,k)=>k).filter(k=>k!==i&&k!==j);
          [ads[0].slot,ads[1].slot,ads[2].slot,ads[3].slot]=[free[0],free[1],i,j];
          layoutAds();
          issue=check();if(issue)return issue;
        }
        return null;
      });
      expect(result,'viewport '+width).toBeNull();
      for(const kind of ['app','chat']){
        const link=page.locator('.ad.'+kind+' .cta').first();
        await link.scrollIntoViewIfNeeded();
        expect(await link.evaluate(e=>{
          const r=e.getBoundingClientRect();
          return [r.left+3,r.right-3].every(x=>e.contains(document.elementFromPoint(x,r.top+r.height/2)));
        }),kind+' '+width).toBe(true);
      }
    }
  }finally{await page.close()}
});
