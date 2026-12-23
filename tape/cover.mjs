// 封面拍哪一刻。做法：AGENTS.md〈封面〉
const bend = (why, len, lean) => ({ why, set: `T.m=[];L=${len};th=${lean};om=0;hand=0;S=Math.min(9,(BY()-150)/L)`, run: 60, subject: () => { const n = L * S; return { x: W / 2 - 60, y: BY() - n - 10, w: 90 + n * .5, h: n + 92 }; } });
export default {
  share: { zh: ['捲尺不要倒', '按住讓它一直長，左右移別讓它歪掉。目標：頂到台北 101。'], en: ['Don\'t let the tape fall', 'Hold to extend, move sideways to balance. Goal: the top of Taipei 101.'], alt: '歪到快倒的捲尺' },
  use: 'about-to-fall', hide: '#t,#say,#e', moments: { 'about-to-fall': bend('歪到快倒了', 30, .5), tall: bend('拉得很長還站著', 60, .12) } };
