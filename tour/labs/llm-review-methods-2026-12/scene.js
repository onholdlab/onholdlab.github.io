/* 圖的程式。T(編號) 從 text.<語言>.json 拿字；這個檔不寫任何要翻譯的字。每一步的說明是 s01、s02…，照出現順序。 */
window.LAB=T=>{
const ln=(n,x=[])=>`<div class="ln">${Array.from({length:n},(_,i)=>`<i${x.includes(i+1)?' class="x"':''}></i>`).join('')}</div>`;
const people=`<div><div class="rv-p">${Array.from({length:15},(_,i)=>`<i${i<2?' class="y"':''}></i>`).join('')}</div><span class="rv-c">${T('people')}</span></div>`;
const ans=k=>`<div class="said ans" data-k="${k}">${T('ans')}<small>${T('ans_src')}</small></div>`;
const bar=(n,v,c='b1')=>`<span class="${c}" style="--w:${v}%"><u></u>${v.toFixed(1)}%</span>`;
const rows=[['m_d',76.4,80.5],['m_q',74.5,80.3],['m_a',74.3,79.4],['m_s',74.6,79.3]];
const key=`<div class="rv-k"><span>${T('once')}</span><span class="b3">${T('thrice')}</span></div>`;
/* 差距圖：lo、hi 是整條的兩端，p 是中間的點；z、v 是 0 和 5 的位置 */
const gap=(a,b,list)=>{const q=x=>((x-a)/(b-a)*100).toFixed(2)+'%';return`<div class="rv-x"><span></span><div class="hd"><span style="left:${q(0)}">${T('ax0')}</span><span style="left:${q(5)}">${T('ax5')}</span></div>${list.map(([t,lo,hi,p,sm])=>`<span>${t}${sm?`<small>${sm}</small>`:''}</span><div class="rv-t" style="--z:${q(0)};--v:${q(5)}"><u style="left:${q(lo)};width:calc(${q(hi)} - ${q(lo)})"></u><i style="left:${q(p)}"></i></div>`).join('')}</div>`};
const P=[
[0,`<div class="talk rv-ln">${ln(28,[10])}<div class="rv-r"><div class="rv-r say1" data-k="2"><div class="said">${T('quote')}<small>${T('quote_src')}</small></div>${people}</div></div></div>${ans(3)}`,[
['.ln'],
['.say1'],
['.ans']]],
[1,`<div class="talk rv-ln">${ln(28,[10,11,14,16,17,18])}<div class="rv-n">6<small>${T('six')}</small></div></div>`,[
['.ln,.rv-n']]],
[1,`<p class="cap">${T('docs_cap')}</p><div class="rv-g">${`<div>${'<i></i>'.repeat(6)}</div>`.repeat(36)}</div><p class="big">${T('docs_big')}</p>`,[
['.rv-g,.big']]],
[1,`<div class="rv-f"><div>${ln(5)}${T('doc')}</div><i>→</i><div><em>AI</em>${T('find')}</div><i>→</i><div><em>8</em>${T('max8')}</div></div>`,[
['.rv-f']]],
[1,`<div class="rv-m"><div><b>${T('m_q')}</b>${T('q_ex')}<small>${T('q_how')}</small></div><div><b>${T('m_a')}</b>${T('a_ex')}<small>${T('a_how')}</small></div><div><b>${T('m_s')}</b>${T('s_ex')}<small>${T('s_how')}</small></div></div>`,[
['.rv-m']]],
[1,`<p class="cap">${T('rule_cap')}</p>${gap(-6,13,[[T('win'),3,11,7],[T('notb'),-4,3,-.5],[T('und'),-2,8,3]])}`,[
['.rv-x']]],
[2,`<p class="cap">${T('bars_cap')}</p><div class="rv-b">${rows.map(([n,a])=>`<div><span>${T(n)}</span><span>${bar(n,a)}</span></div>`).join('')}</div>`,[
['.rv-b']]],
[2,`<p class="cap">${T('gap_cap')}</p>${gap(-6,7,[[T('m_q'),-4.4,.5,-1.9],[T('m_a'),-5,.9,-2.1],[T('m_s'),-4,.5,-1.8]])}`,[
['.rv-x']]],
[2,`<p class="cap">${T('bars_cap')}</p>${key}<div class="rv-b">${rows.map(([n,a,b],i)=>`<div class="r${i}"><span>${T(n)}</span><span>${bar(n,a)}${bar(n,b,'b3')}</span></div>`).join('')}</div>`,[
['.rv-b'],
['.r0']]],
[2,`<p class="cap">${T('son_cap')}</p><div class="rv-b">${[['m_d',89],['m_q',85.5],['m_a',88],['m_s',78.1]].map(([n,a])=>`<div><span>${T(n)}</span><span>${bar(n,a)}</span></div>`).join('')}</div>`,[
['.rv-b']]],
[2,`<p class="cap">${T('dm_cap')}</p>${gap(-6,17,[[T('dm1'),2.3,16.2,9.3,'+9.3'],[T('dm2'),-4.6,2,-1.4,'−1.4']])}`,[
['.rv-x']]],
[3,`<div class="rv-e er"><div>${T('e_doc')}<small>${T('e_src')}</small></div><b>${T('e_calc')}</b></div><div class="rv-e ok" data-k="2" style="margin-top:8px"><div>${T('e_ai')}<small>${T('ans_src')}</small></div><div>✓ ${T('e_ok')}</div><b>${T('e_rate')}</b></div>`,[
['.er'],
['.ok']]],
[3,`<div class="rv-l"><div>${ln(5)}${T('l1')}</div><div><b>2</b>${T('l2')}</div><div><b>1</b>${T('l3')}</div><div><b>5</b>${T('l4')}</div></div>`,[
['.rv-l']]],
[4,`<p class="big">${T('line_q')}</p>`,[
['.big']]]];
return{fig:people+ans(0),scenes:P}};
