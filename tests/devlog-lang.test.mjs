import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { REQUIRED } from '../scripts/build-dist.mjs';

// 規格（2026-12-21，onholdlab 本人：「點進這個專欄跟點進那個專欄是不一樣的……必須一致」）：
// /devlog/ 的語言切換跟 /weekly/、/lab-notes/ 一樣——中文頁 /devlog/、英文頁 /devlog/en/，
// 切換放在頁首導覽列（class="lang"），不在每則筆記下面各放一個 English 摺疊段。
// 首頁選英文（或其他非中文語言）時，開發日誌入口跟週報、AI 實驗入口一樣直接連到英文版。
// 英文頁沿用同一張手繪圖；已上線過的英文段落原文照用。
const read = p => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const zh = read('devlog/index.html');
const en = existsSync(new URL('../devlog/en/index.html', import.meta.url)) ? read('devlog/en/index.html') : '';

test('中文頁：頁首有 English 切換到 /devlog/en/，沒有每則的 English 摺疊段', () => {
  assert.match(zh, /<nav class="top">[\s\S]*?<a class="lang" href="\/devlog\/en\/" hreflang="en" lang="en">English<\/a>[\s\S]*?<\/nav>/);
  assert.doesNotMatch(zh, /<details>\s*<summary>English/);
  assert.match(zh, /<link rel="alternate" hreflang="zh-Hant" href="https:\/\/onholdlab\.com\/devlog\/">/);
  assert.match(zh, /<link rel="alternate" hreflang="en" href="https:\/\/onholdlab\.com\/devlog\/en\/">/);
});

test('英文頁：lang="en"、頁首可切回中文、hreflang 兩頁都有、沒有中文內文', () => {
  assert.ok(en, 'devlog/en/index.html exists');
  assert.match(en, /<html lang="en">/);
  assert.match(en, /<nav class="top">[\s\S]*?<a class="lang" href="\/devlog\/" hreflang="zh-Hant" lang="zh-Hant">中文<\/a>[\s\S]*?<\/nav>/);
  assert.match(en, /<link rel="canonical" href="https:\/\/onholdlab\.com\/devlog\/en\/">/);
  assert.match(en, /<link rel="alternate" hreflang="zh-Hant" href="https:\/\/onholdlab\.com\/devlog\/">/);
  assert.match(en, /<link rel="alternate" hreflang="en" href="https:\/\/onholdlab\.com\/devlog\/en\/">/);
  assert.doesNotMatch(en, /<details/);
  const body = en.match(/<main>([\s\S]*)<\/main>/)[1].replace(/<a class="lang"[^>]*>中文<\/a>/, '');
  assert.doesNotMatch(body.replace(/<[^>]+>/g, ''), /[\u4e00-\u9fff]/, 'English page body has no Chinese text');
});

// 2026-12-21：why 段舊英文是中文四段的濃縮（少了「印象裡，玩畫畫遊戲總得看著時間」），改成逐句忠實譯文；其他已上線英文照用。
test('英文頁：why 段逐句對應中文四段，其他已上線英文照用，手繪圖用同一張', () => {
  assert.match(en, /drawing games always made you keep an eye on the clock/);
  assert.match(en, /drawn for two days and still aren’t done/);
  assert.doesNotMatch(en, /spend days drawing/);
  assert.match(en, /Making this little game was one way to hold on to something I liked at the time\./);
  assert.match(en, /<figure class="note" data-note="sketch"><img src="\/devlog\/img\/relay-sketch\.webp"/);
});

test('英文頁要部署、進 sitemap', () => {
  assert.ok(REQUIRED.includes('devlog/en/index.html'));
  assert.match(read('sitemap.xml'), /<loc>https:\/\/onholdlab\.com\/devlog\/en\/<\/loc>/);
});

test('首頁：非中文時開發日誌入口連 devlog/en/，跟週報、AI 實驗同一套', () => {
  const html = read('index.html');
  assert.match(html, /lang==='zh'\?'devlog\/':'devlog\/en\/'/);
  assert.match(html, /lang==='zh'\?'lab-notes\/':'lab-notes\/en\/'/);
  assert.match(html, /lang==='zh'\?'weekly\/':'weekly\/en\/'/);
});
