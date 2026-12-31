/* 圖的程式。T(編號) 從 text.<語言>.json 拿字；這個檔不寫任何要翻譯的字。每一步的說明是 s01、s02…，照出現順序。 */
window.LAB=T=>{
const c=(cls,k,ic,t,sm='')=>`<div class="c ${cls}" data-k="${k}">${ic}${t}${sm&&`<small>${sm}</small>`}</div>`,O='<i></i>',R='<i class="r"></i>',Q='<i class="t">？</i>',V='<i class="t">✓</i>';
const table=`<div class="tb"><span></span><span class="h" data-k="4">${T('h_color')}</span><span class="h" data-k="4">${T('h_why')}</span><span class="h" data-k="4">${T('h_dec')}</span>
<b class="l" data-k="4">${T('r_orig')}</b>${c('a',4,O,T('orange'))}${c('a',4,R,T('why'))}${c('a',4,Q,T('notyet'),T('q_maybe'))}
<b class="l m" data-k="5">${T('r_sum')}</b>${c('d',5,O,T('orange'))}${c('d',5,R,T('why'))}${c('t',6,V,T('decided'),T('q_change'))}</div>`;
const six=k=>`<p class="sixh" data-k="${k}">${T('six_cap')}</p><div class="six" data-k="${k}">${`<span><b>✓</b>${T('decided')}</span>`.repeat(5)}<span><b>？</b>${T('maybe')}</span></div>`;
const ln=(n,x=[])=>`<div class="ln">${Array.from({length:n},(_,i)=>`<i${x.includes(i+1)?' class="x"':''}></i>`).join('')}</div>`;
const talk=`<div>${ln(5)}${T('talk')}</div>`,mm=`<div><div class="mm"><i></i><i></i><i></i><i></i></div>${T('menu')}</div>`,ai=t=>`<div><em>AI</em>${t}</div>`;
const P=[
[0,`<div class="top"><div class="menu" data-k="2"><b>${T('m0')}</b><span>${T('m1')}</span><span>${T('m2')}</span><span>${T('m3')}</span><div class="del"><span>${T('m4')}</span><span>${T('m5')}</span></div><span>${T('m6')}</span></div><div class="rt"><div class="hp" data-k="1">${T('hp')}<i></i></div><div class="said" data-k="3">${T('said')}<small>${T('said_src')}</small></div></div></div>${table}${six(8)}`,[
['.hp'],
['.del'],
['.said'],
['.a'],
['.m,.d'],
['.t'],
['.del'],
['.six']]],
[1,`<div class="talk">${ln(31,[15,16,21,24])}<div class="hid" data-k="2"><div><small>${T('n15')}</small>${T('c15')}</div><div><small>${T('n16')}</small>${T('c16')}</div><div><small>${T('n21')}</small>${T('c21')}</div><div><small>${T('n24')}</small>${T('c24')}</div></div></div>`,[
['.ln'],
['.hid']]],
[1,`<div class="pic" style="gap:34px"><div class="way w1" data-k="1">${talk}<div></div>${ai(T('way1'))}${mm}</div><div class="way w2" data-k="1">${talk}<div>${ln(2)}${T('summary')}</div>${ai(T('way2'))}${mm}</div></div>`,[
['.w1,.w2']]],
[2,`<p class="cap" data-k="1">${T('dots_cap')}</p><div class="dots" data-k="1">${Array.from({length:276},(_,i)=>`<i${i===171?' class="x"':''}></i>`).join('')}</div>`,[
['.dots'],
['.dots .x']]],
[2,`<p class="cap">${T('bars_cap')}</p><div class="bars"><div class="g"><span>${T('guess')}</span><span><u></u><small>${T('guess_v')}</small></span></div><div class="g"><span>${T('round1')}</span><span><u class="z"></u><small>0</small></span></div></div>`,[
['.g']]],
[2,`<div class="two"><div class="n1"><b>${T('content')}</b>${T('content_v')}</div><div class="n2"><b>${T('tone')}</b>${T('tone_v')}</div></div>`,[
['.n2']]],
[3,`<p class="cap" data-k="1">${T('form_cap')}</p><div class="form" data-k="1">${[T('f1'),T('f2'),T('f3')].map(x=>`${x}<span>${T('fq1')}</span><span>${T('fq2')}</span><span>${T('fq3')}</span>`).join('')}</div><p class="big" style="margin-top:18px" data-k="1">${T('runs')}</p>`,[
['.form,.big']]],
[3,`<div class="two"><div class="n1"><b>${T('pub')}</b>${T('pub_v')}</div><div class="n2"><b>${T('priv')}</b>${T('priv_v')}</div></div>`,[
['.n1,.n2']]],
[4,`<p class="big">${T('line_q')}</p>`,[
['.big']]]];

return{fig:table,scenes:P,on(k,sc,i){sc.classList.toggle('done',k>=6);sc.classList.toggle('hit',i>0)}}};
