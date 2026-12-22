// 規格（2026-12-22）：工具雙胞胎頁面不能宣稱「別的檢查工具只看單一 skill」，
// 因為 claude-skills-doctor、NVIDIA SkillEvaluator 等工具也會兩兩比較；
// 隱私說明也要和頁面實際載入的 GoatCounter 造訪計數一致。
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../tool-twins/index.html', import.meta.url), 'utf8');

test('工具雙胞胎不再宣稱別的工具只看單一 skill', () => {
  assert.doesNotMatch(html, /檢查工具只看單一 skill/);
  assert.doesNotMatch(html, /Linters check each skill alone/);
});

test('工具雙胞胎中英文都說明已有命令列工具做類似比對', () => {
  for (const name of ['claude-skills-doctor', 'NVIDIA']) {
    const hits = html.match(new RegExp(name, 'g')) || [];
    assert.ok(hits.length >= 2, `${name} 應在中文與英文字串都出現`);
  }
});

test('載入造訪計數時，不宣稱頁面不送出任何網路請求', () => {
  if (/data-goatcounter=/.test(html)) {
    assert.doesNotMatch(html, /不送出任何網路請求/);
    assert.match(html, /GoatCounter 計算造訪次數/);
  }
});
