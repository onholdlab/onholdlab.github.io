import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
test('slow polling cannot starve state or block manual refresh', async () => {
  const html=readFileSync('relay-ai-guess/index.html','utf8');
  const requests=[];
  const ctx={document:{hidden:false},window:{},dev:'test',tok:()=>null,WAIT:12000,
    rpc:()=>new Promise(resolve=>requests.push(resolve)),remind(){},fire(){},
    setInterval(fn){ctx.tick=fn}};
  vm.runInNewContext('let SC,S,ver,first;'+html.slice(html.indexOf('let requestSeq'),html.indexOf('function doc(p)'))+';this.refresh=fresh;this.state=()=>S',ctx);
  ctx.tick();
  assert.equal(requests.length,1);
  requests[0]({v:1});
  await new Promise(setImmediate);
  assert.equal(ctx.state().v,1);
  ctx.tick();
  const manual=ctx.refresh();
  requests[2]({v:3});
  await manual;
  requests[1]({v:2});
  await new Promise(setImmediate);
  assert.equal(ctx.state().v,3);
});
