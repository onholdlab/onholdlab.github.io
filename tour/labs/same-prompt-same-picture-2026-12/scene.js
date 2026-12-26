/* 圖的程式。T(編號) 從 text.<語言>.json 拿字；這個檔不寫任何要翻譯的字。圖片在 lab-notes 那一篇的 site/img/。 */
window.LAB=T=>{
const src='/lab-notes/same-prompt-same-picture-2026-12/site/img/',pad=i=>String(i).padStart(2,'0');
const pic=(t,g,i)=>`<img src="${src}${t}-${g}-${pad(i)}.webp" width="480" height="270" alt="">`;
const wall=(t,g,n,c,skip)=>`<div class="wl" style="--c:${c}">${Array.from({length:n},(_,i)=>i+1).filter(i=>i!==skip).map(i=>pic(t,g,i)).join('')}</div>`;
const big=(t,n,top,skip)=>{const r=Array.from({length:n},(_,i)=>i+1).filter(i=>i!==skip&&!top.includes(i));return `<div class="wl bg" style="--c:2">${top.map(i=>pic(t,'direct',i)).join('')}</div><div class="wl sm" style="--c:${n>9?7:5}">${r.map(i=>pic(t,'direct',i)).join('')}</div>`};
const tags=(k,cls='')=>`<p class="tg ${cls}" data-k="${k[0]}">${k.slice(1).map(x=>`<span>${x}</span>`).join('')}</p>`;
const prompt=`<div class="pr"><small>${T('pr_cap')}</small><b>${T('pr')}</b></div>`;
const bar=(cls,k,name,v,w)=>`<div class="${cls}" data-k="${k}"><b>${name}</b><span>${v}</span><u style="--w:${w}%"></u></div>`;
const flow=`<div class="flow"><div><em>1</em><span>${T('fl1')}</span></div><u>→</u><div><em>8</em><span>${T('fl2')}</span></div><u>→</u><div><em>2</em><span>${T('fl3')}</span></div></div>`;
const P=[
[0,`<div class="one">${pic('drink','direct',1)}</div>`,[
['.one']]],
[0,prompt,[
['.pr']]],
[0,wall('drink','direct',14,3),[
['.wl']]],
[0,big('drink',14,[1,4,8,13])+tags([1,T('mint'),T('rim'),T('ice'),T('cut')]),[
['.wl']]],
[1,big('rain',17,[3,4,7,14])+tags([1,T('cups'),T('lamp')]),[
['.wl']]],
[1,big('blink',14,[1,2,3,9],4)+tags([1,T('moon'),T('plat'),T('left')]),[
['.wl']]],
[1,big('candle',14,[2,5,12,13])+tags([1,T('hang'),T('curt'),T('city')]),[
['.wl']]],
[1,big('hair',9,[1,2,3,4])+tags([1,T('back'),T('blur')]),[
['.wl']]],
[1,big('table',9,[1,3,5,7])+tags([1,T('plan'),T('hand'),T('toast')]),[
['.wl']]],
[2,flow,[
['.flow']]],
[3,`<p class="cap">${T('bar_cap')}</p><div class="br">${bar('b1',1,T('m1'),T('v1'),93)}${bar('b2',2,T('m2'),T('v2'),38)}</div><p class="nb" data-k="2">${T('nb')}</p>`,[
['.b1'],
['.b2']]],
[3,wall('table','goal',3,2),[
['.wl']]],
[3,`<div class="two"><div class="n1"><b>5 / 6</b>${T('win2')}</div><div class="n2"><b>4 / 6</b>${T('win1')}</div></div>`,[
['.n1,.n2']]],
[4,`<div class="two"><div class="n1"><b>${T('one')}</b>${T('one_v')}</div><div class="n2"><b>${T('hum')}</b>${T('hum_v')}</div></div>`,[
['.n1,.n2']]],
[4,wall('drink','direct',5,3)+tags([1,T('keep')]),[
['.wl']]]];
return{scenes:P}};
