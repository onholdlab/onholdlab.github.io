import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

// 規格：領棒前與玩法說明都要說清楚閒置會開放接手，並告訴玩家沒人接手還能續畫。
const read = path => readFileSync('relay-ai-guess/' + path, 'utf8');
const window = {};
vm.runInNewContext(read('js/i18n.js'), { window });
for (const lang of ['zh-Hant', 'en']) test('relay idle takeover and resuming a draft — ' + lang, () => {
  const catalog = JSON.parse(read('i18n/' + lang + '.json'));
  const [claim, intro, resume, tools] = [
    'no_time_limit_and_you_only_see_the_tail_of_the_previous',
    'as_long_as_you_draw_something_within_24_hours_the_leg_stays',
    'no_countdown_finish_it_over_as_many_sittings_as_you_like',
    '48_64_pixels_16_colors_8_tools_no_time_limit_submit_when'
  ].map(key => catalog['relay.' + key]);
  for (const message of [claim, intro]) assert.match(message, lang === 'en' ? /24 hours.*can take over/ : /24 小時.*可以接手/);
  assert.match(resume, lang === 'en' ? /no one.*keep drawing/i : /沒人接手.*繼續畫/);
  assert.doesNotMatch(tools, /不限時間|no time limit/i);
  if (lang === 'en') for (const message of [claim, intro, resume, tools]) {
    let i = 0;
    const key = message.replace(/\d+/g, () => '{' + ++i + '}');
    for (const [code, texts] of Object.entries(window.I18N)) assert.ok(texts[key], code + ' missing ' + key);
  }
});
