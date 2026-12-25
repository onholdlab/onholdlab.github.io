// 更新公告：把 devlog/updates.json 寫進日誌頁的「開發資訊」區（中、英），和首頁的最近更新日期。
// 用法：node scripts/updates.mjs 寫入；--check 只檢查有沒有漏跑。
// 不在瀏覽器即時抓 GitHub：commit 是寫給開發用的，而且抓不到時這一區會空白。
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const url = p => new URL(`../${p}`, import.meta.url);
const read = p => readFileSync(url(p), 'utf8');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const path = u => u.replace('https://onholdlab.com', '');

export function render(updates, works, lang) {
  const by = new Map(works.map(w => [w.repo, w]));
  const name = r => esc(lang === 'zh' ? by.get(r).title : by.get(r).title_en);
  const link = r => path(by.get(r).url) + (lang === 'en' && by.get(r).lang_only !== 'zh' ? '?lang=en' : '');
  const sorted = updates.map((u, i) => ({ ...u, i })).sort((a, b) => b.date.localeCompare(a.date) || a.i - b.i);
  // 第一則寫「公開」；修問題寫「修正」；其他寫「更新」
  const first = u => !sorted.some(o => o.work === u.work && (o.date < u.date)) && u.v === '1.0';
  const title = u => lang === 'zh' ? (first(u) ? '公開' : u.fix ? '修正' : '更新') : (first(u) ? 'released' : u.fix ? 'fixed' : 'updated');
  const used = [...new Set(sorted.map(u => u.work))];
  const days = [...new Set(sorted.map(u => u.date))];
  return [
    `<p class="pick" hidden><select aria-label="${lang === 'zh' ? '選作品' : 'Choose a work'}"><option value="">${lang === 'zh' ? '全部作品' : 'All works'}</option>${used.map(r => `<option value="${r}">${name(r)}</option>`).join('')}</select><span aria-hidden="true">▾</span></p>`,
    ...days.map(d => `<section class="day"><h3 class="date"><time datetime="${d}">${d}</time></h3>\n${sorted.filter(u => u.date === d).map(u =>
      `<div class="up" data-w="${u.work}"><h4><a href="${esc(link(u.work))}">${name(u.work)} V${u.v} ${title(u)}<span class="go" aria-hidden="true"> →</span></a></h4><p>${esc(u[lang])}</p></div>`).join('\n')}</section>`),
  ].join('\n');
}

const between = (html, inner) => html.replace(/(<!-- updates -->)[\s\S]*?(<!-- \/updates -->)/, (_, a, b) => `${a}\n${inner}\n${b}`);

export function build() {
  const { updates } = JSON.parse(read('devlog/updates.json'));
  const { works } = JSON.parse(read('works.json'));
  const last = updates.map(u => u.date).sort().at(-1);
  return {
    'devlog/index.html': between(read('devlog/index.html'), render(updates, works, 'zh')),
    'devlog/en/index.html': between(read('devlog/en/index.html'), render(updates, works, 'en')),
    'index.html': read('index.html').replace(/const UPDATED='[^']*'/, `const UPDATED='${last}'`),
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const stale = Object.entries(build()).filter(([p, html]) => html !== read(p));
  if (process.argv.includes('--check')) {
    if (stale.length) { console.error('要重跑 node scripts/updates.mjs：' + stale.map(x => x[0]).join('、')); process.exit(1); }
  } else for (const [p, html] of stale) { writeFileSync(url(p), html); console.log('寫入 ' + p); }
}
