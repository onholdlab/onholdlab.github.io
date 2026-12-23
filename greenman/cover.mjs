// 封面拍哪一刻。做法：AGENTS.md〈封面〉
const man = () => { const u = Math.min((W - 56) / NX, (H * .56) / NY); return { x: W / 2 - u * 11, y: H * .27 + u, w: u * 22, h: u * (NY - 2) }; };
const pose = (why, name, at) => ({ why, set: `act='${name}';at=${at};ret=null;sec=44;mode='green'`, run: 320, subject: man, fill: .97 });
export default {
  share: { zh: ['小綠人不能跑了', '快跑的動畫要取消了，他只好做別的。'], en: ['The green man can\'t run anymore', 'The running animation is being cancelled, so he does everything else.'], alt: '紅綠燈裡的小綠人在溜滑板' },
  use: 'skate', hide: '#cap',
  moments: { skate: pose('不能跑，所以他溜滑板', 'skate', .55), umbrella: pose('撐傘飄過去', 'umb', .6), dog: pose('改成遛狗', 'dog', .3), swim: pose('用游的', 'swim', .4) },
};
