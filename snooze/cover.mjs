// 封面拍哪一刻。做法：AGENTS.md〈封面〉
const at = (why, years) => ({ why, set: `cur=from=to=Y*${years}+DY*.02;an=1;flushN()`, run: 700, fill: .84, subject: () => { const r = document.querySelector('#clk').getBoundingClientRect(); return { x: W / 2 - 200, y: r.top, w: 400, h: H * .84 - r.top }; } });
export default {
  share: { zh: ['再五分鐘', '七點了，你可以一直按。'], en: ['Five more minutes', 'It is 7:00. Keep pressing snooze.'], alt: '鬧鐘和變得很大的太陽' },
  use: 'sun', hide: '#n,#day,#b', css: '#clk{font-size:180px!important;margin-top:38vh!important}', moments: { sun: at('睡到太陽變大', 3.3e9), ice: at('睡到冰河期', 12000), sea: at('睡到被海淹過', 3e5) } };
