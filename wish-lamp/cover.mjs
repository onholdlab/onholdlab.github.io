// 封面拍哪一刻。做法：AGENTS.md〈封面〉
export default {
  share: { zh: ['許願神燈：願望失控', '擦一擦神燈，許三個願望。神燈會照字面意思實現，然後出事。'], en: ['Wish Lamp: Wishes Gone Wrong', 'Rub the lamp, make three wishes. It takes every word literally.'], alt: '發光的神燈' },
  use: 'lamp', hide: '#hud,#cap,#say', moments: { lamp: { why: '等你來擦的神燈', run: 1500, fill: .62, subject: () => ({ x: innerWidth * .3, y: innerHeight * .32, w: innerWidth * .42, h: innerHeight * .4 }) } } };
