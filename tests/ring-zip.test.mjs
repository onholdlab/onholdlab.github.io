import test from 'node:test';
import assert from 'node:assert/strict';
import { isPublicPath } from '../scripts/package-site.mjs';

test('敲的投稿下載檔會上線，其他壓縮檔照舊不上線', () => {
  assert.equal(isPublicPath('ring/make-your-mark.zip'), true);
  assert.equal(isPublicPath('ring/other.zip'), false);
  assert.equal(isPublicPath('make-your-mark.zip'), false);
});
