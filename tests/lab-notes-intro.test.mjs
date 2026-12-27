// 規格：AI 實驗入口及分享摘要先問實際研究的問題，交代哪些材料可以公開，不能承諾每篇都有資料與程式。
// lab-notes/model-paraphrase-review-2026-12 只公開預測和結果。same-prompt-same-picture 的計數項目看圖後才選。
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

for (const [path, opening, disclosure] of [
  ['lab-notes/', /^同一段文字.*？/, /能公開的.*GitHub/],
  ['lab-notes/en/', /^How similar.*\?/, /can share.*GitHub/],
]) {
  test(path + ' 入口和分享文案先問問題、說清公開範圍', () => {
    const html = readFileSync(new URL('../' + path + 'index.html', import.meta.url), 'utf8');
    const lede = html.match(/<p class="lede">([^<]+)<\/p>/)[1];
    const description = html.match(/name="description" content="([^"]+)"/)[1];
    assert.equal(html.match(/property="og:description" content="([^"]+)"/)[1], description);
    for (const copy of [lede, description]) {
      assert.match(copy, opening);
      assert.match(copy, disclosure);
    }
  });
}
