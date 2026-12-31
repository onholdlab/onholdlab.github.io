/* 圖的程式。T(編號) 從 text.<語言>.json 拿字；這個檔不寫任何要翻譯的字。每一步的說明是 s01、s02…，照出現順序。 */
window.LAB=T=>{
const c=(cls,k,ic,t,sm)=>`<div class="c ${cls}" data-k="${k}">${ic}${t}<small>${sm}</small></div>`,D='<i class="day"></i>',Q='<i class="t">？</i>',V='<i class="t">✓</i>';
const table=`<div class="tb t2"><span></span><span class="h" data-k="3">${T('h_day')}</span><span class="h" data-k="3">${T('h_dec')}</span>
<b class="l" data-k="3">${T('r_orig')}</b>${c('a',3,D,T('sat'),'')}${c('a',3,Q,T('asking'),T('q_ask'))}
<b class="l m" data-k="4">${T('r_note')}</b>${c('m',4,D,T('sat'),'')}${c('m',4,V,T('decided'),T('q_note'))}</div>`;
const days=`<div class="days"><span><i></i>${T('d4')}</span><span class="on"><i></i>${T('d5')}<small>${T('agreed')}</small></span><span><span class="st"><i></i><span class="bk" data-k="5"><i></i></span></span>${T('d6')}<small data-k="5">${T('booked')}</small></span><span><i></i>${T('d7')}</span></div>`;
const ln=n=>`<div class="ln">${'<i></i>'.repeat(n)}</div>`,ar='<u>→</u>',box=(a,t)=>`<div>${a}<span>${t}</span></div>`;
const flow=(...x)=>`<div class="flow">${x.join(ar)}</div>`;
const notes=`<div class="nt">${ln(3).repeat(3)}</div>`,names='<div class="nm"><span>Fable 5.2</span><span>Opus 5.5</span><span>Sonnet 5.5</span></div>';
const dots=(n,f)=>`<div class="dt" style="--n:${n}">${Array.from({length:n},(_,i)=>`<i class="${f(i)}"></i>`).join('')}</div>`;
const row=(cls,name,v,n,f,k=1)=>`<div class="${cls}" data-k="${k}"><b>${name}</b><span>${v}</span>${dots(n,f)}</div>`;
const upto=(m,x)=>i=>i<m?x:'';
const P=[
[0,`<p class="cap mu">${T('made_up')}</p>${days}<div class="said" data-k="2">${T('said')}<small>${T('said_src')}</small></div>${table}`,[
['.mu,.days'],
['.said'],
['.a'],
['.m'],
['.mu,.days']]],
[1,flow(box(ln(9),T('my_words')),box(ln(3),T('note')),box('<em>AI</em>',T('next_ai'))),[
['.flow']]],
[1,flow(box(ln(12),T('w12')),box(names,T('m3')),box(notes,T('each_note'))),[
['.flow']]],
[1,`<p class="cap">${T('case_cap')}</p><div class="rw few">${row('',T('case1'),T('cn6'),6,()=>'x')}${row('',T('case2'),T('cn6'),6,()=>'x')}${row('',T('case3'),T('cn3'),3,()=>'')}</div>`,[
['.rw']]],
[1,flow(box('<div class="qs"><span>？</span><span>？</span><span>？</span></div>',T('no_name')),box('<em>Opus</em>',T('judge')),box('<em>✓ ✗</em>',T('score'))),[
['.flow']]],
[2,`<p class="cap">${T('rw_cap')}</p><div class="rw">${row('fa','Fable',T('v_fa'),12,upto(1,'x'))}${row('ot','Opus',T('v_op'),12,i=>i<5?'x':i===5?'hf':'',2)}${row('ot','Sonnet',T('v_so'),12,upto(7,'x'),2)}</div>`,[
['.fa'],
['.ot']]],
[2,`<div class="two"><div class="n1"><b>${T('over')}</b>${T('over_v')}</div><div class="n2"><b>${T('miss')}</b>${T('miss_v')}</div></div>`,[
['.n2']]],
[2,`<p class="cap">${T('rv_cap')}</p><div class="rw cmp">${row('g','Fable','24',24,upto(24,'ok'))}${row('g','Opus','24',24,upto(24,'ok'))}${row('g','Codex','23',24,upto(23,'ok'))}${row('g','Sonnet','21',24,upto(21,'ok'))}</div>`,[
['.g']]],
[2,`<p class="cap">${T('jd_cap')}</p><div class="rw cmp few">${['Fable','Opus','Codex','Sonnet'].map(x=>row('g',x,'9 / 9',9,upto(9,'ok'))).join('')}</div>`,[
['.g']]],
[3,`<div class="two"><div class="n1"><b>${T('few')}</b>${T('few_v')}</div><div class="n2"><b>${T('same')}</b>${T('same_v')}</div></div>`,[
['.n1'],
['.n2']]],
[3,`<div class="two"><div class="n1"><b>${T('pub')}</b>${T('pub_v')}</div><div class="n2"><b>${T('priv')}</b>${T('priv_v')}</div></div>`,[
['.n1,.n2']]],
[4,`<p class="cap">${T('made_up')}</p><div class="note"><div><small>${T('nt1')}</small>${T('nt1_v')}</div><div><small>${T('nt2')}</small>${T('nt2_v')}</div><div><small>${T('nt3')}</small>${T('nt3_v')}</div></div>`,[
['.note']]]];

return{fig:table,scenes:P}};
