// 規格（使用者 2026-12-26 19:44 截圖）：手機上 Noto Sans TC 會把英文的彎引號畫成全形寬，變成「didn’ t」。英文帶看的字一律用直引號。
import test from 'node:test'; import assert from 'node:assert/strict'; import { readdirSync, readFileSync } from 'node:fs';
const T = new URL('../tour/', import.meta.url), files = [];
for (const d of ['labs', 'news']) for (const x of readdirSync(new URL(d + '/', T))) if (!x.includes('.')) for (const f of readdirSync(new URL(`${d}/${x}/`, T))) if (f === 'text.en.json') files.push(`${d}/${x}/${f}`);
test('英文帶看沒有彎引號', () => { assert.ok(files.length); for (const f of [...files, 'ui.en.json']) assert.doesNotMatch(readFileSync(new URL(f, T), 'utf8'), /[‘’“”]/, f); });
