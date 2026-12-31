import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
test('feedback never transmits query or fragment', async () => {
  let body;
  const window = {};
  vm.runInNewContext(readFileSync('js/feedback.js','utf8'), {
    window, location:{href:'https://onholdlab.com/a/?draft=1#private'}, navigator:{userAgent:'test'},
    setTimeout, clearTimeout, AbortController,
    fetch: async (_,o) => { body=JSON.parse(o.body); return {status:201}; }
  });
  await window.OHLFeedback.send({message:'hello'});
  assert.equal(body.page,'https://onholdlab.com/a/');
});
